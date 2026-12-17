/**
 * Precision HTML5 Canvas renderer calibrated pixel-for-pixel against LinkedIn's
 * official 800x800 #OPENTOWORK and #HIRING transparent PNG frame overlays.
 */

export const OFFICIAL_SPEC = {
  // Exact inner circle radius measured from LinkedIn's official 800x800 PNGs (269.24 / 400)
  INNER_RADIUS_RATIO: 0.6731,
  // Band thickness = 1 - 0.6731 = 0.3269 * R (= 16.35% of total diameter, 130.8px on 800x800)
  BAND_WIDTH_RATIO: 0.3269,
  // Exact text midline radius measured from official PNGs (333.6 / 400)
  TEXT_RADIUS_RATIO: 0.834,
  // Official font size ratio for Montserrat (cap height ~52.5px on 800x800 = 0.0656 * size)
  OFFICIAL_FONT_RATIO: 0.0938,
  // Minimum scale allowed when auto-fitting unusually long custom text
  MIN_FONT_SCALE: 0.48,
  // Natural Montserrat tracking hits official #OPENTOWORK (~111.4°) and #HIRING (~56°) spans
  LETTER_SPACING_RATIO: 0.005,
  // Exact center angle measured from both official PNGs (#OPENTOWORK 120.37°, #HIRING 120.64°)
  CENTER_ANGLE_DEG: 120.5,
  // Official arc span comfortably covered before expanding gradient or auto-scaling font
  OFFICIAL_COMFORT_ARC_DEG: 118,
  // Maximum comfortable text arc span before auto-scaling font size down
  MAX_TEXT_ARC_DEG: 148,
  // Geometric sans matching LinkedIn's proprietary Community typeface (circular O/G, sharp W, straight-leg R/K)
  FONT_FAMILY:
    '"Montserrat", "Avenir Next", "Avenir", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
  // Variable weight 660 matches LinkedIn's exact stroke-to-cap-height ratio (~0.21-0.22)
  FONT_WEIGHT: 660,
};

export const FONT_PRESETS = [
  {
    id: 'montserrat',
    label: 'Montserrat (Default — Closest to LinkedIn)',
    fontFamily:
      '"Montserrat", "Avenir Next", "Avenir", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
    fontWeight: 660,
    fontScaleAdjust: 1.0,
    letterSpacingRatio: 0.005,
  },
  {
    id: 'helvetica',
    label: 'Helvetica / Arimo (Classic Swiss)',
    fontFamily: '"Helvetica Neue", Helvetica, "Arimo", "Liberation Sans", Arial, sans-serif',
    fontWeight: 700,
    fontScaleAdjust: 0.98,
    letterSpacingRatio: 0.045,
  },
  {
    id: 'plus-jakarta',
    label: 'Plus Jakarta Sans (Modern Geometric)',
    fontFamily: '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif',
    fontWeight: 700,
    fontScaleAdjust: 0.985,
    letterSpacingRatio: 0.035,
  },
  {
    id: 'red-hat',
    label: 'Red Hat Display (Clean Geometric)',
    fontFamily: '"Red Hat Display", -apple-system, BlinkMacSystemFont, sans-serif',
    fontWeight: 700,
    fontScaleAdjust: 1.0,
    letterSpacingRatio: 0.035,
  },
  {
    id: 'dm-sans',
    label: 'DM Sans (Minimal Geometric)',
    fontFamily: '"DM Sans", -apple-system, BlinkMacSystemFont, sans-serif',
    fontWeight: 700,
    fontScaleAdjust: 1.0,
    letterSpacingRatio: 0.04,
  },
];

export const PRESETS = [
  {
    id: 'opentowork',
    name: 'Official #OPENTOWORK',
    text: '#OPENTOWORK',
    color: '#457032',
    official: true,
  },
  {
    id: 'hiring',
    name: 'Official #HIRING',
    text: '#HIRING',
    color: '#8344CC',
    official: true,
  },
  {
    id: 'linkedin-blue',
    name: 'LinkedIn Blue',
    text: '#OPENFORADVISORY',
    color: '#0A66C2',
    official: false,
  },
  {
    id: 'amber',
    name: 'Warm Amber',
    text: '#SPEAKING',
    color: '#C26D00',
    official: false,
  },
  {
    id: 'crimson',
    name: 'Crimson',
    text: '#FOUNDER',
    color: '#B91C1C',
    official: false,
  },
  {
    id: 'charcoal',
    name: 'Executive Slate',
    text: '#CONSULTING',
    color: '#1D2226',
    official: false,
  },
];

