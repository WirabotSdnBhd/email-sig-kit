# Wirabot email signature kit

A small browser tool for Wirabot teammates to create their Gmail signature from one official design. It is a static site hosted on GitHub Pages.

**Open the builder:** <https://wirabotsdnbhd.github.io/email-sig-kit/>

![Wirabot email signature builder with the example preview filled in](docs/preview.png)

## For teammates

1. Open the builder link above. No GitHub account is needed.
2. Fill in your full name, job title, work email, and (optionally) phone number. The signature updates as you type.
3. Click **Copy signature**.
4. In Gmail on a computer, open **Settings → See all settings → General → Signature**, create a signature, paste with <kbd>Ctrl</kbd>+<kbd>V</kbd> (<kbd>⌘</kbd>+<kbd>V</kbd> on Mac), and click **Save changes**.

The page has the same Gmail steps and a **Watch the setup video** button once a video URL is configured.

Notes:

- **Gmail on the web is the target.** Signatures created in Gmail on a computer display for recipients on every device, but the Gmail mobile app uses a separate, simpler mobile signature.
- **Download HTML** saves a standalone copy of the signature. It is a fallback if the clipboard is blocked, or if you want to keep a backup.
- **Your details stay in this browser.** They are saved in local storage so a refresh does not lose them, and are never sent anywhere. **Clear details** removes them.
- The phone number is optional. Leave it blank and the separator before it disappears.
- Long job titles (over 48 characters) are rejected so the title and company name stay on one line.

## For maintainers

### Change the shared company details

Edit [`site/config.json`](site/config.json), commit, and push to `main`. The deployment workflow tests and publishes the site automatically.

| Key | What it controls |
| --- | --- |
| `companyName` | The company name shown after the pipe on the subtitle line. |
| `website.label` / `website.url` | Text and link of the website pill. `url` must be `https://`. |
| `addressLines` | The office address, one array entry per line. Must contain exactly four non-empty lines. |
| `logoUrl` | Absolute `https://` URL of the logo embedded in copied signatures. Keep this URL stable. |
| `logoPath` | Path to the bundled logo, used only for the on-page preview when running locally. |
| `setupVideoUrl` | Leave as `""` to hide the video button. Set an `https://` URL to show **Watch the setup video** under the Gmail steps. |
| `colors` | Six-digit hex colours for the signature: `navy`, `orange` (divider and dot), `buttonColor` (website pill outline and solid hover fill, default `#F04B17`), `contact`, `muted`, `faint`, `separator`. The pill's pressed shade and the text colour for each state are derived automatically from `buttonColor` and `navy`. |

The page validates this file on load. A broken setting shows an error message instead of producing a malformed signature, and the checks reject missing or wrongly typed values.

**Do not rename or transfer the repository, or make it private on a free GitHub plan.** Once someone pastes their signature into Gmail, the logo URL is stored in every email they send. The current URL is:

```text
https://wirabotsdnbhd.github.io/email-sig-kit/assets/wirabot-logo.png
```

If the logo artwork changes, replace `site/assets/wirabot-logo.png` at the same path (108 × 108 px PNG for the 54 px display size) rather than renaming it.

### Add the setup video

1. Upload the Gmail walkthrough video somewhere that allows public or unlisted viewing via a link.
2. Put that URL in `setupVideoUrl` in `site/config.json`.
3. Commit and push. The **Watch the setup video** button appears below the Gmail steps and opens in a new tab.

### How it works

