import {
  FONT_PRESETS,
  OFFICIAL_SPEC,
  PRESETS,
  clampPan,
  drawPlaceholderPortrait,
  getContrastWithWhite,
  parseHexColor,
  renderLinkedInBanner,
} from './bannerRenderer.js';
import {
  TOP_BANNER_SPEC,
  autoSamplePhotoBackground,
  renderCleanPhotoBuffer,
  renderLinkedInTopBanner,
  sampleColorFromBuffer,
} from './topBannerRenderer.js';

const state = {
  image: null,
  imageName: '',
  text: '#OPENTOWORK',
  uppercase: true,
  color: '#457032',
  darkText: false,
  zoom: 1,
  panX: 0,
  panY: 0,
  viewMode: 'circle', // 'circle' | 'square'
  exportSize: 800,
  exportFormat: 'image/png',
  exportShape: 'square', // 'square' | 'circle'

  // Font selection (built-in preset id or custom loaded font id)
  fontId: 'montserrat',
  customFonts: [], // Array of { id, label, fontFamily, fontWeight, fontScaleAdjust, letterSpacingRatio }

  // Top Cover Banner (1584 x 396)
  topBannerColor: '#D5E1EC',
  topBannerStyle: 'solid', // 'solid' | 'studio' | 'accent'
  topBannerFormat: 'image/png',
  eyedropperActive: false,
};

// Offscreen unframed photo buffer used for clean eyedropper & background sampling
let cleanPhotoBuffer = null;

// DOM references
const editorCanvas = document.getElementById('editorCanvas');
const profilePreviewCanvas = document.getElementById('profilePreviewCanvas');
const feedPreviewCanvas = document.getElementById('feedPreviewCanvas');
const topBannerPreviewCanvas = document.getElementById('topBannerPreviewCanvas');
const topBannerPreviewTag = document.getElementById('topBannerPreviewTag');
const canvasShell = document.getElementById('canvasShell');
const stageDropTarget = document.getElementById('stageDropTarget');
const stageHint = document.getElementById('stageHint');
const eyedropperBanner = document.getElementById('eyedropperBanner');
const cancelEyedropperBtn = document.getElementById('cancelEyedropperBtn');
const eyedropperLoupe = document.getElementById('eyedropperLoupe');
const loupeSwatch = document.getElementById('loupeSwatch');
const loupeHex = document.getElementById('loupeHex');

const viewModeButtons = document.querySelectorAll('[data-view-mode]');
const zoomSlider = document.getElementById('zoomSlider');
const zoomValue = document.getElementById('zoomValue');
const resetCropBtn = document.getElementById('resetCropBtn');

const photoInput = document.getElementById('photoInput');
const uploadZone = document.getElementById('uploadZone');
const uploadTitle = document.getElementById('uploadTitle');
const uploadMeta = document.getElementById('uploadMeta');
const photoActions = document.getElementById('photoActions');
const photoDims = document.getElementById('photoDims');
const clearPhotoBtn = document.getElementById('clearPhotoBtn');

const bannerTextInput = document.getElementById('bannerTextInput');
const charCount = document.getElementById('charCount');
const uppercaseToggle = document.getElementById('uppercaseToggle');
const fontFidelityBanner = document.getElementById('fontFidelityBanner');
const fidelityTitle = document.getElementById('fidelityTitle');
const fidelityDetail = document.getElementById('fidelityDetail');
const fontPresetSelect = document.getElementById('fontPresetSelect');
const customFontInput = document.getElementById('customFontInput');

const colorPicker = document.getElementById('colorPicker');
const colorSwatchVisual = document.getElementById('colorSwatchVisual');
const hexInput = document.getElementById('hexInput');
const hexError = document.getElementById('hexError');
const contrastWarning = document.getElementById('contrastWarning');
const darkTextToggle = document.getElementById('darkTextToggle');
const presetsGrid = document.getElementById('presetsGrid');

const exportSizeSelect = document.getElementById('exportSizeSelect');
const exportFormatSelect = document.getElementById('exportFormatSelect');
const exportShapeSelect = document.getElementById('exportShapeSelect');
const downloadBtn = document.getElementById('downloadBtn');
const copyBtn = document.getElementById('copyBtn');

