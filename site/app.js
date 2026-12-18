import {
  buildDocumentHtml,
  buildDownloadFilename,
  buildPlainText,
  buildSignatureHtml,
  cleanDetails,
  getSiteButtonPalette,
  validateConfig,
  validateDetails,
} from './signature.js';

const STORAGE_KEY = 'wirabot-signature-kit:v1';
const VALIDATION_ORDER = ['name', 'jobTitle', 'email', 'phone'];
const FIELD_INPUT_IDS = {
  name: 'name',
  jobTitle: 'job-title',
  email: 'email',
  phone: 'phone',
};
const ERROR_IDS = {
  name: 'name-error',
  jobTitle: 'job-title-error',
  email: 'email-error',
  phone: 'phone-error',
};
const DEFAULT_STATUS = 'Only the signature is copied. Paste it into Gmail with Ctrl+V (\u2318V on Mac).';
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]', '']);
const DIRECT_VIDEO_PATTERN = /\.(?:mp4|webm|ogg|ogv|mov|m4v)(?:[?#].*)?$/i;
const MIN_PREVIEW_ZOOM = 0.78;
const MESSAGE_TIMEOUT_MS = 3000;

const els = {
  form: document.getElementById('details-form'),
  inputs: {
    name: document.getElementById('name'),
    'job-title': document.getElementById('job-title'),
    email: document.getElementById('email'),
    phone: document.getElementById('phone'),
  },
  clearButton: document.getElementById('clear-button'),
  state: document.getElementById('preview-state'),
  preview: document.getElementById('signature-preview'),
  previewScroll: document.getElementById('preview-scroll'),
  sheet: document.querySelector('.sheet'),
  scrollHint: document.getElementById('scroll-hint'),
  copyButton: document.getElementById('copy-button'),
  copyLabel: document.getElementById('copy-button-label'),
  downloadButton: document.getElementById('download-button'),
  status: document.getElementById('copy-status'),
  setupVideo: document.getElementById('setup-video'),
  videoFrame: document.getElementById('setup-video-frame'),
  videoPlayer: document.getElementById('setup-video-player'),
  videoPlayButton: document.getElementById('setup-video-play'),
  videoCaption: document.getElementById('setup-video-caption'),
  videoExternal: document.getElementById('setup-video-external'),
  videoLink: document.getElementById('video-link'),
};

let config = null;
let touched = new Set();
let copyInFlight = false;
let messageTimer = 0;
let resizeFrame = 0;

/* ------------------------------------------------------------------ details */

function inputFor(key) {
  return els.inputs[FIELD_INPUT_IDS[key]];
}

function readRawDetails() {
  return {
    name: els.inputs.name.value,
    jobTitle: els.inputs['job-title'].value,
    email: els.inputs.email.value,
    phone: els.inputs.phone.value,
  };
}

function hasAnyInput() {
  return Object.values(readRawDetails()).some((value) => value.trim() !== '');
}

function readDraft() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function restoreDraft() {
  const draft = readDraft();
  for (const [key, id] of Object.entries(FIELD_INPUT_IDS)) {
    if (typeof draft[key] === 'string') {
      els.inputs[id].value = draft[key];
    }
  }
  updateClearButton();
}

function saveDraft() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(readRawDetails()));
  } catch {
    // The builder still works if storage is blocked; details just are not kept.
  }
}

function clearDraft() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore blocked storage.
  }
}

function updateClearButton() {
  els.clearButton.disabled = !hasAnyInput();
}

/* ------------------------------------------------------------------ preview */

function previewDetails(raw) {
  const details = cleanDetails(raw);
  return {
    name: details.name || 'Your Name',
    jobTitle: details.jobTitle || 'Job Title',
    email: details.email || 'name@wirabot.com',
    phone: details.phone,
  };
}

function updatePreviewState() {
  const valid = Object.keys(validateDetails(readRawDetails())).length === 0;
  els.state.textContent = valid ? 'Ready to copy' : 'Example details';
  els.state.dataset.state = valid ? 'ready' : 'example';
  return valid;
}