- [`site/signature.js`](site/signature.js) is the single source of truth for the signature. It builds a table-based, inline-styled HTML fragment that survives Gmail's signature editor. The same module validates the config and each person's details, and escapes every value before it reaches the markup.
- The live preview in [`site/app.js`](site/app.js) renders the exact HTML that **Copy signature** puts on the clipboard. While running on `localhost`, only the preview image is swapped to the bundled logo; copied and downloaded signatures always use the absolute `logoUrl`.
- The `wirabot.com` pill is an **outline** at rest: white fill, a 1px border in `buttonColor` (default `#F04B17`), and a brand navy label (18:1 on white). In the live preview and downloaded HTML it turns into a **solid** pill on hover (`#F04B17` fill and border, navy label at 4.9:1) and on press (`#C53D13`, 82% of the base, with white text at 5.2:1 and a 1px downward nudge). Each state picks whichever of white or brand navy has the higher contrast, so retuning `buttonColor` keeps the text readable.
- The pill shape, fill, border and text colour live on the wrapping table cell with the link inside. Three details are deliberate and must stay together:
  - the styles are inline on the `<td>` (plus `bgcolor` and `border-radius: 999px`), because Gmail keeps inline styles when the signature is pasted, whereas styling a bare inline link can lose the rounded shape;
  - the pill's own nested table uses `border-collapse: separate` instead of `collapse`, because a collapsed table cell renders its rounded border square even when the background is rounded;
  - the 999px radius clamps to half the pill height, so it stays fully rounded whatever the email client's line height.
- In the preview, clicking anywhere on the pill opens the website in a new tab so the form is not lost.
- **Gmail signature limitation:** pasting HTML into Gmail's signature editor strips `<style>` blocks and classes, keeping only inline styles. A pasted signature therefore shows the resting **outline** pill with its link working normally, but Gmail does not support custom hover or pressed effects inside signatures. The outline-to-solid change is limited to the builder preview and the downloaded HTML fallback.
- Copying writes both `text/html` and `text/plain` to the clipboard. If the async Clipboard API is unavailable, it selects the preview and uses the browser's copy command. If both fail, it leaves the signature selected and explains how to copy it manually.
- No backend, accounts, analytics, or third-party scripts. Fonts (Inter and Montserrat, SIL Open Font License) are self-hosted in `site/assets/fonts/`.
- The signature is roughly 3,000 characters, well below Gmail's 10,000-character signature limit. A test guards against it growing past 5,000 characters.
- The page sends `noindex, nofollow`, and the repository holds no personal details. The page itself is public.

### Local development

Requires Node.js 22+ and Python 3 for the tiny static server.

```bash
npm ci
npx playwright install chromium   # first time only, for browser tests
npm run serve                     # http://127.0.0.1:4173/
npm test                          # unit tests (signature markup, validation, config)
npm run test:ui                   # Chromium browser tests (copy, download, validation, layout)
```

The browser tests cover clipboard copy, fallback selection copy, downloads, validation, draft persistence, config failure, the optional video link, and layout from 320 px to 1440 px.

### First-time GitHub Pages setup

The repository is public. To publish:

1. In the repository, open **Settings → Pages → Build and deployment**.
2. Set **Source** to **GitHub Actions**. The workflow in [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) runs both test suites and deploys the `site/` folder.
3. Push to `main`, or run the workflow manually from the **Actions** tab. The site URL is shown on the deployment.

If **Pages** is not available, an organisation owner needs to allow it under **Organisation Settings → Member privileges → Pages creation → Public**. For public repositories on GitHub Free for organisations, Pages is available per repository at no cost.

### Gmail check before sharing changes

CI verifies the HTML, clipboard payload, downloads and layout, but it cannot log in to Gmail. After a change to the template, colours or logo, do one real paste test with a Gmail account:

1. Generate a signature with real details and click **Copy signature**.
2. Paste it into Gmail on the web under **Settings → General → Signature** and save.
3. Compose a new email, look at the signature, and send a test to yourself.
4. Check the logo loads, the job title and company sit on one line with a pipe, the address has four lines with postcode `46350`, the email/phone links work, and the signature still looks right in Gmail on a phone.

### Project layout

```text
site/                     static site deployed to GitHub Pages
  index.html              builder page and written Gmail steps
  styles.css              page design and responsive layout
  app.js                  form, preview, validation, copy/download
  signature.js            canonical signature generator and validators
  config.json             shared company details and brand colours
  assets/
    wirabot-logo.png      logo used in the page and in signatures
    fonts/                self-hosted Inter and Montserrat with licences
tests/
  signature.test.mjs      Node unit tests
  ui/builder.spec.js      Playwright browser tests
docs/preview.png          screenshot used in this README
.github/workflows/        test + GitHub Pages deployment
```