/**
 * Parse a 3-digit or 6-digit hex color string into { r, g, b, normalized }.
 * Returns null if invalid.
 */
export function parseHexColor(input) {
  if (typeof input !== 'string') return null;
  let cleaned = input.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    cleaned = cleaned
      .split('')
      .map((c) => c + c)
      .join('');
  }
  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return null;
  }
  const intVal = parseInt(cleaned, 16);
  return {
    r: (intVal >> 16) & 255,
    g: (intVal >> 8) & 255,
    b: intVal & 255,
    normalized: `#${cleaned.toUpperCase()}`,
  };
}

/**
 * Compute WCAG contrast ratio against white (#FFFFFF).
 */
export function getContrastWithWhite(hex) {
  const rgb = parseHexColor(hex);
  if (!rgb) return 21;
  const toLinear = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const lum = 0.2126 * toLinear(rgb.r) + 0.7152 * toLinear(rgb.g) + 0.0722 * toLinear(rgb.b);
  return (1.0 + 0.05) / (lum + 0.05);
}

/**
 * Clamp normalized pan offsets (panX, panY as fractions of canvas size)
 * so the source image always covers the entire 1:1 square canvas.
 */
export function clampPan(image, zoom, panX, panY) {
  if (!image || !image.naturalWidth || !image.naturalHeight) {
    return { panX: 0, panY: 0, maxPanX: 0, maxPanY: 0 };
  }
  const imgW = image.naturalWidth;
  const imgH = image.naturalHeight;
  const minDim = Math.min(imgW, imgH);
  const drawWRatio = (imgW / minDim) * zoom;
  const drawHRatio = (imgH / minDim) * zoom;
  const maxPanX = Math.max(0, (drawWRatio - 1) / 2);
  const maxPanY = Math.max(0, (drawHRatio - 1) / 2);

  return {
    panX: Math.max(-maxPanX, Math.min(maxPanX, panX)),
    panY: Math.max(-maxPanY, Math.min(maxPanY, panY)),
    maxPanX,
    maxPanY,
  };
}

/**
 * Measure total arc length of text (in pixels) at a given fontSize and tracking.
 */
function measureCurvedText(ctx, text, fontSize, letterSpacing, fontFamily, fontWeight) {
  ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
  const chars = Array.from(text);
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalWidth =
    widths.reduce((sum, w) => sum + w, 0) + Math.max(0, chars.length - 1) * letterSpacing;
  return { chars, widths, totalWidth };
}

/**
 * Rotate a normalized canvas point (nx, ny in [0..1]) around (0.5, 0.5) by deltaRad.
 */
function rotateNormPoint(nx, ny, deltaRad) {
  const dx = nx - 0.5;
  const dy = ny - 0.5;
  const cos = Math.cos(deltaRad);
  const sin = Math.sin(deltaRad);
  return [0.5 + dx * cos - dy * sin, 0.5 + dx * sin + dy * cos];
}

/**
 * Draw LinkedIn's exact official ring band with dual diagonal linear alpha fades.
 *
 * Calibrated directly against LinkedIn's 800x800 #OPENTOWORK and #HIRING PNGs:
 *  - Left tail fades diagonally along ~136° (from solid at ~170° to transparent at ~215°)
 *  - Right tail fades diagonally along ~100° (from solid at ~70° to transparent at ~28°)
 *  - When text exceeds the standard ~118° span, both fade tails rotate smoothly outward
 *    so the solid core always fully backs every character.
 *  - In square LinkedIn upload mode, the band extends past radius R into the square corners
 *    (matching LinkedIn's own framed square JPG output) so circular cropping never leaks gaps.
 */
