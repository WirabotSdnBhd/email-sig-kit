/**
 * Canonical Wirabot email signature template.
 *
 * Everything in the signature is table-based with inline styles so it survives
 * pasting into Gmail's signature editor. Keep this module free of DOM access;
 * the browser app and the Node tests both import it.
 */

export const FIELD_LIMITS = Object.freeze({
  name: 60,
  jobTitle: 48,
  email: 254,
  phone: 24,
});

export const GMAIL_SIGNATURE_LIMIT = 10000;

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_PATTERN = /^\+?[0-9\s().-]+$/;
const COLOR_KEYS = ['navy', 'orange', 'buttonColor', 'contact', 'muted', 'faint', 'separator'];

/** Escape a value for use in HTML text or a double-quoted attribute. */
export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isHttpsUrl(value) {
  if (typeof value !== 'string') return false;
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

/** Collapse user text into the shape that is rendered and copied. */
export function cleanDetails(raw = {}) {
  const singleLine = (value) =>
    String(value ?? '').replace(/\s+/g, ' ').trim();

  return {
    name: singleLine(raw.name),
    jobTitle: singleLine(raw.jobTitle),
    email: String(raw.email ?? '').trim(),
    phone: singleLine(raw.phone),
  };
}

/** Turn a display phone number into the digits used in a tel: link. */
export function normalizePhoneForTel(phone) {
  const value = String(phone ?? '').trim();
  if (!value) return '';
  const digits = value.replace(/\D/g, '');
  if (!digits) return '';
  return value.startsWith('+') ? `+${digits}` : digits;
}

/** Count dialable digits, ignoring spaces and punctuation. */
export function phoneDigitCount(phone) {
  return String(phone ?? '').replace(/\D/g, '').length;
}

/**
 * Check the shared team configuration before the page uses it.
 * Returns a list of human-readable problems; an empty list means valid.
 */
export function validateConfig(config) {
  if (!config || typeof config !== 'object' || Array.isArray(config)) {
    return ['Configuration must be a JSON object.'];
  }

  const errors = [];

  if (!isNonEmptyString(config.companyName)) {
    errors.push('companyName must be a non-empty string.');
  }

  if (!config.website || typeof config.website !== 'object') {
    errors.push('website must contain a label and URL.');
  } else {
    if (!isNonEmptyString(config.website.label)) {
      errors.push('website.label must be a non-empty string.');
    }
    if (!isHttpsUrl(config.website.url)) {
      errors.push('website.url must be an https:// URL.');
    }
  }

  if (
    !Array.isArray(config.addressLines) ||
    config.addressLines.length !== 4 ||
    !config.addressLines.every(isNonEmptyString)
  ) {
    errors.push('addressLines must contain exactly four non-empty lines.');
  }

  if (!isHttpsUrl(config.logoUrl)) {
    errors.push('logoUrl must be an https:// URL.');
  }

  if (!isNonEmptyString(config.logoPath)) {
    errors.push('logoPath must be a non-empty relative path.');
  }

  if (
    config.setupVideoUrl !== '' &&
    config.setupVideoUrl !== undefined &&
    !isHttpsUrl(config.setupVideoUrl)
  ) {
    errors.push('setupVideoUrl must be empty or an https:// URL.');
  }

  if (
    config.setupVideoPath !== '' &&
    config.setupVideoPath !== undefined &&
    !isNonEmptyString(config.setupVideoPath)
  ) {
    errors.push('setupVideoPath must be empty or a relative path.');
  }

  if (
    config.setupVideoPosterPath !== '' &&
    config.setupVideoPosterPath !== undefined &&
    !isNonEmptyString(config.setupVideoPosterPath)
  ) {
    errors.push('setupVideoPosterPath must be empty or a relative path.');
  }

  if (!config.colors || typeof config.colors !== 'object') {
    errors.push('colors must be an object of hex colours.');
  } else {
    for (const key of COLOR_KEYS) {
      const value = config.colors[key];
      if (typeof value !== 'string' || !HEX_COLOR.test(value)) {
        errors.push(`colors.${key} must be a six-digit hex colour.`);
      }
    }
  }

  return errors;
}

/**
 * Validate one person's details. Returns an object keyed by field name.
 * An empty object means the details can be copied.
 */
export function validateDetails(raw = {}) {
  const details = cleanDetails(raw);
  const errors = {};

  if (!details.name) {
    errors.name = 'Enter your full name.';
  } else if (details.name.length > FIELD_LIMITS.name) {
    errors.name = `Keep your name to ${FIELD_LIMITS.name} characters or fewer.`;
  }

  if (!details.jobTitle) {
    errors.jobTitle = 'Enter your job title.';
  } else if (details.jobTitle.length > FIELD_LIMITS.jobTitle) {
    errors.jobTitle = `Keep your job title to ${FIELD_LIMITS.jobTitle} characters or fewer.`;
  } else if (details.jobTitle.includes('|')) {
    errors.jobTitle = 'Leave out the pipe (|); it is added between your title and the company name.';
  }

  if (!details.email) {
    errors.email = 'Enter your work email.';
  } else if (details.email.length > FIELD_LIMITS.email) {
    errors.email = 'This email address is too long.';
  } else if (!EMAIL_PATTERN.test(details.email)) {
    errors.email = 'Enter a valid email address, like name@wirabot.com.';
  }

  if (details.phone) {
    const digits = phoneDigitCount(details.phone);
    if (details.phone.length > FIELD_LIMITS.phone) {
      errors.phone = `Keep your phone number to ${FIELD_LIMITS.phone} characters or fewer.`;
    } else if (!PHONE_PATTERN.test(details.phone)) {
      errors.phone = 'Use numbers, spaces, and + - ( ) only.';
    } else if (digits < 7 || digits > 15) {
      errors.phone = 'Enter a full phone number with 7 to 15 digits, or leave it blank.';
    }
  }

  return errors;
}

export function isDetailsValid(raw) {
  return Object.keys(validateDetails(raw)).length === 0;
}

function shadeHexColor(hex, factor) {
  const value = Number.parseInt(hex.slice(1), 16);
  const channels = [(value >> 16) & 255, (value >> 8) & 255, value & 255];
  return `#${channels
    .map((channel) => Math.round(channel * factor))
    .map((channel) => channel.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()}`;
}

function relativeLuminance(hex) {
  const channels = [1, 3, 5].map((offset) => {
    const value = Number.parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrastRatio(first, second) {
  const [lighter, darker] = [relativeLuminance(first), relativeLuminance(second)].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
}

function pickButtonText(background, darkText) {
  const white = '#FFFFFF';
  return contrastRatio(background, white) >= contrastRatio(background, darkText) ? white : darkText.toUpperCase();
}

/**
 * Colours for the wirabot.com pill. At rest it is a white pill with an
 * outline in the shared button colour. Hovering fills it solid with that
 * colour; pressing fills it with the darker pressed shade (82%).
 * Each state picks whichever of white or brand navy reads more clearly on it.
 */
export function getSiteButtonPalette(config) {
  const base = config.colors.buttonColor.toUpperCase();
  const navy = config.colors.navy.toUpperCase();
  const rest = '#FFFFFF';
  const hover = base;
  const active = shadeHexColor(base, 0.82);

  return {
    base,
    rest,
    hover,
    active,
    text: pickButtonText(rest, navy),
    hoverText: pickButtonText(hover, navy),
    activeText: pickButtonText(active, navy),
  };
}

/**
 * Build the paste-ready signature fragment.
 * `details` and `config` are escaped before they reach the markup.
 */
export function buildSignatureHtml(rawDetails = {}, config) {
  const configErrors = validateConfig(config);
  if (configErrors.length > 0) {
    throw new Error(`Invalid team configuration: ${configErrors.join(' ')}`);
  }

  const details = cleanDetails(rawDetails);
  const colors = config.colors;
  const siteButton = getSiteButtonPalette(config);
  const tel = normalizePhoneForTel(details.phone);

  const phoneMarkup = tel
    ? `
                <span style="color: ${colors.orange}; font-weight: bold;">&nbsp;&nbsp;&middot;&nbsp;&nbsp;</span>
                <a href="tel:${escapeHtml(tel)}" style="color: ${colors.contact}; text-decoration: none;">${escapeHtml(details.phone)}</a>`
    : '';

  const addressMarkup = config.addressLines
    .map((line) => escapeHtml(line.trim()))
    .join('<br>\n        ');

  return `<table cellpadding="0" cellspacing="0" border="0" role="presentation" style="border-collapse: collapse; font-family: Arial, Helvetica, sans-serif;">
  <tbody>
    <tr>
      <td style="padding: 0 0 12px 0; border-bottom: 2px solid ${colors.orange};">
        <table cellpadding="0" cellspacing="0" border="0" role="presentation" style="border-collapse: collapse;">
          <tbody>
            <tr>
              <td valign="middle" style="vertical-align: middle; padding: 0 14px 0 0;">
                <img src="${escapeHtml(config.logoUrl)}" width="54" height="54" alt="Wirabot" style="display: block; border: 0; width: 54px; height: 54px;">
              </td>
              <td valign="middle" style="vertical-align: middle;">
                <table cellpadding="0" cellspacing="0" border="0" role="presentation" style="border-collapse: collapse;">
                  <tbody>
                    <tr>
                      <td style="font-size: 19px; font-weight: bold; color: ${colors.navy}; padding: 0; white-space: nowrap;">
                        ${escapeHtml(details.name)}
                      </td>
                    </tr>
                    <tr>
                      <td style="font-size: 12px; color: ${colors.muted}; padding: 3px 0 0 0; white-space: nowrap;"><span style="color: ${colors.contact};">${escapeHtml(details.jobTitle)}</span><span style="color: ${colors.separator};">&nbsp;|&nbsp;</span>${escapeHtml(config.companyName.trim())}</td>
                    </tr>
                  </tbody>
                </table>
              </td>
            </tr>
          </tbody>
        </table>
      </td>
    </tr>
    <tr>
      <td style="font-size: 13px; color: ${colors.contact}; padding: 11px 0 0 0; white-space: nowrap;">
        <a href="mailto:${escapeHtml(details.email)}" style="color: ${colors.contact}; text-decoration: none;">${escapeHtml(details.email)}</a>${phoneMarkup}
      </td>
    </tr>
    <tr>
      <td style="font-size: 11px; color: ${colors.faint}; line-height: 16px; width: 330px; padding: 0 0 14px 0;">
        ${addressMarkup}
      </td>
    </tr>
    <tr>
      <td>
        <table cellpadding="0" cellspacing="0" border="0" role="presentation" style="border-collapse: separate;">
          <tbody>
            <tr>
              <td class="wb-site-pill" bgcolor="${siteButton.rest}" style="background-color: ${siteButton.rest}; border: 1px solid ${siteButton.base}; border-radius: 999px; padding: 5px 13px;">
                <a class="wb-site-link" href="${escapeHtml(config.website.url)}" style="color: ${siteButton.text}; font-size: 11px; font-weight: bold; text-decoration: none; white-space: nowrap;">${escapeHtml(config.website.label.trim())}&nbsp;&nbsp;&#8599;</a>
              </td>
            </tr>
          </tbody>
        </table>
      </td>
    </tr>
  </tbody>
</table>`;
}

/** Plain-text fallback placed on the clipboard beside the rich HTML. */
export function buildPlainText(rawDetails = {}, config) {
  const details = cleanDetails(rawDetails);
  const contact = [details.email, details.phone].filter(Boolean).join(' · ');

  return [
    details.name,
    `${details.jobTitle} | ${config.companyName.trim()}`,
    contact,
    ...config.addressLines.map((line) => line.trim()),
    config.website.label.trim(),
  ]
    .filter(Boolean)
    .join('\n');
}

/** Complete HTML document for the "Download HTML" fallback. */
export function buildDocumentHtml(rawDetails = {}, config) {
  const details = cleanDetails(rawDetails);
  const title = `${details.name} | Wirabot email signature`;
  const signatureHtml = buildSignatureHtml(rawDetails, config);
  const siteButton = getSiteButtonPalette(config);

  // Gmail removes <style> blocks when pasted, but a downloaded file opened in a
  // browser can offer hover and pressed feedback on the website pill.
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>
  .wb-site-pill {
    cursor: pointer;
    transition: background-color 140ms ease, border-color 140ms ease, transform 90ms ease;
  }
  .wb-site-link {
    transition: color 140ms ease;
  }
  .wb-site-pill:hover {
    background-color: ${siteButton.hover} !important;
    border-color: ${siteButton.hover} !important;
  }
  .wb-site-pill:hover .wb-site-link {
    color: ${siteButton.hoverText} !important;
  }
  .wb-site-pill:active,
  .wb-site-pill:has(.wb-site-link:active) {
    background-color: ${siteButton.active} !important;
    border-color: ${siteButton.active} !important;
    transform: translateY(1px);
  }
  .wb-site-pill:active .wb-site-link,
  .wb-site-pill:has(.wb-site-link:active) .wb-site-link {
    color: ${siteButton.activeText} !important;
  }
  .wb-site-link:focus-visible {
    outline: 2px solid ${escapeHtml(config.colors.orange)};
    outline-offset: 3px;
    border-radius: 4px;
  }
  @media (prefers-reduced-motion: reduce) {
    .wb-site-pill,
    .wb-site-link {
      transition: none;
    }
  }
</style>
</head>
<body style="margin: 24px;">
${signatureHtml}
</body>
</html>
`;
}

/** Safe, readable filename for the downloaded signature. */
export function buildDownloadFilename(rawDetails = {}) {
  const slug = cleanDetails(rawDetails)
    .name.toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return `wirabot-email-signature-${slug || 'signature'}.html`;
}
