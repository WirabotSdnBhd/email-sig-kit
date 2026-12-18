import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const config = JSON.parse(
  await readFile(new URL('../../site/config.json', import.meta.url), 'utf8'),
);

const DETAILS = {
  name: 'Nurul Aisyah',
  jobTitle: 'Senior Robotics Engineer',
  email: 'nurul.aisyah@wirabot.com',
  phone: '+60 12-345 6789',
};

const DEFAULT_STATUS =
  'Only the signature is copied. Paste it into Gmail with Ctrl+V (\u2318V on Mac).';

async function openBuilder(page) {
  await page.goto('/');
  await page.waitForFunction(() => document.documentElement.dataset.appState === 'ready');
  await page.evaluate(() => document.fonts.ready);
}

async function fillDetails(page, details = DETAILS) {
  await page.getByLabel('Full name').fill(details.name);
  await page.getByLabel('Job title').fill(details.jobTitle);
  await page.getByLabel('Work email').fill(details.email);
  await page.getByLabel('Phone number').fill(details.phone ?? '');
}

function trackErrors(page) {
  const errors = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });
  return errors;
}

test('loads shared company settings and starts with an example preview', async ({ page }) => {
  const errors = trackErrors(page);
  await openBuilder(page);

  await expect(page.locator('h1')).toContainText('Your signature,');
  await expect(page.locator('h1')).toContainText('ready for Gmail.');
  await expect(page.locator('#preview-state')).toHaveText('Example details');
  await expect(page.locator('#preview-state')).toHaveAttribute('data-state', 'example');
  await expect(page.locator('#copy-button')).toBeEnabled();
  await expect(page.locator('#download-button')).toBeEnabled();
  await expect(page.locator('#clear-button')).toBeDisabled();
  await expect(page.locator('#setup-video')).toBeVisible();
  await expect(page.locator('#video-link')).toBeHidden();
  await expect(page.locator('#setup-video-external')).toHaveAttribute(
    'href',
    'https://wirabotsdnbhd.github.io/email-sig-kit/assets/gmail-signature-tutorial.mp4',
  );
  const videoSrc = await page.locator('#setup-video-player').getAttribute('src');
  const videoPoster = await page.locator('#setup-video-player').getAttribute('poster');
  expect(new URL(videoSrc).pathname).toBe('/assets/gmail-signature-tutorial.mp4');
  expect(new URL(videoPoster).pathname).toBe('/assets/gmail-signature-tutorial-poster.jpg');

  const preview = page.locator('#signature-preview');
  await expect(preview).toContainText('Your Name');
  await expect(preview).toContainText('Job Title');
  await expect(preview).toContainText('Wirabot Sdn. Bhd.');
  await expect(preview).toContainText('name@wirabot.com');

  const previewData = await preview.evaluate((root) => {
    const tds = [...root.querySelectorAll('td')];
    const titleCell = tds.find(
      (td) =>
        td.querySelectorAll('td').length === 0 &&
        td.querySelectorAll('span').length >= 2 &&
        td.textContent.includes('Wirabot Sdn. Bhd.'),
    );
    const addressCell = tds.find((td) => td.textContent.includes('Unit 705, Block A,'));
    const image = root.querySelector('img');
    return {
      titleText: titleCell?.textContent.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim(),
      addressHtml: addressCell?.innerHTML ?? '',
      imageSrc: image?.getAttribute('src'),
      imageAlt: image?.getAttribute('alt'),
      tableWidth: Math.round(root.querySelector('table').getBoundingClientRect().width),
    };
  });

  expect(previewData.titleText).toBe('Job Title | Wirabot Sdn. Bhd.');
  expect(previewData.addressHtml.match(/<br>/g)?.length).toBe(3);
  expect(previewData.addressHtml).toContain('46350 Petaling Jaya, Selangor');
  expect(previewData.addressHtml).not.toContain('46359');
  expect(previewData.imageAlt).toBe('Wirabot');
  expect(new URL(previewData.imageSrc).pathname).toBe('/assets/wirabot-logo.png');
  expect(previewData.tableWidth).toBeGreaterThan(280);

  const fonts = await page.evaluate(() => ({
    inter: document.fonts.check('400 16px Inter'),
    montserrat: document.fonts.check('700 20px Montserrat'),
    h1Family: getComputedStyle(document.querySelector('h1')).fontFamily,
    overflow: document.documentElement.scrollWidth - window.innerWidth,
  }));
  expect(fonts.inter).toBe(true);
  expect(fonts.montserrat).toBe(true);
  expect(fonts.h1Family).toContain('Montserrat');
  expect(fonts.overflow).toBeLessThanOrEqual(0);

  expect(errors).toEqual([]);
});