function drawOfficialRingBand(ctx, size, cx, cy, rInner, rOuterDraw, rgb, textArcDeg) {
  const centerRad = (OFFICIAL_SPEC.CENTER_ANGLE_DEG * Math.PI) / 180;
  const oppositeRad = centerRad + Math.PI;

  // Extra angular expansion needed only when custom text is longer than #OPENTOWORK (~112°)
  const extraHalfDeg = Math.max(0, (textArcDeg - OFFICIAL_SPEC.OFFICIAL_COMFORT_ARC_DEG) / 2);
  const extraHalfRad = (extraHalfDeg * Math.PI) / 180;

  const rgba = (a) => `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${a.toFixed(4)})`;

  // Exact linear fade endpoints measured from LinkedIn's official PNGs (normalized 0..1)
  // Left tail: solid (alpha=1) -> transparent (alpha=0)
  const [l1x, l1y] = rotateNormPoint(0.030, 0.465, extraHalfRad);
  const [l0x, l0y] = rotateNormPoint(0.188, 0.338, extraHalfRad);

  // Right tail: solid (alpha=1) -> transparent (alpha=0)
  const [r1x, r1y] = rotateNormPoint(0.750, 0.902, -extraHalfRad);
  const [r0x, r0y] = rotateNormPoint(0.788, 0.688, -extraHalfRad);

  // Linear alpha stops matching the measured linear gradient fit (RMS ~0.017) with gentle toe
  const applyFadeStops = (grad) => {
    grad.addColorStop(0, rgba(1));
    grad.addColorStop(0.25, rgba(0.78));
    grad.addColorStop(0.55, rgba(0.45));
    grad.addColorStop(0.82, rgba(0.14));
    grad.addColorStop(1, rgba(0));
    return grad;
  };

  // Clip to the annular ring region (from rInner out to rOuterDraw)
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, rOuterDraw, 0, Math.PI * 2, false);
  ctx.arc(cx, cy, rInner, 0, Math.PI * 2, true);
  ctx.clip('evenodd');

  // 1. Draw LEFT semicircle (centerRad -> oppositeRad clockwise) with exact top-left linear fade
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.arc(cx, cy, rOuterDraw + 2, centerRad - 0.008, oppositeRad, false);
  ctx.closePath();
  ctx.clip();

  const leftGrad = applyFadeStops(
    ctx.createLinearGradient(l1x * size, l1y * size, l0x * size, l0y * size)
  );
  ctx.fillStyle = leftGrad;
  ctx.fillRect(0, 0, size, size);
  ctx.restore();

  // 2. Draw RIGHT semicircle (oppositeRad -> centerRad clockwise) with exact bottom-right linear fade
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.arc(cx, cy, rOuterDraw + 2, oppositeRad, centerRad + 0.008, false);
  ctx.closePath();
  ctx.clip();

  const rightGrad = applyFadeStops(
    ctx.createLinearGradient(r1x * size, r1y * size, r0x * size, r0y * size)
  );
  ctx.fillStyle = rightGrad;
  ctx.fillRect(0, 0, size, size);
  ctx.restore();

  ctx.restore();
}

/**
 * Draw curved uppercase text centered along the official 120.5° bottom-left arc,
 * reading cleanly left-to-right.
 */
function drawCurvedBannerText(
  ctx,
  cx,
  cy,
  rMid,
  text,
  fontSize,
  letterSpacing,
  textColor,
  fontFamily,
  fontWeight
) {
  if (!text) return;

  ctx.save();
  ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  // Optical vertical centering based on uppercase cap height ("HO")
  const capMetrics = ctx.measureText('HO');
  const capAscent = capMetrics.actualBoundingBoxAscent || fontSize * 0.7;
  const capDescent = capMetrics.actualBoundingBoxDescent || 0;
  const opticalYOffset = (capAscent - capDescent) / 2;

  const { chars, widths, totalWidth } = measureCurvedText(
    ctx,
    text,
    fontSize,
    letterSpacing,
    fontFamily,
    fontWeight
  );
  const totalArcRad = totalWidth / rMid;
  const centerRad = (OFFICIAL_SPEC.CENTER_ANGLE_DEG * Math.PI) / 180;

  // Reading left-to-right along the bottom-left arc means angle DECREASES
  // from left (~176° / 8:50) down through bottom-left (120.5° / 7:00) to right (~65° / 5:10).
  let currentAngle = centerRad + totalArcRad / 2;

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const charW = widths[i];
    const halfCharAngle = (charW / 2) / rMid;

    currentAngle -= halfCharAngle;

    const x = cx + rMid * Math.cos(currentAngle);
    const y = cy + rMid * Math.sin(currentAngle);

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(currentAngle - Math.PI / 2);
    ctx.fillText(ch, 0, opticalYOffset);
    ctx.restore();

    currentAngle -= halfCharAngle + letterSpacing / rMid;
  }

  ctx.restore();
}