const eyedropperBtn = document.getElementById('eyedropperBtn');
const eyedropperBtnLabel = document.getElementById('eyedropperBtnLabel');
const autoMatchBgBtn = document.getElementById('autoMatchBgBtn');
const topBannerColorPicker = document.getElementById('topBannerColorPicker');
const topBannerSwatchVisual = document.getElementById('topBannerSwatchVisual');
const topBannerHexInput = document.getElementById('topBannerHexInput');
const topBannerHexError = document.getElementById('topBannerHexError');
const topBannerStyleSelect = document.getElementById('topBannerStyleSelect');
const topBannerFormatSelect = document.getElementById('topBannerFormatSelect');
const downloadTopBannerBtn = document.getElementById('downloadTopBannerBtn');
const copyTopBannerBtn = document.getElementById('copyTopBannerBtn');

const toastEl = document.getElementById('toast');

let toastTimer = null;

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.classList.remove('is-visible');
  }, 2600);
}

function getEffectiveTextColor() {
  const contrast = getContrastWithWhite(state.color);
  if (contrast < 3.0 && state.darkText) {
    return '#1D2226';
  }
  return '#FFFFFF';
}

function getAllFontPresets() {
  return [...FONT_PRESETS, ...state.customFonts];
}

function getActiveFontOptions() {
  const found = getAllFontPresets().find((f) => f.id === state.fontId) || FONT_PRESETS[0];
  return {
    fontFamily: found.fontFamily,
    fontWeight: found.fontWeight,
    fontScaleAdjust: found.fontScaleAdjust,
    letterSpacingRatio: found.letterSpacingRatio,
  };
}

function buildFontSelect() {
  fontPresetSelect.innerHTML = '';
  for (const preset of getAllFontPresets()) {
    const opt = document.createElement('option');
    opt.value = preset.id;
    opt.textContent = preset.label;
    if (preset.id === state.fontId) {
      opt.selected = true;
    }
    fontPresetSelect.appendChild(opt);
  }
}

function updateContrastUI() {
  const contrast = getContrastWithWhite(state.color);
  const isLowContrast = contrast < 3.0;
  contrastWarning.classList.toggle('hidden', !isLowContrast);
  if (!isLowContrast) {
    state.darkText = false;
    darkTextToggle.checked = false;
  }
}

function updatePresetHighlights() {
  const chips = presetsGrid.querySelectorAll('.preset-chip');
  chips.forEach((chip) => {
    const isMatch = chip.dataset.color.toUpperCase() === state.color.toUpperCase();
    chip.classList.toggle('is-active', isMatch);
  });
}

function syncTopBannerColorInputs(hex) {
  const parsed = parseHexColor(hex);
  if (!parsed) return;
  state.topBannerColor = parsed.normalized;
  topBannerColorPicker.value = parsed.normalized;
  topBannerSwatchVisual.style.background = parsed.normalized;
  topBannerHexInput.value = parsed.normalized;
  topBannerHexInput.classList.remove('is-invalid');
  topBannerHexError.classList.add('hidden');
}

function rebuildCleanPhotoBuffer() {
  cleanPhotoBuffer = renderCleanPhotoBuffer(
    400,
    state.image,
    state.zoom,
    state.panX,
    state.panY,
    drawPlaceholderPortrait
  );
}

function setEyedropperMode(active) {
  state.eyedropperActive = active;
  eyedropperBanner.classList.toggle('hidden', !active);
  stageDropTarget.classList.toggle('is-eyedropper', active);
  editorCanvas.classList.toggle('is-eyedropper', active);
  eyedropperBtn.classList.toggle('is-active', active);
  eyedropperBtnLabel.textContent = active ? 'Sampling Photo…' : 'Pick from Photo';
  stageHint.textContent = active
    ? 'Click any background spot on your photo to pick its color · Esc to cancel'
    : 'Drag photo to reposition · Scroll to zoom';

  if (active) {
    rebuildCleanPhotoBuffer();
    // Scroll editor gently into view on smaller screens so the user immediately sees the canvas
    stageDropTarget.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  } else {
    eyedropperLoupe.classList.add('hidden');
  }
}

