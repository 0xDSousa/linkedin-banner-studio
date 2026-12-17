/**
 * LinkedIn Personal Profile Top Cover Banner (1584 x 396 px, 4:1 ratio)
 * renderer and profile-photo background color sampling utilities.
 */

import { clampPan, parseHexColor } from './bannerRenderer.js';

export const TOP_BANNER_SPEC = {
  WIDTH: 1584,
  HEIGHT: 396,
};

export function rgbToHex(r, g, b) {
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

/**
 * Draw ONLY the framed user photo (no LinkedIn ring/text) onto an offscreen
 * square canvas matching the exact current zoom & pan, so eyedropper picking
 * and auto-background sampling always read clean photo pixels.
 */
export function renderCleanPhotoBuffer(size, image, zoom, panX, panY, fallbackDrawFn) {
  const buf = document.createElement('canvas');
  buf.width = size;
  buf.height = size;
  const ctx = buf.getContext('2d', { willReadFrequently: true });

  if (image && image.naturalWidth && image.naturalHeight) {
    const imgW = image.naturalWidth;
    const imgH = image.naturalHeight;
    const baseScale = size / Math.min(imgW, imgH);
    const drawW = imgW * baseScale * zoom;
    const drawH = imgH * baseScale * zoom;
    const clamped = clampPan(image, zoom, panX, panY);
    const drawX = size / 2 - drawW / 2 + clamped.panX * size;
    const drawY = size / 2 - drawH / 2 + clamped.panY * size;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image, drawX, drawY, drawW, drawH);
  } else if (fallbackDrawFn) {
    fallbackDrawFn(ctx, size);
  } else {
    ctx.fillStyle = '#D5E1EC';
    ctx.fillRect(0, 0, size, size);
  }

  return buf;
}

/**
 * Sample an averaged 5x5 pixel block around normalized coordinates (nx, ny in [0..1])
 * from a clean photo buffer canvas, avoiding single-pixel JPEG noise.
 */
export function sampleColorFromBuffer(bufferCanvas, nx, ny, radius = 2) {
  const w = bufferCanvas.width;
  const h = bufferCanvas.height;
  const ctx = bufferCanvas.getContext('2d', { willReadFrequently: true });

  const cx = Math.max(0, Math.min(w - 1, Math.round(nx * (w - 1))));
  const cy = Math.max(0, Math.min(h - 1, Math.round(ny * (h - 1))));

  const x0 = Math.max(0, cx - radius);
  const y0 = Math.max(0, cy - radius);
  const sw = Math.min(w - x0, radius * 2 + 1);
  const sh = Math.min(h - y0, radius * 2 + 1);

  const data = ctx.getImageData(x0, y0, sw, sh).data;
  let rSum = 0;
  let gSum = 0;
  let bSum = 0;
  let count = 0;

  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] > 0) {
      rSum += data[i];
      gSum += data[i + 1];
      bSum += data[i + 2];
      count++;
    }
  }

  if (count === 0) return '#D5E1EC';
  return rgbToHex(rSum / count, gSum / count, bSum / count);
}

/**
 * Automatically estimate the dominant background color of a headshot by taking
 * the median RGB across upper-left and upper-right perimeter strips (where the
 * backdrop sits cleanly outside the head/shoulders).
 */
export function autoSamplePhotoBackground(bufferCanvas) {
  const w = bufferCanvas.width;
  const h = bufferCanvas.height;
  const ctx = bufferCanvas.getContext('2d', { willReadFrequently: true });
  const data = ctx.getImageData(0, 0, w, h).data;

  const rs = [];
  const gs = [];
  const bs = [];

  // Sample perimeter points along upper-left and upper-right arcs of the inscribed circle
  // (radius ~0.78..0.94 * R, angles -160°..-115° and -65°..-20°)
  const cx = w / 2;
  const cy = h / 2;
  const R = w / 2;

  const angleRanges = [
    [-162, -118],
    [-62, -18],
  ];

  for (const [degStart, degEnd] of angleRanges) {
    for (let deg = degStart; deg <= degEnd; deg += 3) {
      const rad = (deg * Math.PI) / 180;
      for (const rRatio of [0.78, 0.85, 0.92]) {
        const x = Math.max(0, Math.min(w - 1, Math.round(cx + R * rRatio * Math.cos(rad))));
        const y = Math.max(0, Math.min(h - 1, Math.round(cy + R * rRatio * Math.sin(rad))));
        const idx = (y * w + x) * 4;
        if (data[idx + 3] > 128) {
          rs.push(data[idx]);
          gs.push(data[idx + 1]);
          bs.push(data[idx + 2]);
        }
      }
    }
  }

  if (rs.length === 0) return '#D5E1EC';

  const median = (arr) => {
    const sorted = [...arr].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
  };

  return rgbToHex(median(rs), median(gs), median(bs));
}