test('filled details produce a ready signature with title, contact links and optional phone', async ({ page }) => {
  const errors = trackErrors(page);
  await openBuilder(page);
  await fillDetails(page);

  await expect(page.locator('#preview-state')).toHaveText('Ready to copy');
  await expect(page.locator('#preview-state')).toHaveAttribute('data-state', 'ready');

  const preview = page.locator('#signature-preview');
  await expect(preview).toContainText('Nurul Aisyah');
  await expect(preview).toContainText('Senior Robotics Engineer');
  await expect(preview).toContainText('Wirabot Sdn. Bhd.');
  await expect(preview).toContainText('nurul.aisyah@wirabot.com');
  await expect(preview).toContainText('+60 12-345 6789');

  const signature = await preview.evaluate((root) => {
    const siteLink = root.querySelector('a[href="https://wirabot.com"]');
    const sitePill = siteLink.closest('td');
    const pillRect = sitePill.getBoundingClientRect();
    const pillStyle = getComputedStyle(sitePill);
    return {
      title: [...root.querySelectorAll('td')]
        .find((td) => td.querySelectorAll('td').length === 0 && td.querySelectorAll('span').length >= 2)
        ?.textContent.replace(/\u00a0/g, ' ')
        .replace(/\s+/g, ' ')
        .trim(),
      mailto: root.querySelector('a[href^="mailto:"]')?.getAttribute('href'),
      tel: root.querySelector('a[href^="tel:"]')?.getAttribute('href'),
      telText: root.querySelector('a[href^="tel:"]')?.textContent,
      site: siteLink.textContent.replace(/\u00a0/g, ' '),
      siteBackground: pillStyle.backgroundColor,
      siteBgAttr: sitePill.getAttribute('bgcolor'),
      siteBorderColor: pillStyle.borderTopColor,
      siteBorderWidth: pillStyle.borderTopWidth,
      siteTableBorderCollapse: getComputedStyle(sitePill.closest('table')).borderCollapse,
      siteTextColor: getComputedStyle(siteLink).color,
      siteRadius: pillStyle.borderTopLeftRadius,
      sitePillHeight: pillRect.height,
      sitePillWidth: pillRect.width,
      siteTarget: siteLink.getAttribute('target'),
      siteRel: siteLink.getAttribute('rel'),
      address: [...root.querySelectorAll('td')]
        .find((td) => td.textContent.includes('Unit 705, Block A,'))
        ?.innerText.replace(/\u00a0/g, ' '),
    };
  });

  expect(signature.title).toBe('Senior Robotics Engineer | Wirabot Sdn. Bhd.');
  expect(signature.mailto).toBe('mailto:nurul.aisyah@wirabot.com');
  expect(signature.tel).toBe('tel:+60123456789');
  expect(signature.telText).toBe('+60 12-345 6789');
  expect(signature.site).toBe('wirabot.com  \u2197');
  // At rest the pill is an outline: white fill, orange border and navy label.
  expect(signature.siteBackground).toBe('rgb(255, 255, 255)');
  expect(signature.siteBgAttr).toBe('#FFFFFF');
  expect(signature.siteBorderColor).toBe('rgb(240, 75, 23)');
  expect(signature.siteBorderWidth).toBe('1px');
  // A separate border model is required for the rounded outline to render.
  expect(signature.siteTableBorderCollapse).toBe('separate');
  expect(signature.siteTextColor).toBe('rgb(10, 22, 40)');
  // The pill must stay fully rounded: its radius covers at least half its height.
  expect(signature.siteRadius).toBe('999px');
  expect(Number.parseFloat(signature.siteRadius)).toBeGreaterThanOrEqual(signature.sitePillHeight / 2);
  expect(signature.sitePillWidth).toBeGreaterThan(signature.sitePillHeight * 2);
  // The on-page preview opens the website in a new tab so the form is not lost.
  expect(signature.siteTarget).toBe('_blank');
  expect(signature.siteRel).toBe('noopener noreferrer');
  expect(signature.address.split('\n')).toEqual(config.addressLines);

  // Removing the phone keeps the signature valid and drops the separator.
  await page.getByLabel('Phone number').fill('');
  await expect(preview.locator('a[href^="tel:"]')).toHaveCount(0);
  await expect(preview).not.toContainText('\u00b7');
  await expect(page.locator('#preview-state')).toHaveText('Ready to copy');

  // Removing a required field turns the preview back into an example.
  await page.getByLabel('Work email').fill('');
  await expect(page.locator('#preview-state')).toHaveText('Example details');
  await expect(preview).toContainText('name@wirabot.com');
  await expect(preview).toContainText('Nurul Aisyah');

  expect(errors).toEqual([]);
});