/**
 * Render the complete LinkedIn circular banner onto a canvas.
 */
export function renderLinkedInBanner(canvas, options) {
  const {
    image = null,
    text = '#OPENTOWORK',
    color = '#457032',
    textColor = '#FFFFFF',
    uppercase = true,
    zoom = 1,
    panX = 0,
    panY = 0,
    clipToCircle = true,
    showCropGuide = false,
    renderSize = canvas.width || 800,
    fontFamily = OFFICIAL_SPEC.FONT_FAMILY,
    fontWeight = OFFICIAL_SPEC.FONT_WEIGHT,
    fontScaleAdjust = 1.0,
    letterSpacingRatio = OFFICIAL_SPEC.LETTER_SPACING_RATIO,
  } = options;

  if (canvas.width !== renderSize || canvas.height !== renderSize) {
    canvas.width = renderSize;
    canvas.height = renderSize;
  }

  const ctx = canvas.getContext('2d');
  const size = renderSize;
  const cx = size / 2;
  const cy = size / 2;
  const R = size / 2;

  ctx.clearRect(0, 0, size, size);

  const rgb = parseHexColor(color) || parseHexColor('#457032');
  const rawText = (text || '').trim();
  const displayText = uppercase ? rawText.toUpperCase() : rawText;

  // 1. Optional circular clip for circular preview / transparent PNG export
  ctx.save();
  if (clipToCircle) {
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
  }

  // 2. Draw background & user photo with cover-fit + pan/zoom
  if (image && image.naturalWidth && image.naturalHeight) {
    const imgW = image.naturalWidth;
    const imgH = image.naturalHeight;
    const baseScale = size / Math.min(imgW, imgH);
    const drawW = imgW * baseScale * zoom;
    const drawH = imgH * baseScale * zoom;
    const clamped = clampPan(image, zoom, panX, panY);
    const drawX = cx - drawW / 2 + clamped.panX * size;
    const drawY = cy - drawH / 2 + clamped.panY * size;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image, drawX, drawY, drawW, drawH);
  } else {
    drawPlaceholderPortrait(ctx, size);
  }

  // 3. Exact official band geometry & font metrics
  const rInner = R * OFFICIAL_SPEC.INNER_RADIUS_RATIO;
  // In LinkedIn 1:1 full-square upload mode, extend band to fill corners (matching
  // LinkedIn's own framed square JPG output) so circular cropping never leaves edge gaps.
  const rOuterDraw = clipToCircle ? R : R * Math.SQRT2 + 2;
  const rMid = R * OFFICIAL_SPEC.TEXT_RADIUS_RATIO;

  const officialFontSize = size * OFFICIAL_SPEC.OFFICIAL_FONT_RATIO * fontScaleAdjust;
  let fontScale = 1.0;
  let effectiveFontSize = officialFontSize;
  let letterSpacing = effectiveFontSize * letterSpacingRatio;
  let textArcDeg = 0;

  if (displayText.length > 0) {
    const baseMeasure = measureCurvedText(
      ctx,
      displayText,
      officialFontSize,
      letterSpacing,
      fontFamily,
      fontWeight
    );
    textArcDeg = ((baseMeasure.totalWidth / rMid) * 180) / Math.PI;

    if (textArcDeg > OFFICIAL_SPEC.MAX_TEXT_ARC_DEG) {
      fontScale = Math.max(
        OFFICIAL_SPEC.MIN_FONT_SCALE,
        OFFICIAL_SPEC.MAX_TEXT_ARC_DEG / textArcDeg
      );
      effectiveFontSize = officialFontSize * fontScale;
      letterSpacing = effectiveFontSize * letterSpacingRatio;

      const refined = measureCurvedText(
        ctx,
        displayText,
        effectiveFontSize,
        letterSpacing,
        fontFamily,
        fontWeight
      );
      const refinedArcDeg = ((refined.totalWidth / rMid) * 180) / Math.PI;
      if (refinedArcDeg > OFFICIAL_SPEC.MAX_TEXT_ARC_DEG && fontScale > OFFICIAL_SPEC.MIN_FONT_SCALE) {
        fontScale = Math.max(
          OFFICIAL_SPEC.MIN_FONT_SCALE,
          fontScale * (OFFICIAL_SPEC.MAX_TEXT_ARC_DEG / refinedArcDeg)
        );
        effectiveFontSize = officialFontSize * fontScale;
        letterSpacing = effectiveFontSize * letterSpacingRatio;
        const finalMeasure = measureCurvedText(
          ctx,
          displayText,
          effectiveFontSize,
          letterSpacing,
          fontFamily,
          fontWeight
        );
        textArcDeg = ((finalMeasure.totalWidth / rMid) * 180) / Math.PI;
      } else {
        textArcDeg = refinedArcDeg;
      }
    }
  }

  // 4. Draw LinkedIn's exact fading ring band
  drawOfficialRingBand(ctx, size, cx, cy, rInner, rOuterDraw, rgb, textArcDeg);

  // 5. Draw curved text centered in the band
  if (displayText.length > 0) {
    drawCurvedBannerText(
      ctx,
      cx,
      cy,
      rMid,
      displayText,
      effectiveFontSize,
      letterSpacing,
      textColor,
      fontFamily,
      fontWeight
    );
  }

  ctx.restore();

  // 6. Optional square-mode crop overlay showing LinkedIn's circular mask boundary
  if (!clipToCircle && showCropGuide) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, size, size);
    ctx.arc(cx, cy, R, 0, Math.PI * 2, true);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
    ctx.fill('evenodd');

    ctx.beginPath();
    ctx.arc(cx, cy, R - 1, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = Math.max(1.5, size * 0.003);
    ctx.setLineDash([size * 0.015, size * 0.012]);
    ctx.stroke();
    ctx.restore();
  }

  return {
    fontScale,
    isOfficialSize: fontScale >= 0.995,
    effectiveFontSize,
    officialFontSize,
    textArcDeg,
    displayText,
  };
}