function renderTopBannerPreview() {
  renderLinkedInTopBanner(topBannerPreviewCanvas, {
    color: state.topBannerColor,
    style: state.topBannerStyle,
    accentColor: state.color,
    width: 792,
    height: 198,
  });
  topBannerPreviewTag.textContent = `1584 × 396 · ${state.topBannerColor}`;
}

function renderAll() {
  const clamped = clampPan(state.image, state.zoom, state.panX, state.panY);
  state.panX = clamped.panX;
  state.panY = clamped.panY;

  const textColor = getEffectiveTextColor();
  const fontOpts = getActiveFontOptions();

  // 1. Main interactive editor canvas (800px backing store for crisp HiDPI display)
  const metrics = renderLinkedInBanner(editorCanvas, {
    image: state.image,
    text: state.text,
    color: state.color,
    textColor,
    uppercase: state.uppercase,
    zoom: state.zoom,
    panX: state.panX,
    panY: state.panY,
    clipToCircle: state.viewMode === 'circle',
    showCropGuide: state.viewMode === 'square',
    renderSize: 800,
    ...fontOpts,
  });

  // 2. LinkedIn Profile Header avatar preview (152px @ 2x = 304px)
  renderLinkedInBanner(profilePreviewCanvas, {
    image: state.image,
    text: state.text,
    color: state.color,
    textColor,
    uppercase: state.uppercase,
    zoom: state.zoom,
    panX: state.panX,
    panY: state.panY,
    clipToCircle: true,
    renderSize: 304,
    ...fontOpts,
  });

  // 3. LinkedIn Feed / Comment avatar preview (48px @ ~2.6x = 128px)
  renderLinkedInBanner(feedPreviewCanvas, {
    image: state.image,
    text: state.text,
    color: state.color,
    textColor,
    uppercase: state.uppercase,
    zoom: state.zoom,
    panX: state.panX,
    panY: state.panY,
    clipToCircle: true,
    renderSize: 128,
    ...fontOpts,
  });

  // 4. LinkedIn Top Cover Banner preview
  renderTopBannerPreview();

  // Keep clean photo buffer updated when eyedropper is active
  if (state.eyedropperActive) {
    rebuildCleanPhotoBuffer();
  }

  // Update character count & official font fidelity readout
  const len = metrics.displayText.length;
  charCount.textContent = `${len} ${len === 1 ? 'char' : 'chars'}`;

  if (len === 0) {
    fontFidelityBanner.classList.remove('is-scaled');
    fontFidelityBanner.classList.add('is-exact');
    fidelityTitle.textContent = 'Frame Only (No Text)';
    fidelityDetail.textContent = 'Enter text such as #OPENTOWORK or #HIRING';
  } else if (metrics.isOfficialSize) {
    fontFidelityBanner.classList.remove('is-scaled');
    fontFidelityBanner.classList.add('is-exact');
    fidelityTitle.textContent = 'Exact Official LinkedIn Font Size (100%)';
    fidelityDetail.textContent = `Span: ${Math.round(metrics.textArcDeg)}° · Matches official #OPENTOWORK / #HIRING scale`;
  } else {
    const pct = Math.round(metrics.fontScale * 100);
    fontFidelityBanner.classList.remove('is-exact');
    fontFidelityBanner.classList.add('is-scaled');
    fidelityTitle.textContent = `Auto-fitted to ${pct}% to fit bottom-left arc`;
    fidelityDetail.textContent = `Longer text (${len} chars) scaled cleanly so letters stay upright & legible`;
  }
}

function autoMatchBackground(announce = true) {
  rebuildCleanPhotoBuffer();
  const matchedHex = autoSamplePhotoBackground(cleanPhotoBuffer);
  syncTopBannerColorInputs(matchedHex);
  renderTopBannerPreview();
  if (announce) {
    showToast(`Top banner matched to photo background (${matchedHex})`);
  }
}