test('missing and invalid details show inline errors, focus the first problem and clear when fixed', async ({ page }) => {
  const errors = trackErrors(page);
  await openBuilder(page);

  await page.locator('#copy-button').click();

  await expect(page.locator('#name')).toBeFocused();
  await expect(page.locator('#name-error')).toHaveText('Enter your full name.');
  await expect(page.locator('#job-title-error')).toHaveText('Enter your job title.');
  await expect(page.locator('#email-error')).toHaveText('Enter your work email.');
  await expect(page.locator('#phone-error')).toBeHidden();
  await expect(page.locator('#name')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('#phone')).not.toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('#copy-status')).toContainText('Check the highlighted fields before copying.');
  await expect(page.locator('#copy-status')).toHaveAttribute('data-tone', 'error');
  await expect(page.locator('#copy-button-label')).toHaveText('Copy signature');
  await expect(page.locator('#copy-button .icon-check')).toBeHidden();

  await page.getByLabel('Full name').fill('Nurul Aisyah');
  await expect(page.locator('#name-error')).toBeHidden();
  await expect(page.locator('#name')).not.toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('#copy-status')).toHaveText(DEFAULT_STATUS);

  await page.getByLabel('Job title').fill('Sales | Marketing');
  await expect(page.locator('#job-title-error')).toContainText('Leave out the pipe');
  await page.getByLabel('Job title').fill('Senior Robotics Engineer');
  await expect(page.locator('#job-title-error')).toBeHidden();

  await page.getByLabel('Work email').fill('not-an-email');
  await page.getByLabel('Work email').blur();
  await expect(page.locator('#email-error')).toContainText('valid email address');
  await page.getByLabel('Work email').fill('nurul.aisyah@wirabot.com');
  await expect(page.locator('#email-error')).toBeHidden();

  await page.getByLabel('Phone number').fill('abc');
  await expect(page.locator('#phone-error')).toContainText('Use numbers');
  await page.getByLabel('Phone number').fill('123');
  await expect(page.locator('#phone-error')).toContainText('7 to 15 digits');
  await page.getByLabel('Phone number').fill('');
  await expect(page.locator('#phone-error')).toBeHidden();
  await expect(page.locator('#preview-state')).toHaveText('Ready to copy');

  // Download uses the same validation and names the action in its message.
  await page.getByLabel('Work email').fill('');
  await page.locator('#download-button').click();
  await expect(page.locator('#email')).toBeFocused();
  await expect(page.locator('#copy-status')).toContainText('before downloading');

  expect(errors).toEqual([]);
});