/**
 * Keep the whole signature visible inside the preview at any width.
 * Modern browsers scale the sheet with CSS zoom; if zoom is unavailable the
 * preview stays horizontally scrollable and the hint explains how to see it.
 */
function fitPreview() {
  const scroll = els.previewScroll;
  els.sheet.style.zoom = '';

  const naturalWidth = scroll.scrollWidth;
  const availableWidth = scroll.clientWidth;
  const scale = availableWidth / naturalWidth;
  if (
    naturalWidth > availableWidth + 1 &&
    scale >= MIN_PREVIEW_ZOOM &&
    typeof CSS !== 'undefined' &&
    CSS.supports('zoom', '0.5')
  ) {
    // Below the threshold the signature would become too small to read, so
    // very narrow screens scroll the preview instead.
    els.sheet.style.zoom = String(scale);
  }

  const stillOverflows = scroll.scrollWidth > scroll.clientWidth + 1;
  els.scrollHint.hidden = !stillOverflows;
  if (stillOverflows) {
    scroll.tabIndex = 0;
  } else {
    scroll.removeAttribute('tabindex');
  }
}

function applyPreviewButtonPalette() {
  const palette = getSiteButtonPalette(config);
  els.preview.style.setProperty('--site-button-hover', palette.hover);
  els.preview.style.setProperty('--site-button-active', palette.active);
  els.preview.style.setProperty('--site-button-hover-text', palette.hoverText);
  els.preview.style.setProperty('--site-button-active-text', palette.activeText);
}

function renderPreview() {
  if (!config) return;
  els.preview.innerHTML = buildSignatureHtml(previewDetails(readRawDetails()), config);

  // While previewing on a local server, the production logo URL may not be
  // live yet. Only the on-page image swaps in the bundled copy; copied and
  // downloaded signatures always keep the absolute production logo URL.
  if (LOCAL_HOSTS.has(window.location.hostname)) {
    const previewImage = els.preview.querySelector('img');
    if (previewImage) {
      previewImage.src = new URL(config.logoPath, document.baseURI).href;
    }
  }

  // Website links open in a new tab from the preview so nobody loses what they
  // typed. Copied and downloaded signatures keep the plain link without target.
  for (const link of els.preview.querySelectorAll('a[href^="http"]')) {
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
  }

  updatePreviewState();
  fitPreview();
}

/* --------------------------------------------------------------- validation */

function setFieldError(key, message, show) {
  const input = inputFor(key);
  const errorEl = document.getElementById(ERROR_IDS[key]);
  const text = show && message ? message : '';
  errorEl.textContent = text;
  errorEl.hidden = !text;
  if (text) {
    input.setAttribute('aria-invalid', 'true');
  } else {
    input.removeAttribute('aria-invalid');
  }
}

function refreshFieldError(key) {
  const error = validateDetails(readRawDetails())[key];
  setFieldError(key, error, touched.has(key));
}

function clearAllFieldErrors() {
  for (const key of VALIDATION_ORDER) {
    setFieldError(key, '', false);
  }
}

function validateAll() {
  const errors = validateDetails(readRawDetails());
  for (const key of VALIDATION_ORDER) {
    touched.add(key);
    setFieldError(key, errors[key], true);
  }
  const firstInvalidKey = VALIDATION_ORDER.find((key) => errors[key]);
  return { errors, firstInvalidKey };
}

function handleInvalid(action) {
  const { firstInvalidKey } = validateAll();
  if (!firstInvalidKey) return false;
  inputFor(firstInvalidKey).focus();
  setStatus(`Check the highlighted fields before ${action}.`, 'error');
  return true;
}

/* ------------------------------------------------------------------- status */

function setStatus(message, tone = 'neutral') {
  els.status.textContent = message;
  els.status.dataset.tone = tone;
}

function setCopiedAppearance(copied) {
  els.copyButton.dataset.copied = copied ? 'true' : 'false';
  els.copyLabel.textContent = copied ? 'Copied to clipboard' : 'Copy signature';
}

function resetFeedback() {
  window.clearTimeout(messageTimer);
  messageTimer = 0;
  setCopiedAppearance(false);
  if (els.status.textContent !== DEFAULT_STATUS || els.status.dataset.tone !== 'neutral') {
    setStatus(DEFAULT_STATUS, 'neutral');
  }
}

