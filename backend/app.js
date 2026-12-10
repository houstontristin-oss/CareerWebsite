const express = require("express");
const { rateLimit } = require("express-rate-limit");
const { randomUUID } = require("node:crypto");

function log(level, event, details = {}) {
    const entry = JSON.stringify({
        timestamp: new Date().toISOString(),
        level,
        event,
        ...details
    });

    if (level === "error") {
        console.error(entry);
    } else if (level === "warn") {
        console.warn(entry);
    } else {
        console.log(entry);
    }
}

function createApp({
    formspreeUrl = process.env.FORMSPREE_URL,
    trustProxyHops = Number(process.env.TRUST_PROXY_HOPS || 0),
    allowedOrigins = (
        process.env.ALLOWED_ORIGINS ||
        "http://localhost:8000,http://127.0.0.1:8000"
    ).split(",").map(origin => origin.trim()).filter(Boolean),
    fetchImpl = fetch
} = {}) {
    if (!formspreeUrl) {
        throw new Error("Missing FORMSPREE_URL environment variable.");
    }

    const app = express();
app.set("trust proxy", trustProxyHops);

// Request tracing and structured HTTP logs
app.use((req, res, next) => {
    const startedAt = performance.now();

    req.requestId = randomUUID();

    res.setHeader("X-Request-Id", req.requestId);

    const path = ["/api/health", "/api/contact"].includes(req.path)
        ? req.path
        : "(other)";

    res.once("finish", () => {
        const status = res.statusCode;

        const level = status >= 500 ? "error"
            : status >= 400 ? "warn"
            : "info";

        log(level, "http_request", {
            requestId: req.requestId,
            method: req.method,
            path,
            status,
            durationMs: Math.round(
                performance.now() - startedAt
            )
        });
    });

    next();
});

app.use((req, res, next) => {
    const origin = req.headers.origin;

    if (origin && allowedOrigins.includes(origin)) {
        res.setHeader("Access-Control-Allow-Origin", origin);
        res.setHeader("Vary", "Origin");
        res.setHeader("Access-Control-Allow-Headers", "Content-Type");
        res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    }

    if (req.method === "OPTIONS") {
        if (origin && !allowedOrigins.includes(origin)) {
            return res.sendStatus(403);
        }

        return res.sendStatus(204);
    }

    next();
});


app.use(express.json());

// Contact API rate limiter
const contactLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    statusCode: 429,
    message: {
        status: "error",
        message: "Too many requests. Please try again in 15 minutes."
    }
});


// Health check
app.get("/api/health", (req, res) => {
    res.json({
        status: "success",
        message: "Portfolio backend is running!",
        timestamp: new Date().toISOString()
    });
});

// Contact form API
app.post("/api/contact", contactLimiter, async (req, res) => {
    const { name, email, subject, message, _gotcha } = req.body || {};

    // Honeypot spam protection
    if (_gotcha) {
        return res.status(400).json({
            status: "error",
            message: "Invalid submission."
        });
    }

    // Required field validation
    if (!name || !email || !message) {
        return res.status(400).json({
            status: "error",
            message: "Name, email, and message are required."
        });
    }

    // Ensure fields are strings
    if (
        typeof name !== "string" ||
        typeof email !== "string" ||
        typeof message !== "string" ||
        (subject !== undefined && typeof subject !== "string")
    ) {
        return res.status(400).json({
            status: "error",
            message: "Invalid form data."
        });
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanSubject = (subject || "").trim();
    const cleanMessage = message.trim();

    // Validate field lengths
    if (
        cleanName.length < 1 ||
        cleanName.length > 100 ||
        cleanEmail.length > 254 ||
        cleanSubject.length > 150 ||
        cleanMessage.length < 1 ||
        cleanMessage.length > 500
    ) {
        return res.status(400).json({
            status: "error",
            message: "One or more fields are outside the allowed limits."
        });
    }

    // Basic email validation
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(cleanEmail)) {
        return res.status(400).json({
            status: "error",
            message: "Please provide a valid email address."
        });
    }

    // Forward validated submission to Formspree
    try {
        const formspreeResponse = await fetchImpl(
        formspreeUrl,
        {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Accept": "application/json"
                },
                body: JSON.stringify({
                    name: cleanName,
                    email: cleanEmail,
                    subject: cleanSubject,
                    message: cleanMessage
                })
            }
        );

        if (!formspreeResponse.ok) {
            log("error", "formspree_rejected", {
                requestId: req.requestId,
                upstreamStatus: formspreeResponse.status
            });

            return res.status(502).json({
                status: "error",
                message: "Unable to deliver your message right now."
            });
        }

        res.status(200).json({
            status: "success",
            message: "Your message was submitted successfully!",
            delivery: "formspree"
        });

    } catch (error) {
    log("error", "contact_delivery_failed", {
        requestId: req.requestId
    });

        res.status(500).json({
            status: "error",
            message: "Something went wrong while submitting your message."
        });
    }
});

    return app;
}

module.exports = { createApp };
