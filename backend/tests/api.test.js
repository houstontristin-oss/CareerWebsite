
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const { createApp } = require("../app");

const origin = "https://houstontristin-oss.github.io";

const validContact = {
    name: "Test User",
    email: "test@example.com",
    subject: "Test",
    message: "Testing the API"
};

// Create an isolated application for each test.
async function startTestApp(t, upstreamStatus = 200) {
    const calls = [];

    const app = createApp({
        formspreeUrl: "https://example.invalid/form",
        allowedOrigins: [origin],
        trustProxyHops: 0,
        fetchImpl: async (url, options) => {
            calls.push({ url, ...options });

            return new Response("Mock response", {
                status: upstreamStatus
            });
        }
    });

    const server = app.listen(0, "127.0.0.1");
    await once(server, "listening");

    t.after(() => new Promise(resolve => server.close(resolve)));

    const base = `http://127.0.0.1:${server.address().port}`;

    return {
        calls,
        request: (path, options) => fetch(base + path, options),

        contact: body => fetch(base + "/api/contact", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(body)
        })
    };
}

// Health endpoint
test("health endpoint returns success", async t => {
    const api = await startTestApp(t);
    const response = await api.request("/api/health");

    assert.equal(response.status, 200);

    const data = await response.json();

    assert.equal(data.status, "success");
    assert.ok(!Number.isNaN(Date.parse(data.timestamp)));
});

// CORS: permitted origin
test("allowed origin receives CORS headers", async t => {
    const api = await startTestApp(t);

    const response = await api.request("/api/contact", {
        method: "OPTIONS",
        headers: {
            Origin: origin,
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "content-type"
        }
    });

    assert.equal(response.status, 204);
    assert.equal(
        response.headers.get("access-control-allow-origin"),
        origin
    );
});

// CORS: unauthorized origin
test("unlisted origin is rejected", async t => {
    const api = await startTestApp(t);

    const response = await api.request("/api/contact", {
        method: "OPTIONS",
        headers: {
            Origin: "https://example.invalid"
        }
    });

    assert.equal(response.status, 403);
});

// Contact form validation
for (const [name, body] of [
    ["missing fields", {}],
    ["invalid email", { ...validContact, email: "invalid" }],
    ["honeypot", { ...validContact, _gotcha: "bot" }],
    ["message too long", {
        ...validContact,
        message: "x".repeat(501)
    }],
    ["invalid data type", { ...validContact, name: 123 }]
]) {
    test(`rejects ${name}`, async t => {
        const api = await startTestApp(t);
        const response = await api.contact(body);

        assert.equal(response.status, 400);
        assert.equal((await response.json()).status, "error");
        assert.equal(api.calls.length, 0);
    });
}

// Successful Formspree integration
test("valid submission is forwarded", async t => {
    const api = await startTestApp(t);
    const response = await api.contact(validContact);

    assert.equal(response.status, 200);
    assert.equal(
        (await response.json()).delivery,
        "formspree"
    );

    assert.equal(api.calls.length, 1);
    assert.equal(api.calls[0].method, "POST");

    assert.deepEqual(
        JSON.parse(api.calls[0].body),
        validContact
    );
});

// External service failure
test("upstream failure returns 502", async t => {
    const api = await startTestApp(t, 503);
    const response = await api.contact(validContact);

    assert.equal(response.status, 502);
    assert.equal((await response.json()).status, "error");
    assert.equal(api.calls.length, 1);
});

// Rate limiting
test("sixth contact request is rate limited", async t => {
    const api = await startTestApp(t);

    for (let i = 0; i < 5; i++) {
        const response = await api.contact({});

        assert.equal(response.status, 400);
        await response.json();
    }

    const response = await api.contact({});

    assert.equal(response.status, 429);
    assert.ok(response.headers.get("retry-after"));
    assert.equal(api.calls.length, 0);

    // Health checks must remain unaffected.
    const health = await api.request("/api/health");
    assert.equal(health.status, 200);
});

// Request tracing
test("each response contains a unique request ID", async t => {
    const api = await startTestApp(t);

    const first = await api.request("/api/health");
    const second = await api.request("/api/health");

    const firstId = first.headers.get("x-request-id");
    const secondId = second.headers.get("x-request-id");

    assert.match(firstId, /^[0-9a-f-]{36}$/i);
    assert.match(secondId, /^[0-9a-f-]{36}$/i);

    assert.notEqual(firstId, secondId);

    await first.json();
    await second.json();
});