test('details persist in this browser until cleared', async ({ page }) => {
  const errors = trackErrors(page);
  await openBuilder(page);
  await fillDetails(page);

  await page.reload();
  await page.waitForFunction(() => document.documentElement.dataset.appState === 'ready');

  await expect(page.getByLabel('Full name')).toHaveValue(DETAILS.name);
  await expect(page.getByLabel('Job title')).toHaveValue(DETAILS.jobTitle);
  await expect(page.getByLabel('Work email')).toHaveValue(DETAILS.email);
  await expect(page.getByLabel('Phone number')).toHaveValue(DETAILS.phone);
  await expect(page.locator('#preview-state')).toHaveText('Ready to copy');
  await expect(page.locator('#clear-button')).toBeEnabled();
  await expect(page.locator('#signature-preview')).toContainText('Nurul Aisyah');

  await page.locator('#clear-button').click();

  await expect(page.getByLabel('Full name')).toHaveValue('');
  await expect(page.getByLabel('Job title')).toHaveValue('');
  await expect(page.getByLabel('Work email')).toHaveValue('');
  await expect(page.getByLabel('Phone number')).toHaveValue('');
  await expect(page.locator('#signature-preview')).toContainText('Your Name');
  await expect(page.locator('#preview-state')).toHaveText('Example details');
  await expect(page.locator('#clear-button')).toBeDisabled();
  await expect(page.getByLabel('Full name')).toBeFocused();
  expect(await page.evaluate(() => localStorage.getItem('wirabot-signature-kit:v1'))).toBeNull();

  expect(errors).toEqual([]);
});

test('copy button puts rich HTML and plain text on the clipboard with the production logo URL', async ({ page, context }) => {
  const errors = trackErrors(page);
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await openBuilder(page);
  await fillDetails(page);

  await page.locator('#copy-button').click();

  await expect(page.locator('#copy-button')).toHaveAttribute('data-copied', 'true');
  await expect(page.locator('#copy-button-label')).toHaveText('Copied to clipboard');
  await expect(page.locator('#copy-status')).toHaveText(
    'Copied. Paste it into Gmail with Ctrl+V (\u2318V on Mac).',
  );
  await expect(page.locator('#copy-status')).toHaveAttribute('data-tone', 'success');
  await expect(page.locator('#copy-button .icon-check')).toBeVisible();
  await expect(page.locator('#copy-button .icon-copy')).toBeHidden();
  await expect(page.locator('#copy-button')).toHaveCSS('background-color', 'rgb(183, 235, 203)');

  const clipboard = await page.evaluate(async () => {
    const items = await navigator.clipboard.read();
    const output = {};
    for (const item of items) {
      for (const type of item.types) {
        const blob = await item.getType(type);
        output[type] = await blob.text();
      }
    }
    return output;
  });

  expect(clipboard['text/html']).toBeTruthy();
  expect(clipboard['text/plain']).toBeTruthy();

  const html = clipboard['text/html'];
  expect(html).toContain('Nurul Aisyah');
  expect(html).toContain('<span style="color: #555555;">Senior Robotics Engineer</span>');
  expect(html).toContain('&nbsp;|&nbsp;');
  expect(html).toContain('Wirabot Sdn. Bhd.');
  expect(html).toContain('href="mailto:nurul.aisyah@wirabot.com"');
  expect(html).toContain('href="tel:+60123456789"');
  expect(html).toContain('src="https://wirabotsdnbhd.github.io/email-sig-kit/assets/wirabot-logo.png"');
  expect(html).toContain('class="wb-site-pill"');
  expect(html).toContain('class="wb-site-link"');
  expect(html).toMatch(/href="https:\/\/wirabot\.com\/?"/);
  expect(html).toContain('bgcolor="#FFFFFF"');
  expect(html).toContain('background-color: #FFFFFF');
  expect(html).toContain('border: 1px solid #F04B17');
  expect(html).toContain('border-collapse: separate');
  expect(html).toContain('border-radius: 999px');
  expect(html).toContain('color: #0A1628');
  expect(html).not.toContain('target="_blank"');
  expect(html).not.toContain('<style');
  expect(html).toContain('46350 Petaling Jaya, Selangor');
  expect(html).not.toContain('127.0.0.1');
  expect(html.length).toBeLessThan(10000);

  const plain = clipboard['text/plain'];
  expect(plain).toContain('Nurul Aisyah\nSenior Robotics Engineer | Wirabot Sdn. Bhd.');
  expect(plain).toContain('nurul.aisyah@wirabot.com \u00b7 +60 12-345 6789');
  expect(plain).toContain('15, Jalan 16/11, off Jalan Damansara,\n46350 Petaling Jaya, Selangor');
  expect(plain).toContain('wirabot.com');

  await expect(page.locator('#copy-button-label')).toHaveText('Copy signature', { timeout: 4500 });
  await expect(page.locator('#copy-status')).toHaveText(DEFAULT_STATUS);
  await expect(page.locator('#copy-button')).toHaveAttribute('data-copied', 'false');

  expect(errors).toEqual([]);
});

