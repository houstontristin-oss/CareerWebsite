# Tristin — Personal Portfolio

A responsive, minimal personal portfolio built with plain HTML, CSS, and JavaScript.

## Run it locally on macOS

1. Unzip the project.
2. Open the `tristin-portfolio` folder in VS Code.
3. Open `index.html` in your browser. For a local development server, use the VS Code **Live Server** extension, or run this from Terminal inside the folder:

   ```bash
   python3 -m http.server 8000
   ```

   Then visit <http://localhost:8000>.

No npm install, build step, or framework required.

Note: Press Control + C within the terminal window to terminate the website process.

## Personalize before publishing

Search `index.html` for `TODO` and replace:
- `hello@example.com` with your public contact email.
- `YOUR-USERNAME` and `YOUR-PROFILE` with your GitHub and LinkedIn profile URLs.
- `assets/Tristin-Resume.pdf` by adding your current resume PDF to the `assets` folder.
- Project descriptions and cards as you publish more work.

Update the About copy and skill list so they reflect your current experience accurately. The current project cards are a starting point, not claims of finished public releases.

## Deploy with GitHub Pages

1. Create a GitHub repository (for example, `tristin-portfolio`).
2. Add the contents of this folder and push to the default branch.
3. In the repository, open **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**, select your default branch and `/ (root)`, then save.
5. GitHub will provide your public site URL after deployment.

## Structure

- `index.html` — content and page structure
- `styles.css` — visual system, responsive layout, motion
- `script.js` — reveal transitions, mobile menu, scroll progress, back-to-top
- `assets/` — add your resume and future images here

## Design notes

- Warm off-white canvas, near-black typography, muted gray surfaces, restrained orange accent.
- Large editorial typography inspired by the reference image.
- Responsive layout and reduced-motion support.
- No dependencies; all interactions are lightweight browser-native JavaScript.


## New pages
- `project-dracclivity.html` — dedicated project case-study scaffold with gameplay media slots and code walkthrough tabs.
- `resume.html` — dedicated PDF resume page. Add the PDF at `assets/Tristin-Resume.pdf` or update the path to match your filename.
- `project.js` — code walkthrough tab and copy interaction. Replace the placeholder code with excerpts from the actual Godot scripts before publishing.

## Dracclivity media
Add exported captures to `assets/dracclivity/` and replace the media placeholders in `project-dracclivity.html` with `<img>` elements pointing to those files. Suggested filenames: `gameplay.gif`, `movement.gif`, and `climbing.gif`.