function showTimedMessage(message, tone) {
  window.clearTimeout(messageTimer);
  setStatus(message, tone);
  messageTimer = window.setTimeout(() => {
    messageTimer = 0;
    setCopiedAppearance(false);
    setStatus(DEFAULT_STATUS, 'neutral');
  }, MESSAGE_TIMEOUT_MS);
}

/* ------------------------------------------------------------------ copying */

function selectPreview() {
  const range = document.createRange();
  range.selectNodeContents(els.preview);
  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
}

function copyPreviewSelection() {
  try {
    selectPreview();
    return document.execCommand('copy');
  } catch {
    return false;
  }
}

async function writeSignatureToClipboard(html, plain) {
  if (
    navigator.clipboard &&
    typeof navigator.clipboard.write === 'function' &&
    typeof ClipboardItem !== 'undefined'
  ) {
    try {
      const item = new ClipboardItem({
        'text/html': new Blob([html], { type: 'text/html' }),
        'text/plain': new Blob([plain], { type: 'text/plain' }),
      });
      await navigator.clipboard.write([item]);
      return 'clipboard';
    } catch {
      // Fall through to selecting the visible preview and copying it.
    }
  }

  return copyPreviewSelection() ? 'selection' : 'failed';
}

async function handleCopy() {
  if (!config || copyInFlight) return;
  if (handleInvalid('copying')) return;

  copyInFlight = true;
  window.clearTimeout(messageTimer);
  messageTimer = 0;

  const raw = readRawDetails();
  let result = 'failed';
  try {
    result = await writeSignatureToClipboard(
      buildSignatureHtml(raw, config),
      buildPlainText(raw, config),
    );
  } finally {
    copyInFlight = false;
  }

  if (result === 'failed') {
    selectPreview();
    setCopiedAppearance(false);
    setStatus(
      'Automatic copy did not work. The signature is selected: press Ctrl+C (\u2318C on Mac) to copy it.',
      'error',
    );
    return;
  }

  setCopiedAppearance(true);
  showTimedMessage('Copied. Paste it into Gmail with Ctrl+V (\u2318V on Mac).', 'success');
}

function handleDownload() {
  if (!config) return;
  if (handleInvalid('downloading')) return;

  resetFeedback();
  const raw = readRawDetails();
  const blob = new Blob([buildDocumentHtml(raw, config)], {
    type: 'text/html;charset=utf-8',
  });
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = buildDownloadFilename(raw);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);

  setStatus('HTML file downloaded. Open it in a browser if you need a manual copy.', 'success');
}

/* -------------------------------------------------------------------- events */

function handleClear() {
  resetFeedback();
  for (const input of Object.values(els.inputs)) {
    input.value = '';
  }
  touched = new Set();
  clearAllFieldErrors();
  clearDraft();
  updateClearButton();
  renderPreview();
  els.inputs.name.focus();
}

function bindEvents() {
  for (const [key, id] of Object.entries(FIELD_INPUT_IDS)) {
    const input = els.inputs[id];

    input.addEventListener('input', () => {
      saveDraft();
      updateClearButton();
      resetFeedback();
      if (!config) return;
      renderPreview();
      if (touched.has(key)) refreshFieldError(key);
    });

    input.addEventListener('blur', () => {
      touched.add(key);
      if (config) refreshFieldError(key);
    });
  }

  els.form.addEventListener('submit', (event) => {
    event.preventDefault();
    handleCopy();
  });

  // In the preview, the whole pill opens the website (the email itself only
  // makes the text clickable, so the extra padding area is a preview nicety).
  els.preview.addEventListener('click', (event) => {
    if (event.target.closest('a')) return;
    const pill = event.target.closest('.wb-site-pill');
    const link = pill?.querySelector('a[href^="http"]');
    if (link) link.click();
  });

  els.copyButton.addEventListener('click', handleCopy);
  els.downloadButton.addEventListener('click', handleDownload);
  els.clearButton.addEventListener('click', handleClear);
  els.videoPlayButton.addEventListener('click', startInlineVideo);
  els.videoPlayer.addEventListener('play', revealVideoControls);
  els.videoPlayer.addEventListener('loadedmetadata', updateVideoDuration);

  window.addEventListener('resize', () => {
    window.cancelAnimationFrame(resizeFrame);
    resizeFrame = window.requestAnimationFrame(fitPreview);
  });
}