test('editing details after copying resets the copied state', async ({ page, context }) => {
  const errors = trackErrors(page);
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await openBuilder(page);
  await fillDetails(page);

  await page.locator('#copy-button').click();
  await expect(page.locator('#copy-button-label')).toHaveText('Copied to clipboard');

  await page.getByLabel('Full name').fill('Nurul Aisyah Binti Ali');
  await expect(page.locator('#copy-button-label')).toHaveText('Copy signature');
  await expect(page.locator('#copy-button')).toHaveAttribute('data-copied', 'false');
  await expect(page.locator('#copy-status')).toHaveText(DEFAULT_STATUS);
  await expect(page.locator('#signature-preview')).toContainText('Nurul Aisyah Binti Ali');

  expect(errors).toEqual([]);
});

test('website pill fills solid on hover and presses on click in the preview', async ({ page }) => {
  const errors = trackErrors(page);
  await openBuilder(page);
  await fillDetails(page);

  const pill = page.locator('#signature-preview .wb-site-pill');
  const link = page.locator('#signature-preview .wb-site-link');
  await expect(link).toHaveAttribute('target', '_blank');
  await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  // At rest it is an outline pill.
  await expect(pill).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await expect(pill).toHaveCSS('border-top-color', 'rgb(240, 75, 23)');
  await expect(pill).toHaveCSS('border-top-width', '1px');
  await expect(link).toHaveCSS('color', 'rgb(10, 22, 40)');
  await expect(pill).toHaveCSS('border-top-left-radius', '999px');

  // Hover fills it solid with the brand orange; navy text stays readable.
  await pill.hover();
  await expect(pill).toHaveCSS('background-color', 'rgb(240, 75, 23)');
  await expect(pill).toHaveCSS('border-top-color', 'rgb(240, 75, 23)');
  await expect(link).toHaveCSS('color', 'rgb(10, 22, 40)');

  // Keep the test page in place while a real mouse press exercises :active.
  await page.evaluate(() => {
    document
      .querySelector('#signature-preview .wb-site-link')
      .addEventListener('click', (event) => event.preventDefault());
  });
  const box = await pill.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await expect(pill).toHaveCSS('background-color', 'rgb(197, 61, 19)');
  await expect(pill).toHaveCSS('border-top-color', 'rgb(197, 61, 19)');
  await expect(pill).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, 1)');
  await expect(link).toHaveCSS('color', 'rgb(255, 255, 255)');

  await page.mouse.up();
  await expect(pill).toHaveCSS('background-color', 'rgb(240, 75, 23)');
  await expect(pill).toHaveCSS('border-top-color', 'rgb(240, 75, 23)');
  await expect(link).toHaveCSS('color', 'rgb(10, 22, 40)');
  await page.mouse.move(8, 8);
  await expect(pill).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await expect(pill).toHaveCSS('border-top-color', 'rgb(240, 75, 23)');
  await expect(link).toHaveCSS('color', 'rgb(10, 22, 40)');

  // Retuning the shared colour moves the hover fill and pressed shade with it.
  await page.route('**/config.json', (route) =>
    route.fulfill({
      json: { ...config, colors: { ...config.colors, buttonColor: '#AA5533' } },
    }),
  );
  await openBuilder(page);
  await fillDetails(page);
  const retuned = page.locator('#signature-preview .wb-site-pill');
  const retunedLink = page.locator('#signature-preview .wb-site-link');
  await expect(retuned).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await expect(retuned).toHaveCSS('border-top-color', 'rgb(170, 85, 51)');
  await expect(retunedLink).toHaveCSS('color', 'rgb(10, 22, 40)');
  await retuned.hover();
  await expect(retuned).toHaveCSS('background-color', 'rgb(170, 85, 51)');
  await expect(retuned).toHaveCSS('border-top-color', 'rgb(170, 85, 51)');
  await expect(retunedLink).toHaveCSS('color', 'rgb(255, 255, 255)');

  expect(errors).toEqual([]);
});