function loadImageFile(file) {
  if (!file || !file.type.startsWith('image/')) {
    showToast('Please select a valid PNG, JPG, or WebP image.');
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      state.image = img;
      state.imageName = file.name || 'pasted-photo.png';
      state.zoom = 1;
      state.panX = 0;
      if (img.naturalHeight > img.naturalWidth * 1.15) {
        const clamped = clampPan(img, 1, 0, 0);
        state.panY = clamped.maxPanY * 0.35;
      } else {
        state.panY = 0;
      }

      zoomSlider.value = '1';
      zoomValue.textContent = '100%';
      uploadTitle.textContent = state.imageName;
      uploadMeta.textContent = 'Click or drop another image to replace';
      photoDims.textContent = `Source: ${img.naturalWidth} × ${img.naturalHeight} px`;
      photoActions.classList.remove('hidden');

      // Automatically match the top cover banner to the uploaded photo's background
      autoMatchBackground(false);
      renderAll();
      showToast(`Photo loaded & top banner matched (${state.topBannerColor})`);
    };
    img.onerror = () => {
      showToast('Could not read that image file.');
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
}

function buildExportCanvas() {
  const size = Number(state.exportSize) || 800;
  const clipToCircle = state.exportShape === 'circle' && state.exportFormat === 'image/png';
  const offscreen = document.createElement('canvas');
  offscreen.width = size;
  offscreen.height = size;

  renderLinkedInBanner(offscreen, {
    image: state.image,
    text: state.text,
    color: state.color,
    textColor: getEffectiveTextColor(),
    uppercase: state.uppercase,
    zoom: state.zoom,
    panX: state.panX,
    panY: state.panY,
    clipToCircle,
    showCropGuide: false,
    renderSize: size,
    ...getActiveFontOptions(),
  });

  return offscreen;
}

function buildTopBannerExportCanvas() {
  const offscreen = document.createElement('canvas');
  offscreen.width = TOP_BANNER_SPEC.WIDTH;
  offscreen.height = TOP_BANNER_SPEC.HEIGHT;

  renderLinkedInTopBanner(offscreen, {
    color: state.topBannerColor,
    style: state.topBannerStyle,
    accentColor: state.color,
    width: TOP_BANNER_SPEC.WIDTH,
    height: TOP_BANNER_SPEC.HEIGHT,
  });

  return offscreen;
}

function buildFilename() {
  const slug =
    (state.text || 'frame')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 28) || 'banner';
  const ext = state.exportFormat === 'image/jpeg' ? 'jpg' : 'png';
  return `linkedin-avatar-${slug}-${state.exportSize}x${state.exportSize}.${ext}`;
}

function buildTopBannerFilename() {
  const hexSlug = state.topBannerColor.replace(/^#/, '').toLowerCase();
  const ext = state.topBannerFormat === 'image/jpeg' ? 'jpg' : 'png';
  return `linkedin-top-banner-${hexSlug}-${state.topBannerStyle}-1584x396.${ext}`;
}

function downloadCanvas(canvas, format, filename) {
  const quality = format === 'image/jpeg' ? 0.95 : undefined;
  canvas.toBlob(
    (blob) => {
      if (!blob) {
        showToast('Export failed — please try again.');
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast(`Downloaded ${filename}`);
    },
    format,
    quality
  );
}

async function copyCanvasToClipboard(canvas, label) {
  if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
    showToast('Clipboard image copy is not supported in this browser — use Download.');
    return;
  }
  try {
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('Failed to encode PNG');
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    showToast(`Copied ${label} PNG to clipboard!`);
  } catch {
    showToast('Could not copy to clipboard — use Download instead.');
  }
}

function buildPresets() {
  presetsGrid.innerHTML = '';
  for (const preset of PRESETS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'preset-chip';
    btn.dataset.color = preset.color;
    btn.dataset.text = preset.text;
    btn.innerHTML = `
      <span class="preset-dot" style="background:${preset.color}"></span>
      <span class="preset-info">
        <span class="preset-name">${preset.name}</span>
        <span class="preset-hex">${preset.color}</span>
      </span>
    `;
    btn.addEventListener('click', () => {
      state.color = preset.color;
      colorPicker.value = preset.color;
      colorSwatchVisual.style.background = preset.color;
      hexInput.value = preset.color;
      hexInput.classList.remove('is-invalid');
      hexError.classList.add('hidden');

      if (preset.official) {
        state.text = preset.text;
        bannerTextInput.value = preset.text;
      }

      updateContrastUI();
      updatePresetHighlights();
      renderAll();
    });
    presetsGrid.appendChild(btn);
  }
  updatePresetHighlights();
}

// --- Event Listeners ---

// View mode toggle (Circle vs Square Upload)
viewModeButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const mode = btn.dataset.viewMode;
    state.viewMode = mode;
    viewModeButtons.forEach((b) => {
      const active = b.dataset.viewMode === mode;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', String(active));
    });
    canvasShell.classList.toggle('is-circle', mode === 'circle');
    canvasShell.classList.toggle('is-square', mode === 'square');
    renderAll();
  });
});