/* ---------------------------------------------------------------------- init */

function showConfigError(error) {
  document.documentElement.dataset.appState = 'error';
  els.state.textContent = 'Unavailable';
  els.state.dataset.state = 'error';
  els.copyButton.disabled = true;
  els.downloadButton.disabled = true;

  const banner = document.createElement('p');
  banner.className = 'config-error';
  banner.setAttribute('role', 'alert');
  banner.textContent =
    'The shared company details could not be loaded. Refresh the page. If this keeps happening, ask the person who maintains this kit to check site/config.json.';
  document.querySelector('main').prepend(banner);
  console.error('Wirabot signature kit could not load its configuration.', error);
}

function formatDuration(seconds) {
  const total = Math.round(seconds);
  const mins = Math.floor(total / 60);
  const secs = String(total % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

function updateVideoDuration() {
  const { duration } = els.videoPlayer;
  if (!Number.isFinite(duration) || duration <= 0) return;
  els.videoCaption.textContent = `Gmail setup walkthrough \u00b7 ${formatDuration(duration)}`;
}

function revealVideoControls() {
  els.videoPlayer.controls = true;
  els.videoPlayButton.hidden = true;
  els.videoFrame.dataset.started = 'true';
}

function startInlineVideo() {
  revealVideoControls();
  const playPromise = els.videoPlayer.play();
  if (playPromise && typeof playPromise.catch === 'function') {
    playPromise.catch(() => {});
  }
  els.videoPlayer.focus();
}

function isLocalBundledVideo(url, videoPath) {
  const normalizedPath = (videoPath || '').trim().replace(/^\.?\//, '');
  if (!normalizedPath) return false;
  try {
    return new URL(url).pathname.endsWith(`/${normalizedPath}`);
  } catch {
    return false;
  }
}

function applySetupVideo() {
  const url = (config.setupVideoUrl || '').trim();
  if (!url) {
    els.setupVideo.hidden = true;
    els.videoLink.hidden = true;
    return;
  }

  if (DIRECT_VIDEO_PATTERN.test(url)) {
    const useLocalBundle = isLocalBundledVideo(url, config.setupVideoPath);
    const playbackUrl =
      LOCAL_HOSTS.has(window.location.hostname) && useLocalBundle
        ? new URL(config.setupVideoPath, document.baseURI).href
        : url;

    els.videoPlayer.src = playbackUrl;
    if (useLocalBundle && config.setupVideoPosterPath) {
      els.videoPlayer.poster = new URL(config.setupVideoPosterPath, document.baseURI).href;
    } else {
      els.videoPlayer.removeAttribute('poster');
    }
    els.videoPlayer.controls = false;
    els.videoPlayButton.hidden = false;
    delete els.videoFrame.dataset.started;
    els.videoCaption.textContent = 'Gmail setup walkthrough';
    els.videoExternal.href = url;
    els.setupVideo.hidden = false;
    els.videoLink.hidden = true;
    return;
  }

  els.setupVideo.hidden = true;
  els.videoLink.href = url;
  els.videoLink.hidden = false;
}

async function init() {
  bindEvents();
  restoreDraft();

  try {
    const response = await fetch(new URL('./config.json', import.meta.url), {
      cache: 'no-cache',
    });
    if (!response.ok) throw new Error(`config.json returned HTTP ${response.status}`);

    const loaded = await response.json();
    const configErrors = validateConfig(loaded);
    if (configErrors.length > 0) {
      throw new Error(configErrors.join(' '));
    }
    config = loaded;
  } catch (error) {
    showConfigError(error);
    return;
  }

  applySetupVideo();
  applyPreviewButtonPalette();
  els.copyButton.disabled = false;
  els.downloadButton.disabled = false;
  renderPreview();
  document.documentElement.dataset.appState = 'ready';
  document.fonts?.ready.then(fitPreview);
}

init();