test('falls back to selecting the preview when the async clipboard is blocked', async ({ page }) => {
  const errors = trackErrors(page);
  await openBuilder(page);
  await fillDetails(page);

  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { write: () => Promise.reject(new Error('Clipboard blocked')) },
    });
    const realExecCommand = document.execCommand.bind(document);
    window.__copyAttempts = [];
    document.execCommand = (command) => {
      window.__copyAttempts.push({
        command,
        selected: window.getSelection()?.toString() ?? '',
      });
      return realExecCommand(command);
    };
  });

  await page.locator('#copy-button').click();

  await expect(page.locator('#copy-button')).toHaveAttribute('data-copied', 'true');
  await expect(page.locator('#copy-status')).toHaveAttribute('data-tone', 'success');

  const attempts = await page.evaluate(() => window.__copyAttempts);
  expect(attempts).toHaveLength(1);
  expect(attempts[0].command).toBe('copy');
  expect(attempts[0].selected).toContain('Nurul Aisyah');
  expect(attempts[0].selected).toContain('Senior Robotics Engineer');
  expect(attempts[0].selected).toContain('46350 Petaling Jaya, Selangor');

  const selectionText = await page.evaluate(() => window.getSelection()?.toString() ?? '');
  expect(selectionText).toContain('Nurul Aisyah');
  expect(selectionText).not.toContain('Add it to Gmail');

  expect(errors).toEqual([]);
});

test('explains how to copy manually when both clipboard methods fail', async ({ page }) => {
  const errors = trackErrors(page);
  await openBuilder(page);
  await fillDetails(page);

  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { write: () => Promise.reject(new Error('Clipboard blocked')) },
    });
    document.execCommand = () => false;
  });

  await page.locator('#copy-button').click();

  await expect(page.locator('#copy-button')).toHaveAttribute('data-copied', 'false');
  await expect(page.locator('#copy-button-label')).toHaveText('Copy signature');
  await expect(page.locator('#copy-status')).toHaveAttribute('data-tone', 'error');
  await expect(page.locator('#copy-status')).toContainText('Automatic copy did not work.');
  await expect(page.locator('#copy-status')).toContainText('press Ctrl+C');

  const selectionText = await page.evaluate(() => window.getSelection()?.toString() ?? '');
  expect(selectionText).toContain('Nurul Aisyah');
  expect(selectionText).toContain('Wirabot Sdn. Bhd.');

  await page.getByLabel('Full name').fill('Nurul Aisyah Binti Ali');
  await expect(page.locator('#copy-status')).toHaveText(DEFAULT_STATUS);
  await expect(page.locator('#copy-status')).toHaveAttribute('data-tone', 'neutral');

  expect(errors).toEqual([]);
});

