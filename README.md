# CareerWebsite

[![Backend CI](https://github.com/houstontristin-oss/CareerWebsite/actions/workflows/backend-ci.yml/badge.svg?branch=master)](https://github.com/houstontristin-oss/CareerWebsite/actions/workflows/backend-ci.yml)

**A full-stack personal software development portfolio built with vanilla JavaScript and an independently deployed Node.js/Express API.**

[Live Portfolio](https://houstontristin-oss.github.io/CareerWebsite/) · [API Health Check](https://careerwebsite-ym7a.onrender.com/api/health) · [GitHub Profile](https://github.com/houstontristin-oss) · [LinkedIn](https://www.linkedin.com/in/tristinhoustonsoftware/)

## Overview

My Career Website showcases my education, technical skills, professional experience, and software development projects. It also serves as a practical study in building, integrating, testing, deploying, and maintaining a web application.

Originally a static HTML, CSS, and JavaScript portfolio, the project evolved into a full-stack application with a dedicated Express API. The frontend is hosted on GitHub Pages, the backend on Render, and contact submissions are delivered through Formspree.

Beyond building a functional website, my goal was to gain hands-on experience with the software development lifecycle: designing a client/server architecture, troubleshooting production infrastructure, validating API behavior, automating tests, and improving application observability.

## Features

### Frontend

- Responsive, multi-page portfolio with home, about, projects, and résumé pages.
- Dedicated project detail pages with artwork, technical descriptions, and source repository links.
- Interactive three-slide project carousel with five-second automatic transitions, navigation dots, pause-on-hover/focus behavior, and reduced-motion awareness.
- Mobile navigation and an expandable contact form with a live character counter, validation, submission feedback, and rate-limit error handling.
- Automatic API endpoint selection for local development and production.

### Backend

- Express REST-style API with health and contact endpoints.
- JSON request parsing and server-side input validation.
- Cross-origin request handling with an environment-configured origin allowlist.
- Honeypot-based spam prevention and contact rate limiting.
- Formspree integration for message delivery.
- Environment-specific configuration and reverse proxy handling.
- Structured JSON logging with unique request identifiers and response durations.
- Twelve automated integration tests and a GitHub Actions CI workflow.

## Technology Stack

| Layer | Technologies |
| --- | --- |
| Frontend | HTML5, CSS3, vanilla JavaScript |
| Backend | Node.js 24, Express 5, CommonJS |
| API integration | Fetch API, HTTP, JSON, CORS |
| Abuse prevention | express-rate-limit, honeypot, input validation |
| External service | Formspree |
| Testing | Node.js test runner, strict assertions, mocked Fetch responses |
| Observability | JSON logs, request UUIDs, HTTP status and duration tracking |
| Development tooling | npm, Git, GitHub, curl |
| Deployment | GitHub Pages, Render |
| Continuous integration | GitHub Actions |

The portfolio does not use a frontend framework or its own database. Technologies showcased in individual project pages are distinct from the website's runtime dependencies.

## Featured Projects

| Project | Description |
| --- | --- |
| [SocialMediaLite](projects/social-media-lite.html) | A database-backed social networking application modernized into a tested REST API with authentication, relational data models, and automated quality gates. |
| [Full-Stack Portfolio](projects/career-website.html) | A responsive portfolio with a separately deployed Express backend, validated contact requests, automated integration tests, and request tracing. |
| [Differential Privacy](projects/dataset-privacy.html) | A collaborative experimental study of privacy-preserving statistical queries and machine learning using the COMPAS dataset. |
| [Gym Operations Lab](projects/gym-operations.html) | An independent, discovery-led engineering project exploring recurring operational problems in fitness facilities, with a focus on requirements and measurable outcomes. |
| [Database Query Tool](projects/database-query-tool.html) | SQL-like query parsing and Firestore integration. |
| [Catamount CPU](projects/catamount-cpu.html) | Team-built simulated 16-bit processor. |
| [Dracclivity](projects/dracclivity.html) | An original 2D precision platformer in development using Godot and GDScript. |
| [Coders of Catan](projects/coders-of-catan.html) | A team-developed Python/Arcade project featuring board rendering and interactive visual systems. |
| [Database Systems](projects/databases.html) | An academic gym management database project using SQLite, Python, Flask, and attendance analytics. |

## System Architecture

```mermaid
flowchart TD
    A["GitHub Pages: static portfolio"] -->|HTML, CSS, JavaScript| B["Visitor's browser"]
    B -->|HTTPS JSON request| C["Render: Express API"]
    C -->|Validated contact request| D["Formspree"]
    D -->|Service response| C
    C -->|JSON result| B
```

The browser communicates with the Node.js API directly. GitHub Pages serves static assets and does not execute backend code.

The frontend selects its API base URL according to the browser's hostname:

| Environment | Frontend | API |
| --- | --- | --- |
| Local development | `http://localhost:8000` | `http://localhost:3000` |
| Production | GitHub Pages | `https://careerwebsite-ym7a.onrender.com` |

### Backend design

The backend separates application construction from HTTP server startup:

- **`app.js`** exports a `createApp()` factory responsible for configuring Express, middleware, API routes, and delivery integration.
- **`server.js`** constructs the application and listens on the configured port.
- **`tests/api.test.js`** creates isolated application instances on ephemeral localhost ports.

The application factory accepts configuration and a Fetch implementation as dependencies. Tests inject a simulated Formspree client, allowing the real HTTP API to be exercised without delivering emails, consuming submission allowances, or requiring production credentials.

### Contact request lifecycle

1. Receive the browser's JSON request and generate a request identifier.
2. Apply CORS middleware and parse the JSON body.
3. Enforce the contact endpoint's rate limit.
4. Reject spam honeypot values and validate field types, required values, lengths, and email format.
5. Forward sanitized (trimmed) fields to Formspree.
6. Return an appropriate JSON response and record the completed HTTP request.

## API Reference

Base URLs: `http://localhost:3000` (local) or `https://careerwebsite-ym7a.onrender.com` (production).

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Verify the API is running. |
| POST | `/api/contact` | Validate and forward a contact submission. |
| OPTIONS | API paths | Handle browser CORS preflight requests. |

### GET /api/health

Example HTTP 200 response:

```json
{
  "status": "success",
  "message": "Portfolio backend is running!",
  "timestamp": "2026-12-10T12:00:00.000Z"
}
```

The timestamp is generated dynamically. The health endpoint is not subject to the contact rate limit.

### POST /api/contact

Requests use `Content-Type: application/json`.

| Field | Required | Validation |
| --- | --- | --- |
| `name` | Yes | String, 1–100 characters after trimming |
| `email` | Yes | String, basic email format, maximum 254 characters |
| `subject` | No | String, maximum 150 characters |
| `message` | Yes | String, 1–500 characters after trimming |
| `_gotcha` | No | Honeypot; empty or omitted |

Example request:

```json
{
  "name": "Example Developer",
  "email": "developer@example.com",
  "subject": "Portfolio inquiry",
  "message": "I'd like to learn more about your projects.",
  "_gotcha": ""
}
```

Successful response when Formspree accepts the submission:

```json
{
  "status": "success",
  "message": "Your message was submitted successfully!",
  "delivery": "formspree"
}
```

| Status code | Meaning |
| --- | --- |
| 200 | Successful health check or accepted contact submission |
| 204 | Allowed CORS preflight |
| 400 | Invalid contact fields or populated honeypot |
| 403 | Disallowed CORS preflight |
| 429 | Contact rate limit exceeded |
| 502 | External delivery service returned an unsuccessful response |
| 500 | Exception while attempting contact delivery |

## Reliability and Abuse Prevention

### Validation and CORS

The backend validates requests independently of the browser, rejecting missing fields, unexpected types, excessive field lengths, malformed email addresses, and populated honeypot values.

The CORS allowlist is configured separately for each environment. Local development permits the frontend on port 8000, and production permits the GitHub Pages origin. CORS is a browser access policy, not authentication or a substitute for server-side validation.

### Rate limiting and reverse proxies

The contact endpoint accepts up to **five requests per client IPv4 address or IPv6 subnet in a 15-minute window**. Excess requests return HTTP 429 and rate-limit response headers. The frontend displays a specific rate-limit message.

The backend uses an in-memory rate-limit store, appropriate for a small single-instance application. Counters reset when the process restarts and are not shared across instances.

Production proxy configuration was investigated using temporary diagnostics, comparing the detected IP against the actual client IP and testing a supplied forwarding header. The observed public Render request path required three trusted hops, while local development requires none. The diagnostic route was removed after verification. Proxy settings should be revalidated if the hosting architecture changes.

### Structured logging and request tracing

The application generates a unique UUID for each request and returns it in the `X-Request-Id` response header. Completed HTTP requests are logged as JSON, including the method, recognized endpoint, status code, severity, and elapsed time.

Example entry:

```json
{
  "timestamp": "2026-12-10T12:00:00.000Z",
  "level": "info",
  "event": "http_request",
  "requestId": "c07e5487-89c5-4a8b-8719-703a42a5ba67",
  "method": "GET",
  "path": "/api/health",
  "status": 200,
  "durationMs": 3
}
```

Formspree rejection and delivery-error events use the same request ID, enabling related log entries to be correlated. The application avoids including contact form contents or raw third-party error text in its structured logs.

## Project Structure

```text
CareerWebsite/
├── .github/
│   └── workflows/
│       └── backend-ci.yml
├── backend/
│   ├── app.js
│   ├── server.js
│   ├── package.json
│   ├── package-lock.json
│   └── tests/
│       └── api.test.js
├── assets/
│   ├── css/
│   │   └── styles.css
│   ├── js/
│   │   └── main.js
│   ├── images/
│   │   ├── databases/
│   │   └── dracclivity/
│   ├── Tristin-Resume.pdf
│   └── additional project artwork
├── projects/
│   ├── dracclivity.html
│   ├── coders-of-catan.html
│   └── databases.html
├── index.html
├── about.html
├── projects.html
├── resume.html
├── .gitignore
└── README.md
```

Generated dependency directories and local environment files are excluded from version control. The original root-level server prototype and previously tracked npm dependencies were removed during repository cleanup.

## Local Development

### Prerequisites

- Git
- Node.js 24 and npm
- Python 3 (for serving the static frontend)
- A modern browser and curl

### 1. Clone and install

```bash
git clone https://github.com/houstontristin-oss/CareerWebsite.git
cd CareerWebsite/backend
npm ci
```

### 2. Configure the backend

Create a local `backend/.env` file:

```dotenv
PORT=3000
FORMSPREE_URL=https://formspree.io/f/your-form-id
ALLOWED_ORIGINS=http://localhost:8000,http://127.0.0.1:8000
TRUST_PROXY_HOPS=0
```

Replace the example Formspree URL with an endpoint you control. The current application requires a nonempty `FORMSPREE_URL` to start.

Do not commit the local environment file. Node.js loads it natively using its environment-file command-line option.

### 3. Start the backend

From the `backend/` directory:

```bash
npm start
```

For development with automatic restarts:

```bash
npm run dev
```

### 4. Start the frontend

In a separate terminal, from the repository root:

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [http://localhost:8000](http://localhost:8000). The browser will use the local API on port 3000.

The static frontend requires no npm installation or build step.

## Testing

### Automated integration tests

From the backend directory:

```bash
npm test
```

The suite uses Node.js's built-in test runner and assertion library to exercise real HTTP responses with injected, simulated Formspree delivery.

| Test coverage | Expected behavior |
| --- | --- |
| Health check | HTTP 200 with success and timestamp |
| Allowed CORS origin | HTTP 204 and matching CORS header |
| Unlisted CORS origin | HTTP 403 |
| Missing fields | HTTP 400 |
| Invalid email | HTTP 400 |
| Honeypot | HTTP 400 |
| Excessive message length | HTTP 400 |
| Invalid data type | HTTP 400 |
| Valid contact payload | HTTP 200; verify forwarded payload |
| Upstream delivery failure | HTTP 502 |
| Contact rate limiting | Sixth request returns HTTP 429; health still works |
| Request tracing | Distinct response request identifiers |

All twelve tests have been verified locally. Structured logs for simulated failures are expected during tests. No real Formspree messages are sent.

### Manual API checks

```bash
curl -i http://localhost:3000/api/health
```

To test validation without sending a real message:

```bash
curl -i -X POST http://localhost:3000/api/contact \
  -H "Content-Type: application/json" \
  -d '{}'
```

To inspect production CORS behavior:

```bash
curl -i -X OPTIONS https://careerwebsite-ym7a.onrender.com/api/contact \
  -H "Origin: https://houstontristin-oss.github.io" \
  -H "Access-Control-Request-Method: POST" \
  -H "Access-Control-Request-Headers: content-type"
```

To inspect the production health endpoint:

```bash
curl -i https://careerwebsite-ym7a.onrender.com/api/health
```

## Continuous Integration

The [Backend CI workflow](.github/workflows/backend-ci.yml) runs on pushes to `master`, pull requests targeting `master`, and manual triggers.

```mermaid
flowchart TD
    A["Push or pull request"] --> B["GitHub Actions runner"]
    B --> C["Checkout and Node.js 24"]
    C --> D["npm ci"]
    D --> E["npm test"]
    E --> F["Pass or fail"]
```

The workflow installs locked backend dependencies and executes the integration test suite on a GitHub-hosted Linux runner. Mocked delivery and isolated test configuration eliminate the need for production environment variables in CI.

This is continuous integration; the Render service's deployment process is separate and is not currently gated by the CI result.

## Deployment

| Setting | Frontend | Backend |
| --- | --- | --- |
| Host | GitHub Pages | Render |
| Application | Static website | Node.js/Express web service |
| Source | Repository root | `backend/` |
| Build command | No compilation required | `npm install` |
| Start command | Not applicable | `npm start` |
| Port | HTTPS | Environment-provided `PORT` |

### Render configuration

| Variable | Production configuration |
| --- | --- |
| `PORT` | Provided by Render |
| `FORMSPREE_URL` | Portfolio's Formspree endpoint |
| `ALLOWED_ORIGINS` | `https://houstontristin-oss.github.io` |
| `TRUST_PROXY_HOPS` | `3` for the verified public request path |

The server listens on `0.0.0.0` so it can receive requests from Render's proxy. Configuration is managed through Render rather than committed environment files.

## Engineering Experience

This project provided practical experience across the software development lifecycle:

- **Application design:** responsive frontend development, client/server separation, REST-style endpoints, and dependency injection.
- **Backend engineering:** input validation, error handling, rate limiting, environment management, and third-party API integration.
- **Production troubleshooting:** diagnosing cross-origin failures, verifying deployments, resolving Git branch divergence, investigating reverse proxy behavior, and identifying stale local server processes.
- **Quality assurance:** manual HTTP testing with curl, automated integration tests, external-service mocking, and regression testing.
- **DevOps:** independently hosting frontend and backend components, managing dependencies with npm, incorporating GitHub Actions, and diagnosing a CI failure caused by incomplete committed files.
- **Observability:** structured logs, request tracing, response timing, and correlating upstream failures with individual requests.

## Future Improvements

- Introduce a CI-gated deployment process.
- Add automated tests for transport exceptions and additional API edge cases.
- Consider persistent rate-limit storage if scaling beyond one backend instance.
- Expand application monitoring, accessibility checks, and performance testing.

## Author

**Tristin Houston** — Software developer with a background in computer science and information systems.

[Portfolio](https://houstontristin-oss.github.io/CareerWebsite/) · [GitHub](https://github.com/houstontristin-oss) · [LinkedIn](https://www.linkedin.com/in/tristinhoustonsoftware/)
