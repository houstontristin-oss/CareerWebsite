# Tristin W. Houston

[Visit my portfolio](https://houstontristin-oss.github.io/CareerWebsite/) · [Explore my projects](https://houstontristin-oss.github.io/CareerWebsite/projects.html) · [Read my résumé](assets/Tristin-Resume.pdf)

I built this site because a screenshot of a processor diagram doesn’t tell you much about what I did on a four-person team. I wanted you to be able to change two numbers, step through a program, and watch the values move through the registers.

I took that same approach with the rest of my work. I start with the problem, explain my part in solving it, and give you something to try when the project lends itself to a demo.

![A dragon over a moonlit forest above my name and Burlington, Vermont](assets/images/portfolio-share.jpg)

## A few things to try

| Project | What I wanted to show |
| --- | --- |
| [Catamount CPU](https://houstontristin-oss.github.io/CareerWebsite/projects/catamount-cpu.html) | I broke a short program into steps so you can follow the instructions and inspect the registers. Try adding 255 and 255. |
| [Gym Operations Lab](https://houstontristin-oss.github.io/CareerWebsite/projects/gym-operations.html) | At the gym, I sometimes have to check more than one place to answer a simple question about a waiver. I use fictional records to explore how that check could work in one place. |
| [SocialMediaLite](https://houstontristin-oss.github.io/CareerWebsite/projects/social-media-lite.html) | I turned a command-line application into a REST API. In the preview, you can change who you follow and see which posts appear in your feed. |
| [Database Query Tool](https://houstontristin-oss.github.io/CareerWebsite/projects/database-query-tool.html) | I made it possible to compare AND and OR against the same data and see exactly which records match. |
| [This website](https://houstontristin-oss.github.io/CareerWebsite/projects/career-website.html) | I show how the contact form prepares a request and handles different outcomes without sending an email. |

I built the previews in [JavaScript](assets/js/showcase.js) so they run in a browser with sample data. I link to the full implementations from the project pages.

## How I built the site

I use HTML, CSS and JavaScript for the frontend. GitHub Pages serves the files directly, so I can work on the entire layout without installing a frontend toolchain.

The part I had the most fun with was getting the dragon to feel like it belongs in the landscape. In [night.js](assets/js/night.js), I let the head follow the pointer and constrain the distance between each pair of joints. That gives the tail time to follow a turn. I keep the distant ridges still and let the closest trees bend as the dragon passes. Each treetop springs back while its trunk stays planted.

I limit the animation to about 30 frames per second when it’s flying on its own and up to 60 when it follows the pointer. I stop the loop when the sky leaves the viewport or the tab is hidden. For visitors who prefer reduced motion, I draw a still scene.

### Contact form

I run a separate Node.js and Express service on Render. I validate submissions, check a honeypot field and rate-limit requests before forwarding messages to Formspree. I log a request ID, HTTP status and duration so I can trace a failed request.

| Endpoint | How I use it |
| --- | --- |
| `GET /api/health` | I check whether Express is running. I verify email delivery separately. |
| `POST /api/contact` | I send the name, email, subject, message and honeypot field as JSON. |

## How I run it locally

I use Node.js 24 and Python 3.12. For a frontend-only review I start in the repository root with one command.

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

I open [localhost:8080](http://localhost:8080). For real contact submissions I also start the backend in a second terminal from the repository root.

```sh
cd backend
npm ci
cp -n .env.example .env
```

I replace the placeholder in `FORMSPREE_URL` with my own Formspree endpoint in `backend/.env`. The copy command preserves an existing configuration. I keep that file out of Git.

```sh
node --env-file=.env server.js
```

I check [localhost:3000/api/health](http://localhost:3000/api/health) first. If the form still fails, I look at the request method in the backend logs. I ran into this when I switched my frontend from port 8000 to 8080. The health check passed, but the browser’s `OPTIONS` request returned `403` before it could send the message. Adding the exact frontend origin to `ALLOWED_ORIGINS` and restarting Express fixed it.

## How I test changes

From the repository root I run these checks before pushing.

```sh
python3 tests/portfolio/links.py
node tests/portfolio/interactions.cjs
node tests/portfolio/flight.cjs
(cd backend && npm ci && npm test)
```

For browser tests I leave the frontend running, use a Python virtual environment with Playwright installed, and have Google Chrome available.

```sh
python3 -m pip install 'playwright>=1.55,<2'
python3 tests/portfolio/browser.py
```

My [frontend workflow](.github/workflows/portfolio-frontend.yml) checks five viewport widths from 320 to 1440 pixels, keyboard navigation and contact form responses. I intercept submissions in the browser tests so a test run never fills my inbox. I also run the [backend tests](.github/workflows/backend-ci.yml) separately.

### Lighthouse results

I recorded these mobile scores in [frontend run #2](https://github.com/houstontristin-oss/CareerWebsite/actions/runs/49943107686) on December 16, 2026. I used Lighthouse 12.8.2 against the local server in CI, before adding smaller gallery thumbnails. I keep this baseline separate from live-site measurements.

| Page | Performance | Accessibility | Best practices | SEO | Largest contentful paint |
| --- | ---: | ---: | ---: | ---: | ---: |
| Home | 100 | 100 | 100 | 100 | 1.2 s |
| Projects | 98 | 100 | 100 | 100 | 2.4 s |
| Catamount CPU | 100 | 100 | 100 | 100 | 1.3 s |

The gallery’s first thumbnail was the largest visible element in its report. I now give that image priority and provide smaller image sizes so phones can download fewer bytes. For my manual review, I check the gallery on a phone and navigate the demos with a keyboard.

## Deployment

I publish the frontend from `master` through GitHub Pages. For the backend I use `backend/` as the Render root, install dependencies with `npm ci` and start Express with `npm start`. I set the Formspree endpoint, allowed origins and proxy configuration in Render. The GitHub Pages origin is `https://houstontristin-oss.github.io` without the repository path.

After deployment I check the [live health endpoint](https://careerwebsite-ym7a.onrender.com/api/health), open the résumé, and send a message from the deployed site to confirm it reaches my inbox.