function shiftRgb(rgb, delta) {
  return {
    r: Math.max(0, Math.min(255, Math.round(rgb.r + delta))),
    g: Math.max(0, Math.min(255, Math.round(rgb.g + delta))),
    b: Math.max(0, Math.min(255, Math.round(rgb.b + delta))),
  };
}

/**
 * Render the LinkedIn Top Cover Banner (4:1 aspect ratio, 1584x396 official export).
 *
 * @param {HTMLCanvasElement} canvas
 * @param {object} options
 * @param {string} options.color - Base/sampled background hex color
 * @param {string} [options.style='solid'] - 'solid' | 'studio' | 'accent'
 * @param {string} [options.accentColor='#457032'] - Circular frame color used in 'accent' style
 * @param {number} [options.width=1584]
 * @param {number} [options.height=396]
 */
export function renderLinkedInTopBanner(canvas, options) {
  const {
    color = '#D5E1EC',
    style = 'solid',
    accentColor = '#457032',
    width = TOP_BANNER_SPEC.WIDTH,
    height = TOP_BANNER_SPEC.HEIGHT,
  } = options;

  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }

  const ctx = canvas.getContext('2d');
  const baseRgb = parseHexColor(color) || parseHexColor('#D5E1EC');
  const accentRgb = parseHexColor(accentColor) || parseHexColor('#457032');

  ctx.clearRect(0, 0, width, height);

  // Base fill: exact matched color across the entire banner
  ctx.fillStyle = baseRgb.normalized;
  ctx.fillRect(0, 0, width, height);

  if (style === 'studio') {
    // Keep the left side (behind the circular avatar) anchored at the exact sampled
    // color so the headshot blends seamlessly, while adding subtle studio depth across
    // the right 2/3 of the banner.
    const luminance = (0.299 * baseRgb.r + 0.587 * baseRgb.g + 0.114 * baseRgb.b) / 255;
    const isDark = luminance < 0.45;
    const farRgb = shiftRgb(baseRgb, isDark ? 18 : -18);
    const highlightRgb = shiftRgb(baseRgb, isDark ? 28 : 16);

    const lin = ctx.createLinearGradient(0, 0, width, height * 0.6);
    lin.addColorStop(0, `rgba(${baseRgb.r}, ${baseRgb.g}, ${baseRgb.b}, 1)`);
    lin.addColorStop(0.32, `rgba(${baseRgb.r}, ${baseRgb.g}, ${baseRgb.b}, 1)`);
    lin.addColorStop(1, `rgba(${farRgb.r}, ${farRgb.g}, ${farRgb.b}, 1)`);
    ctx.fillStyle = lin;
    ctx.fillRect(0, 0, width, height);

    const glow = ctx.createRadialGradient(
      width * 0.72,
      height * 0.25,
      height * 0.05,
      width * 0.72,
      height * 0.35,
      width * 0.48
    );
    glow.addColorStop(0, `rgba(${highlightRgb.r}, ${highlightRgb.g}, ${highlightRgb.b}, 0.34)`);
    glow.addColorStop(1, `rgba(${highlightRgb.r}, ${highlightRgb.g}, ${highlightRgb.b}, 0)`);
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);
  } else if (style === 'accent') {
    // Seamless photo-matched left side flowing into a refined ambient wash
    // tinted with the user's circular banner frame hex color on the right.
    const wash = ctx.createRadialGradient(
      width * 0.94,
      height * 0.85,
      height * 0.1,
      width * 0.85,
      height * 0.65,
      width * 0.68
    );
    wash.addColorStop(0, `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.46)`);
    wash.addColorStop(0.55, `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.14)`);
    wash.addColorStop(1, `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0)`);
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, width, height);

    // Clean subtle accent bar along the bottom-right edge
    const barH = Math.max(4, Math.round(height * 0.022));
    const barGrad = ctx.createLinearGradient(width * 0.3, 0, width, 0);
    barGrad.addColorStop(0, `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0)`);
    barGrad.addColorStop(0.35, `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.65)`);
    barGrad.addColorStop(1, `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.95)`);
    ctx.fillStyle = barGrad;
    ctx.fillRect(0, height - barH, width, barH);
  }
}
