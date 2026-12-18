import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

import {
  FIELD_LIMITS,
  GMAIL_SIGNATURE_LIMIT,
  buildDocumentHtml,
  buildDownloadFilename,
  buildPlainText,
  buildSignatureHtml,
  cleanDetails,
  getSiteButtonPalette,
  normalizePhoneForTel,
  validateConfig,
  validateDetails,
} from '../site/signature.js';

const config = JSON.parse(
  await readFile(new URL('../site/config.json', import.meta.url), 'utf8'),
);

const adam = {
  name: 'Adam Zailani',
  jobTitle: 'Business Development Manager',
  email: 'adamzailani@wirabot.com',
  phone: '+60 18-310 9742',
};

function luminance(hex) {
  const channels = [1, 3, 5].map((offset) => Number.parseInt(hex.slice(offset, offset + 2), 16) / 255);
  const linear = channels.map((value) =>
    value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrastRatio(first, second) {
  const [lighter, darker] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
}

test('team config is valid and holds the final company details', () => {
  assert.deepEqual(validateConfig(config), []);
  assert.equal(config.companyName, 'Wirabot Sdn. Bhd.');
  assert.equal(config.logoUrl, 'https://wirabotsdnbhd.github.io/email-sig-kit/assets/wirabot-logo.png');
  assert.equal(config.addressLines.length, 4);
  assert.equal(config.addressLines[3], '46350 Petaling Jaya, Selangor');
  assert.equal(
    config.setupVideoUrl,
    'https://wirabotsdnbhd.github.io/email-sig-kit/assets/gmail-signature-tutorial.mp4',
  );
  assert.equal(config.setupVideoPath, 'assets/gmail-signature-tutorial.mp4');
  assert.equal(config.setupVideoPosterPath, 'assets/gmail-signature-tutorial-poster.jpg');
  assert.equal(config.colors.buttonColor, '#F04B17');
  assert.equal(config.colors.buttonOrange, undefined);
});

test('signature has the agreed header, title pipe, contact line, address and pill', () => {
  const html = buildSignatureHtml(adam, config);

  assert.match(html, /^<table cellpadding="0" cellspacing="0" border="0" role="presentation"/);
  assert.ok(html.includes('>Adam Zailani<') || html.includes('\n                        Adam Zailani\n'));
  assert.ok(html.includes('<span style="color: #555555;">Business Development Manager</span>'));
  assert.ok(html.includes('<span style="color: #A6ADB7;">&nbsp;|&nbsp;</span>Wirabot Sdn. Bhd.'));
  assert.ok(html.includes('href="mailto:adamzailani@wirabot.com"'));
  assert.ok(html.includes('href="tel:+60183109742"'));
  assert.ok(html.includes('+60 18-310 9742'));
  assert.ok(html.includes('border-bottom: 2px solid #F04E23'));
  assert.ok(html.includes('src="https://wirabotsdnbhd.github.io/email-sig-kit/assets/wirabot-logo.png"'));
  // At rest the pill is an outline: white fill, a 1px orange border and navy
  // text, all on the wrapping table cell. This is the state Gmail preserves.
  // The pill's own table uses the separate border model, because rounded
  // borders on a collapsed table cell render square.
  assert.ok(
    html.includes(
      [
        '<table cellpadding="0" cellspacing="0" border="0" role="presentation" style="border-collapse: separate;">',
        '          <tbody>',
        '            <tr>',
        '              <td class="wb-site-pill" bgcolor="#FFFFFF" style="background-color: #FFFFFF; border: 1px solid #F04B17; border-radius: 999px; padding: 5px 13px;">',
      ].join('\n'),
    ),
  );
  assert.ok(
    html.includes(
      '<a class="wb-site-link" href="https://wirabot.com" style="color: #0A1628; font-size: 11px; font-weight: bold; text-decoration: none; white-space: nowrap;">wirabot.com&nbsp;&nbsp;&#8599;</a>',
    ),
  );
  assert.ok(html.includes('border-radius: 999px'));
  assert.ok(!html.includes('buttonOrange'));
  assert.ok(!html.includes('raw.githubusercontent.com'));
  assert.ok(!html.includes('<style'));
});

test('website pill palette is outlined at rest and readable in every state', () => {
  const palette = getSiteButtonPalette(config);

  assert.deepEqual(palette, {
    base: '#F04B17',
    rest: '#FFFFFF',
    hover: '#F04B17',
    active: '#C53D13',
    text: '#0A1628',
    hoverText: '#0A1628',
    activeText: '#FFFFFF',
  });

  const backgroundKeys = { rest: 'text', hover: 'hoverText', active: 'activeText' };
  for (const [backgroundKey, textKey] of Object.entries(backgroundKeys)) {
    assert.ok(
      contrastRatio(palette[backgroundKey], palette[textKey]) >= 4.5,
      `${backgroundKey} ${palette[backgroundKey]} should have at least 4.5:1 contrast with ${palette[textKey]} text`,
    );
  }
  // The outline itself is a non-text boundary and needs at least 3:1 on the white fill.
  assert.ok(contrastRatio(palette.base, palette.rest) >= 3);

  // A darker shared button colour moves the derived pressed shade and text colours with it.
  const retuned = getSiteButtonPalette({
    ...config,
    colors: { ...config.colors, buttonColor: '#aa5533' },
  });
  assert.deepEqual(retuned, {
    base: '#AA5533',
    rest: '#FFFFFF',
    hover: '#AA5533',
    active: '#8B462A',
    text: '#0A1628',
    hoverText: '#FFFFFF',
    activeText: '#FFFFFF',
  });
});

test('address is rendered as four explicit lines with postcode 46350', () => {
  const html = buildSignatureHtml(adam, config);

  assert.ok(
    html.includes(
      [
        'Unit 705, Block A,<br>',
        'Pusat Dagangan Phileo Damansara II,<br>',
        '15, Jalan 16/11, off Jalan Damansara,<br>',
        '46350 Petaling Jaya, Selangor',
      ].join('\n        '),
    ),
  );
  assert.ok(html.includes('46350'));
  assert.ok(!html.includes('46359'));
});

test('signature stays well below Gmail’s 10,000 character limit', () => {
  const html = buildSignatureHtml(
    {
      ...adam,
      name: 'A'.repeat(FIELD_LIMITS.name),
      jobTitle: 'B'.repeat(FIELD_LIMITS.jobTitle),
      email: `${'a'.repeat(60)}@wirabot.com`,
      phone: '+60 12-345 6789',
    },
    config,
  );

  assert.ok(html.length < GMAIL_SIGNATURE_LIMIT);
  assert.ok(html.length < 5000, `expected a compact signature, got ${html.length} characters`);
});

test('phone is optional and leaves no stray separator when blank', () => {
  const html = buildSignatureHtml({ ...adam, phone: '   ' }, config);

  assert.ok(html.includes('mailto:adamzailani@wirabot.com'));
  assert.ok(!html.includes('tel:'));
  assert.ok(!html.includes('&middot;'));
  assert.ok(!html.includes('+60 18-310 9742'));
});

test('phone numbers are normalised for tel links but shown as typed', () => {
  assert.equal(normalizePhoneForTel('+60 (18) 310-9742'), '+60183109742');
  assert.equal(normalizePhoneForTel('018 310 9742'), '0183109742');
  assert.equal(normalizePhoneForTel(''), '');
  assert.equal(normalizePhoneForTel('--'), '');

  const html = buildSignatureHtml({ ...adam, phone: '+60 (18) 310-9742' }, config);
  assert.ok(html.includes('href="tel:+60183109742"'));
  assert.ok(html.includes('>+60 (18) 310-9742</a>'));
});

test('user values are HTML-escaped in text and attributes', () => {
  const html = buildSignatureHtml(
    {
      name: `<script>alert("x")</script>`,
      jobTitle: `R&D <Lead> & "Ops" '26`,
      email: `o'brien&co@example.com`,
      phone: `+60 <18> 310 9742`,
    },
    config,
  );

  assert.ok(!html.includes('<script>'));
  assert.ok(!html.includes('<Lead>'));
  assert.ok(html.includes('&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;'));
  assert.ok(html.includes('R&amp;D &lt;Lead&gt; &amp; &quot;Ops&quot; &#39;26'));
  assert.ok(html.includes('href="mailto:o&#39;brien&amp;co@example.com"'));
  assert.ok(html.includes('+60 &lt;18&gt; 310 9742'));
});

test('cleanDetails trims and collapses whitespace', () => {
  assert.deepEqual(
    cleanDetails({
      name: '  Adam   Zailani ',
      jobTitle: '  Head of\n Operations  ',
      email: '  adam@wirabot.com ',
      phone: ' +60   18 310 9742 ',
    }),
    {
      name: 'Adam Zailani',
      jobTitle: 'Head of Operations',
      email: 'adam@wirabot.com',
      phone: '+60 18 310 9742',
    },
  );
});

test('required fields are validated with helpful messages', () => {
  const errors = validateDetails({});

  assert.deepEqual(Object.keys(errors).sort(), ['email', 'jobTitle', 'name']);
  assert.equal(errors.name, 'Enter your full name.');
  assert.equal(errors.jobTitle, 'Enter your job title.');
  assert.equal(errors.email, 'Enter your work email.');
  assert.deepEqual(validateDetails({ ...adam, phone: '' }), {});
});

test('field limits and formats reject bad values', () => {
  assert.match(
    validateDetails({ ...adam, name: 'a'.repeat(FIELD_LIMITS.name + 1) }).name,
    /60 characters/,
  );
  assert.match(
    validateDetails({ ...adam, jobTitle: 'a'.repeat(FIELD_LIMITS.jobTitle + 1) }).jobTitle,
    /48 characters/,
  );
  assert.match(validateDetails({ ...adam, jobTitle: 'Sales | Marketing' }).jobTitle, /pipe/);
  assert.match(validateDetails({ ...adam, email: 'not-an-email' }).email, /valid email/);
  assert.match(validateDetails({ ...adam, email: 'a@b' }).email, /valid email/);
  assert.match(validateDetails({ ...adam, phone: '12345' }).phone, /7 to 15 digits/);
  assert.match(validateDetails({ ...adam, phone: '+1234567890123456' }).phone, /7 to 15 digits/);
  assert.match(validateDetails({ ...adam, phone: '+60 abc 1234' }).phone, /Use numbers/);
  assert.match(validateDetails({ ...adam, phone: '+60 12 3456 7890 12345678' }).phone, /24 characters/);

  assert.deepEqual(validateDetails({ ...adam, jobTitle: 'a'.repeat(FIELD_LIMITS.jobTitle) }), {});
  assert.deepEqual(validateDetails({ ...adam, phone: '+60 12-345 6789' }), {});
  assert.deepEqual(validateDetails({ ...adam, phone: '+123456789012345' }), {});
});

test('config validation catches broken shared settings', () => {
  const broken = {
    ...config,
    companyName: '',
    website: { label: 'wirabot.com', url: 'http://wirabot.com' },
    addressLines: ['one', 'two', 'three'],
    logoUrl: '/assets/logo.png',
    setupVideoUrl: 'javascript:alert(1)',
    colors: { ...config.colors, navy: 'navy', buttonColor: 'not-a-colour' },
  };

  const errors = validateConfig(broken);
  const joined = errors.join('\n');
  assert.match(joined, /companyName/);
  assert.match(joined, /website\.url/);
  assert.match(joined, /four non-empty lines/);
  assert.match(joined, /logoUrl/);
  assert.match(joined, /setupVideoUrl/);
  assert.match(joined, /colors\.navy/);
  assert.match(joined, /colors\.buttonColor/);
  assert.deepEqual(validateConfig(null), ['Configuration must be a JSON object.']);
  assert.throws(() => buildSignatureHtml(adam, broken), /Invalid team configuration/);
});

test('plain text and downloadable document mirror the signature', () => {
  const plain = buildPlainText(adam, config);
  assert.equal(
    plain,
    [
      'Adam Zailani',
      'Business Development Manager | Wirabot Sdn. Bhd.',
      'adamzailani@wirabot.com · +60 18-310 9742',
      'Unit 705, Block A,',
      'Pusat Dagangan Phileo Damansara II,',
      '15, Jalan 16/11, off Jalan Damansara,',
      '46350 Petaling Jaya, Selangor',
      'wirabot.com',
    ].join('\n'),
  );
  assert.equal(
    buildPlainText({ ...adam, phone: '' }, config).split('\n')[2],
    'adamzailani@wirabot.com',
  );

  const documentHtml = buildDocumentHtml(adam, config);
  assert.ok(documentHtml.startsWith('<!DOCTYPE html>'));
  assert.ok(documentHtml.includes('<meta charset="utf-8">'));
  assert.ok(documentHtml.includes('<title>Adam Zailani | Wirabot email signature</title>'));
  assert.ok(documentHtml.includes('<table cellpadding="0" cellspacing="0"'));
  assert.ok(documentHtml.endsWith('</body>\n</html>\n'));

  // A downloaded file opened in a browser gets outline-to-solid hover and pressed feedback.
  assert.ok(documentHtml.includes('.wb-site-pill:hover {\n    background-color: #F04B17 !important;\n    border-color: #F04B17 !important;\n  }'));
  assert.ok(documentHtml.includes('.wb-site-pill:hover .wb-site-link {\n    color: #0A1628 !important;\n  }'));
  assert.ok(documentHtml.includes('.wb-site-pill:active,\n  .wb-site-pill:has(.wb-site-link:active) {\n    background-color: #C53D13 !important;\n    border-color: #C53D13 !important;\n    transform: translateY(1px);\n  }'));
  assert.ok(documentHtml.includes('.wb-site-pill:active .wb-site-link,\n  .wb-site-pill:has(.wb-site-link:active) .wb-site-link {\n    color: #FFFFFF !important;\n  }'));
  assert.ok(documentHtml.includes('transition: background-color 140ms ease, border-color 140ms ease, transform 90ms ease;'));
  assert.ok(documentHtml.includes('transition: color 140ms ease;'));
  assert.ok(documentHtml.includes('@media (prefers-reduced-motion: reduce)'));
  assert.ok(documentHtml.includes('border: 1px solid #F04B17; border-radius: 999px; padding: 5px 13px;'));
});

test('download filename is readable and safe', () => {
  assert.equal(
    buildDownloadFilename(adam),
    'wirabot-email-signature-adam-zailani.html',
  );
  assert.equal(
    buildDownloadFilename({ ...adam, name: '  Nurul <Aisyah> / 2  ' }),
    'wirabot-email-signature-nurul-aisyah-2.html',
  );
  assert.equal(buildDownloadFilename({}), 'wirabot-email-signature-signature.html');
});