// Zoom slider & reset
zoomSlider.addEventListener('input', () => {
  state.zoom = Number(zoomSlider.value);
  zoomValue.textContent = `${Math.round(state.zoom * 100)}%`;
  renderAll();
});

resetCropBtn.addEventListener('click', () => {
  state.zoom = 1;
  state.panX = 0;
  state.panY = 0;
  zoomSlider.value = '1';
  zoomValue.textContent = '100%';
  renderAll();
});

// Canvas pointer interaction: Eyedropper sampling OR Drag-to-Pan
let isDragging = false;
let dragStartX = 0;
let dragStartY = 0;
let startPanX = 0;
let startPanY = 0;

function samplePointerFromEditor(e) {
  const rect = editorCanvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
  const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
  if (!cleanPhotoBuffer) rebuildCleanPhotoBuffer();
  const hex = sampleColorFromBuffer(cleanPhotoBuffer, nx, ny, 2);
  return { hex, nx, ny };
}

editorCanvas.addEventListener('pointerdown', (e) => {
  if (state.eyedropperActive) {
    const sampled = samplePointerFromEditor(e);
    if (sampled) {
      syncTopBannerColorInputs(sampled.hex);
      renderTopBannerPreview();
      setEyedropperMode(false);
      showToast(`Picked ${sampled.hex} from photo for top banner`);
    }
    return;
  }

  if (!state.image) return;
  isDragging = true;
  dragStartX = e.clientX;
  dragStartY = e.clientY;
  startPanX = state.panX;
  startPanY = state.panY;
  editorCanvas.classList.add('is-dragging');
  editorCanvas.setPointerCapture(e.pointerId);
});

editorCanvas.addEventListener('pointermove', (e) => {
  if (state.eyedropperActive) {
    const sampled = samplePointerFromEditor(e);
    if (sampled) {
      const stageRect = stageDropTarget.getBoundingClientRect();
      const relX = e.clientX - stageRect.left;
      const relY = e.clientY - stageRect.top;
      loupeSwatch.style.background = sampled.hex;
      loupeHex.textContent = sampled.hex;
      eyedropperLoupe.style.left = `${relX}px`;
      eyedropperLoupe.style.top = `${relY}px`;
      eyedropperLoupe.classList.remove('hidden');
    }
    return;
  }

  if (!isDragging || !state.image) return;
  const rect = editorCanvas.getBoundingClientRect();
  if (!rect.width) return;
  const dx = (e.clientX - dragStartX) / rect.width;
  const dy = (e.clientY - dragStartY) / rect.height;
  state.panX = startPanX + dx;
  state.panY = startPanY + dy;
  renderAll();
});

editorCanvas.addEventListener('pointerleave', () => {
  if (state.eyedropperActive) {
    eyedropperLoupe.classList.add('hidden');
  }
});

function endDrag(e) {
  if (!isDragging) return;
  isDragging = false;
  editorCanvas.classList.remove('is-dragging');
  if (editorCanvas.hasPointerCapture(e.pointerId)) {
    editorCanvas.releasePointerCapture(e.pointerId);
  }
}

editorCanvas.addEventListener('pointerup', endDrag);
editorCanvas.addEventListener('pointercancel', endDrag);

editorCanvas.addEventListener(
  'wheel',
  (e) => {
    if (!state.image || state.eyedropperActive) return;
    e.preventDefault();
    const delta = -e.deltaY * 0.0018;
    state.zoom = Math.max(1, Math.min(3, state.zoom + delta));
    zoomSlider.value = state.zoom.toFixed(2);
    zoomValue.textContent = `${Math.round(state.zoom * 100)}%`;
    renderAll();
  },
  { passive: false }
);

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && state.eyedropperActive) {
    setEyedropperMode(false);
  }
});