test('download button saves a complete HTML document with the signature', async ({ page }) => {
  const errors = trackErrors(page);
  await openBuilder(page);
  await fillDetails(page);

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#download-button').click(),
  ]);

  expect(download.suggestedFilename()).toBe('wirabot-email-signature-nurul-aisyah.html');
  const filePath = await download.path();
  const file = await readFile(filePath, 'utf8');

  expect(file.startsWith('<!DOCTYPE html>')).toBe(true);
  expect(file).toContain('<title>Nurul Aisyah | Wirabot email signature</title>');
  expect(file).toContain('Senior Robotics Engineer</span><span style="color: #A6ADB7;">&nbsp;|&nbsp;</span>Wirabot Sdn. Bhd.');
  expect(file).toContain('src="https://wirabotsdnbhd.github.io/email-sig-kit/assets/wirabot-logo.png"');
  expect(file).toContain('border: 1px solid #F04B17; border-radius: 999px; padding: 5px 13px;');
  expect(file).toContain('background-color: #FFFFFF;');
  expect(file).toContain('.wb-site-pill:hover {\n    background-color: #F04B17 !important;\n    border-color: #F04B17 !important;');
  expect(file).toContain('.wb-site-pill:hover .wb-site-link {\n    color: #0A1628 !important;');
  expect(file).toContain('.wb-site-pill:active,\n  .wb-site-pill:has(.wb-site-link:active) {\n    background-color: #C53D13 !important;\n    border-color: #C53D13 !important;');
  expect(file).toContain('transform: translateY(1px);');
  expect(file).toContain('46350 Petaling Jaya, Selangor');
  expect(file).not.toContain('127.0.0.1');

  await expect(page.locator('#copy-status')).toContainText('HTML file downloaded.');
  await expect(page.locator('#copy-status')).toHaveAttribute('data-tone', 'success');

  expect(errors).toEqual([]);
});

test('direct setup video plays inline in the Gmail setup section', async ({ page }) => {
  const errors = trackErrors(page);
  await openBuilder(page);

  await expect(page.locator('#setup-video')).toBeVisible();
  await expect(page.locator('#video-link')).toBeHidden();
  await expect(page.locator('#setup-video-play')).toBeVisible();
  await expect(page.locator('#setup-video-player')).not.toHaveAttribute('controls', '');

  await page.locator('#setup-video-play').click();

  await expect(page.locator('#setup-video-play')).toBeHidden();
  await expect(page.locator('#setup-video-frame')).toHaveAttribute('data-started', 'true');
  const controlsEnabled = await page.locator('#setup-video-player').evaluate((el) => el.controls);
  expect(controlsEnabled).toBe(true);

  expect(errors).toEqual([]);
});

test('setup video link appears as fallback for external video hosts and hides when empty', async ({ page }) => {
  const errors = trackErrors(page);
  const videoUrl = 'https://www.youtube.com/watch?v=wirabot-setup';
  await page.route('**/config.json', (route) =>
    route.fulfill({ json: { ...config, setupVideoUrl: videoUrl } }),
  );
  await openBuilder(page);

  const link = page.locator('#video-link');
  await expect(page.locator('#setup-video')).toBeHidden();
  await expect(link).toBeVisible();
  await expect(link).toHaveAttribute('href', videoUrl);
  await expect(link).toHaveAttribute('target', '_blank');
  await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  await expect(link).toContainText('Watch the setup video');

  await page.unroute('**/config.json');
  await page.route('**/config.json', (route) =>
    route.fulfill({ json: { ...config, setupVideoUrl: '' } }),
  );
  await openBuilder(page);
  await expect(page.locator('#setup-video')).toBeHidden();
  await expect(page.locator('#video-link')).toBeHidden();

  expect(errors).toEqual([]);
});

test('an invalid shared configuration shows a clear error instead of a broken form', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));

  await page.route('**/config.json', (route) =>
    route.fulfill({ json: { ...config, addressLines: ['Only one line'] } }),
  );
  await page.goto('/');
  await page.waitForFunction(() => document.documentElement.dataset.appState === 'error');

  await expect(page.locator('.config-error')).toBeVisible();
  await expect(page.locator('.config-error')).toContainText('could not be loaded');
  await expect(page.locator('.config-error')).toContainText('site/config.json');
  await expect(page.locator('#preview-state')).toHaveText('Unavailable');
  await expect(page.locator('#preview-state')).toHaveAttribute('data-state', 'error');
  await expect(page.locator('#copy-button')).toBeDisabled();
  await expect(page.locator('#download-button')).toBeDisabled();

  expect(pageErrors).toEqual([]);
});

