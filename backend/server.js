
const express = require("express");
const { rateLimit } = require("express-rate-limit");

const app = express();

// Reverse proxy configuration
const trustProxyHops = Number(process.env.TRUST_PROXY_HOPS || 0);

app.set("trust proxy", trustProxyHops);

// Environment configuration
const PORT = process.env.PORT || 3000;
const FORMSPREE_URL = process.env.FORMSPREE_URL;

const allowedOrigins = (
    process.env.ALLOWED_ORIGINS ||
    "http://localhost:8000,http://127.0.0.1:8000"
)
    .split(",")
    .map(origin => origin.trim())
    .filter(Boolean);

// Validate required configuration
if (!FORMSPREE_URL) {
    throw new Error("Missing FORMSPREE_URL environment variable.");
}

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

/// Temporary reverse proxy diagnostic
app.get("/api/ip-check", (req, res) => {
    res.json({
        trustProxyHops: trustProxyHops,
        ip: req.ip,
        ips: req.ips,
        socketAddress: req.socket.remoteAddress,
        forwardedFor: req.get("X-Forwarded-For")
    });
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
        const formspreeResponse = await fetch(
            FORMSPREE_URL,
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
            const errorDetails = await formspreeResponse.text();

            console.error("Formspree error:", errorDetails);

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
        console.error("Contact submission error:", error);

        res.status(500).json({
            status: "error",
            message: "Something went wrong while submitting your message."
        });
    }
});

// Start server
app.listen(PORT, "0.0.0.0", () => {
    console.log(`Backend server running on port ${PORT}`);
});