// File input, drag & drop, and clipboard paste
photoInput.addEventListener('change', (e) => {
  const file = e.target.files?.[0];
  if (file) loadImageFile(file);
  photoInput.value = '';
});

function wireDropZone(el) {
  ['dragenter', 'dragover'].forEach((evt) => {
    el.addEventListener(evt, (e) => {
      e.preventDefault();
      el.classList.add('is-dragover');
    });
  });
  ['dragleave', 'drop'].forEach((evt) => {
    el.addEventListener(evt, (e) => {
      e.preventDefault();
      el.classList.remove('is-dragover');
    });
  });
  el.addEventListener('drop', (e) => {
    const file = e.dataTransfer?.files?.[0];
    if (file) loadImageFile(file);
  });
}

wireDropZone(uploadZone);
wireDropZone(stageDropTarget);

window.addEventListener('paste', (e) => {
  const items = e.clipboardData?.items;
  if (!items) return;
  for (const item of items) {
    if (item.type.startsWith('image/')) {
      const file = item.getAsFile();
      if (file) {
        loadImageFile(file);
        break;
      }
    }
  }
});

clearPhotoBtn.addEventListener('click', () => {
  state.image = null;
  state.imageName = '';
  state.zoom = 1;
  state.panX = 0;
  state.panY = 0;
  zoomSlider.value = '1';
  zoomValue.textContent = '100%';
  uploadTitle.textContent = 'Click to upload or drag & drop';
  uploadMeta.textContent = 'PNG, JPG, or WebP · You can also paste (Ctrl+V)';
  photoActions.classList.add('hidden');
  autoMatchBackground(false);
  renderAll();
});

// Banner text controls
bannerTextInput.addEventListener('input', () => {
  state.text = bannerTextInput.value;
  renderAll();
});

uppercaseToggle.addEventListener('change', () => {
  state.uppercase = uppercaseToggle.checked;
  renderAll();
});

// Font preset selector
fontPresetSelect.addEventListener('change', async () => {
  state.fontId = fontPresetSelect.value;
  const opts = getActiveFontOptions();
  renderAll();
  // Ensure lazy-loaded Google Fonts (e.g. Arimo, Plus Jakarta Sans, Red Hat Display, DM Sans)
  // are actively fetched and re-rendered once ready on the canvas.
  if (document.fonts && document.fonts.load) {
    try {
      await document.fonts.load(`${opts.fontWeight} 75px ${opts.fontFamily}`, state.text || 'OPENTOWORK');
      renderAll();
    } catch {
      // Fall back silently if offline
    }
  }
});

// Custom local font file loader (100% browser-local via FontFace API)
customFontInput.addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  customFontInput.value = '';
  if (!file) return;

  try {
    const buffer = await file.arrayBuffer();
    const id = `custom_${Date.now()}`;
    const familyName = `UserCustomFont_${Date.now()}`;
    const face = new FontFace(familyName, buffer);
    const loadedFace = await face.load();
    document.fonts.add(loadedFace);

    const displayName = file.name.replace(/\.[^.]+$/, '');
    state.customFonts.push({
      id,
      label: `${displayName} (Local Font)`,
      fontFamily: `"${familyName}", ${OFFICIAL_SPEC.FONT_FAMILY}`,
      fontWeight: 600,
      fontScaleAdjust: 1.0,
      letterSpacingRatio: 0.02,
    });
    state.fontId = id;
    buildFontSelect();
    renderAll();
    showToast(`Loaded local font "${displayName}"`);
  } catch {
    showToast('Could not load that font file — try a .ttf, .otf, or .woff2 file.');
  }
});

// Circular frame color controls (Picker + Hex input)
colorPicker.addEventListener('input', () => {
  const parsed = parseHexColor(colorPicker.value);
  if (!parsed) return;
  state.color = parsed.normalized;
  colorSwatchVisual.style.background = parsed.normalized;
  hexInput.value = parsed.normalized;
  hexInput.classList.remove('is-invalid');
  hexError.classList.add('hidden');
  updateContrastUI();
  updatePresetHighlights();
  renderAll();
});