test('the page fits every viewport and the signature stays fully visible in the preview', async ({ page }) => {
  const errors = trackErrors(page);
  await openBuilder(page);
  await fillDetails(page);

  for (const [width, height] of [
    [1440, 900],
    [1024, 768],
    [768, 1024],
    [390, 844],
    [320, 700],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(120);

    const layout = await page.evaluate(() => {
      const scroll = document.querySelector('#preview-scroll');
      const sheet = document.querySelector('.sheet').getBoundingClientRect();
      const table = document.querySelector('#signature-preview table').getBoundingClientRect();
      const heading = document.querySelector('h1').getBoundingClientRect();
      const stage = document.querySelector('.stage').getBoundingClientRect();
      const scrollRect = scroll.getBoundingClientRect();
      const controls = [
        '.brand',
        '.header-link',
        '#clear-button',
        '#name',
        '#copy-button',
        '#download-button',
        '.footer-inner a',
      ].map((selector) => {
        const rect = document.querySelector(selector).getBoundingClientRect();
        return { selector, height: rect.height, width: rect.width };
      });
      return {
        docWidth: document.documentElement.scrollWidth,
        viewportWidth: window.innerWidth,
        previewScrolls: scroll.scrollWidth > scroll.clientWidth + 1,
        hintHidden: document.querySelector('#scroll-hint').hidden,
        previewTabIndex: scroll.getAttribute('tabindex'),
        previewScrollLeft: scrollRect.left,
        previewScrollRight: scrollRect.right,
        sheetLeft: sheet.left,
        sheetRight: sheet.right,
        tableLeft: table.left,
        tableRight: table.right,
        headingLeft: heading.left,
        headingRight: heading.right,
        stageLeft: stage.left,
        stageRight: stage.right,
        controls,
      };
    });

    expect(layout.docWidth, `page overflow at ${width}px`).toBeLessThanOrEqual(layout.viewportWidth);
    expect(layout.previewScrollLeft).toBeGreaterThanOrEqual(0);
    expect(layout.previewScrollRight).toBeLessThanOrEqual(layout.viewportWidth);

    if (width >= 360) {
      // The preview scales to show the complete signature.
      expect(layout.previewScrolls, `preview overflow at ${width}px`).toBe(false);
      expect(layout.hintHidden, `scroll hint at ${width}px`).toBe(true);
      expect(layout.tableLeft).toBeGreaterThanOrEqual(layout.sheetLeft);
      expect(layout.tableRight).toBeLessThanOrEqual(layout.sheetRight + 1);
    } else {
      // On very narrow phones the signature would be too small to scale, so
      // the preview scrolls with a visible hint and keyboard access.
      expect(layout.previewScrolls, `preview is scrollable at ${width}px`).toBe(true);
      expect(layout.hintHidden, `scroll hint at ${width}px`).toBe(false);
      expect(layout.previewTabIndex).toBe('0');
      expect(layout.tableLeft).toBeGreaterThanOrEqual(layout.previewScrollLeft);
    }

    expect(layout.headingLeft).toBeGreaterThanOrEqual(0);
    expect(layout.headingRight).toBeLessThanOrEqual(layout.viewportWidth);
    expect(layout.stageLeft).toBeGreaterThanOrEqual(0);
    expect(layout.stageRight).toBeLessThanOrEqual(layout.viewportWidth);

    for (const control of layout.controls) {
      expect(control.height, `${control.selector} height at ${width}px`).toBeGreaterThanOrEqual(44);
      expect(control.width, `${control.selector} width at ${width}px`).toBeGreaterThan(0);
    }
  }

  expect(errors).toEqual([]);
});

test('keyboard users can reach the skip link first and activate copy with Enter', async ({ page, context }) => {
  const errors = trackErrors(page);
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await openBuilder(page);

  await page.keyboard.press('Tab');
  const firstFocus = await page.evaluate(() => ({
    text: document.activeElement?.textContent?.trim(),
    top: document.activeElement?.getBoundingClientRect().top ?? -1,
  }));
  expect(firstFocus.text).toBe('Skip to your details');
  expect(firstFocus.top).toBeGreaterThanOrEqual(0);

  await fillDetails(page);
  await page.locator('#copy-button').focus();
  await page.keyboard.press('Enter');

  await expect(page.locator('#copy-button')).toHaveAttribute('data-copied', 'true');
  await expect(page.locator('#copy-status')).toHaveAttribute('data-tone', 'success');

  expect(errors).toEqual([]);
});