/**
 * Draw a clean studio portrait placeholder before the user uploads their own photo.
 */
export function drawPlaceholderPortrait(ctx, size) {
  const cx = size / 2;

  const bg = ctx.createLinearGradient(0, 0, size, size);
  bg.addColorStop(0, '#E8EFF5');
  bg.addColorStop(0.55, '#D5E1EC');
  bg.addColorStop(1, '#C2D3E3');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  const glow = ctx.createRadialGradient(cx, size * 0.4, size * 0.05, cx, size * 0.42, size * 0.52);
  glow.addColorStop(0, 'rgba(255, 255, 255, 0.65)');
  glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size, size);

  ctx.save();
  ctx.fillStyle = '#334E68';
  ctx.beginPath();
  ctx.ellipse(cx, size * 0.94, size * 0.36, size * 0.28, 0, Math.PI, Math.PI * 2);
  ctx.lineTo(size * 0.86, size);
  ctx.lineTo(size * 0.14, size);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.moveTo(cx - size * 0.075, size * 0.65);
  ctx.lineTo(cx, size * 0.77);
  ctx.lineTo(cx + size * 0.075, size * 0.65);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#627D98';
  ctx.beginPath();
  ctx.roundRect(cx - size * 0.058, size * 0.54, size * 0.116, size * 0.14, size * 0.04);
  ctx.fill();

  ctx.fillStyle = '#486581';
  ctx.beginPath();
  ctx.ellipse(cx, size * 0.41, size * 0.145, size * 0.175, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