hexInput.addEventListener('input', () => {
  const raw = hexInput.value.trim();
  const parsed = parseHexColor(raw);
  if (parsed) {
    state.color = parsed.normalized;
    colorPicker.value = parsed.normalized;
    colorSwatchVisual.style.background = parsed.normalized;
    hexInput.classList.remove('is-invalid');
    hexError.classList.add('hidden');
    updateContrastUI();
    updatePresetHighlights();
    renderAll();
  } else {
    hexInput.classList.add('is-invalid');
    hexError.classList.remove('hidden');
  }
});

hexInput.addEventListener('blur', () => {
  const parsed = parseHexColor(hexInput.value);
  if (parsed) {
    hexInput.value = parsed.normalized;
  } else {
    hexInput.value = state.color;
    hexInput.classList.remove('is-invalid');
    hexError.classList.add('hidden');
  }
});

darkTextToggle.addEventListener('change', () => {
  state.darkText = darkTextToggle.checked;
  renderAll();
});

// Circular avatar export controls
exportSizeSelect.addEventListener('change', () => {
  state.exportSize = Number(exportSizeSelect.value);
});

exportFormatSelect.addEventListener('change', () => {
  state.exportFormat = exportFormatSelect.value;
  if (state.exportFormat === 'image/jpeg' && state.exportShape === 'circle') {
    state.exportShape = 'square';
    exportShapeSelect.value = 'square';
    showToast('Transparent circle requires PNG — switched framing to 1:1 Square');
  }
});

exportShapeSelect.addEventListener('change', () => {
  state.exportShape = exportShapeSelect.value;
  if (state.exportShape === 'circle' && state.exportFormat === 'image/jpeg') {
    state.exportFormat = 'image/png';
    exportFormatSelect.value = 'image/png';
    showToast('Switched format to PNG for transparent circular corners');
  }
});

downloadBtn.addEventListener('click', () => {
  downloadCanvas(buildExportCanvas(), state.exportFormat, buildFilename());
});

copyBtn.addEventListener('click', () => {
  copyCanvasToClipboard(buildExportCanvas(), 'profile photo');
});

// Top Cover Banner controls
eyedropperBtn.addEventListener('click', () => {
  setEyedropperMode(!state.eyedropperActive);
});

cancelEyedropperBtn.addEventListener('click', () => {
  setEyedropperMode(false);
});

autoMatchBgBtn.addEventListener('click', () => {
  autoMatchBackground(true);
});

topBannerColorPicker.addEventListener('input', () => {
  const parsed = parseHexColor(topBannerColorPicker.value);
  if (!parsed) return;
  syncTopBannerColorInputs(parsed.normalized);
  renderTopBannerPreview();
});

topBannerHexInput.addEventListener('input', () => {
  const parsed = parseHexColor(topBannerHexInput.value);
  if (parsed) {
    state.topBannerColor = parsed.normalized;
    topBannerColorPicker.value = parsed.normalized;
    topBannerSwatchVisual.style.background = parsed.normalized;
    topBannerHexInput.classList.remove('is-invalid');
    topBannerHexError.classList.add('hidden');
    renderTopBannerPreview();
  } else {
    topBannerHexInput.classList.add('is-invalid');
    topBannerHexError.classList.remove('hidden');
  }
});

topBannerHexInput.addEventListener('blur', () => {
  const parsed = parseHexColor(topBannerHexInput.value);
  if (parsed) {
    topBannerHexInput.value = parsed.normalized;
  } else {
    topBannerHexInput.value = state.topBannerColor;
    topBannerHexInput.classList.remove('is-invalid');
    topBannerHexError.classList.add('hidden');
  }
});

topBannerStyleSelect.addEventListener('change', () => {
  state.topBannerStyle = topBannerStyleSelect.value;
  renderTopBannerPreview();
});

topBannerFormatSelect.addEventListener('change', () => {
  state.topBannerFormat = topBannerFormatSelect.value;
});

downloadTopBannerBtn.addEventListener('click', () => {
  downloadCanvas(
    buildTopBannerExportCanvas(),
    state.topBannerFormat,
    buildTopBannerFilename()
  );
});

copyTopBannerBtn.addEventListener('click', () => {
  copyCanvasToClipboard(buildTopBannerExportCanvas(), 'top banner');
});

// Initialize
buildPresets();
buildFontSelect();
updateContrastUI();
autoMatchBackground(false);
renderAll();

if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(() => {
    renderAll();
  });
}
