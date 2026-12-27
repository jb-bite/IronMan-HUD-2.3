export interface CapturedImage {
  dataUrl: string;
  base64: string;
  mimeType: 'image/jpeg';
}

/**
 * Computes the visible source rectangle when media with intrinsic size (srcW, srcH)
 * is drawn with CSS `object-cover` inside a container of size (viewW, viewH).
 */
function getObjectCoverRect(srcW: number, srcH: number, viewW: number, viewH: number) {
  const srcRatio = srcW / srcH;
  const viewRatio = viewW / viewH;

  if (srcRatio > viewRatio) {
    const visibleW = srcH * viewRatio;
    return {
      sx: (srcW - visibleW) / 2,
      sy: 0,
      sw: visibleW,
      sh: srcH,
    };
  }
  const visibleH = srcW / viewRatio;
  return {
    sx: 0,
    sy: (srcH - visibleH) / 2,
    sw: srcW,
    sh: visibleH,
  };
}

function getSourceDimensions(source: HTMLVideoElement | HTMLImageElement) {
  if (source instanceof HTMLVideoElement) {
    return { w: source.videoWidth, h: source.videoHeight };
  }
  return { w: source.naturalWidth, h: source.naturalHeight };
}

/**
 * Captures a square JPEG crop precisely matching the center crosshair reticle
 * shown over the live video or fallback image.
 */
export function captureCrosshairCrop(
  source: HTMLVideoElement | HTMLImageElement | null,
  reticleBox: DOMRect | null,
  viewportRect: DOMRect | null,
  mirror = false,
  outputSize = 640
): CapturedImage | null {
  if (!source) return null;
  const { w: srcW, h: srcH } = getSourceDimensions(source);
  if (!srcW || !srcH) return null;

  const canvas = document.createElement('canvas');
  canvas.width = outputSize;
  canvas.height = outputSize;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  let sx = 0;
  let sy = 0;
  let sw = Math.min(srcW, srcH);
  let sh = sw;

  if (reticleBox && viewportRect && viewportRect.width > 0 && viewportRect.height > 0) {
    const cover = getObjectCoverRect(srcW, srcH, viewportRect.width, viewportRect.height);
    const relX = (reticleBox.left - viewportRect.left) / viewportRect.width;
    const relY = (reticleBox.top - viewportRect.top) / viewportRect.height;
    const relW = reticleBox.width / viewportRect.width;
    const relH = reticleBox.height / viewportRect.height;

    const effectiveRelX = mirror ? 1 - relX - relW : relX;

    sx = cover.sx + effectiveRelX * cover.sw;
    sy = cover.sy + relY * cover.sh;
    sw = relW * cover.sw;
    sh = relH * cover.sh;

    // Slight clamp inside source bounds
    sx = Math.max(0, Math.min(srcW - 1, sx));
    sy = Math.max(0, Math.min(srcH - 1, sy));
    sw = Math.max(1, Math.min(srcW - sx, sw));
    sh = Math.max(1, Math.min(srcH - sy, sh));
  } else {
    sx = (srcW - sw) / 2;
    sy = (srcH - sh) / 2;
  }

  if (mirror) {
    ctx.translate(outputSize, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(source, sx, sy, sw, sh, 0, 0, outputSize, outputSize);

  const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
  const base64 = dataUrl.split(',')[1] || '';
  return { dataUrl, base64, mimeType: 'image/jpeg' };
}

/**
 * Captures the full current camera/backdrop frame scaled down for fast multimodal Vision Q&A.
 */
export function captureFullFrame(
  source: HTMLVideoElement | HTMLImageElement | null,
  mirror = false,
  maxEdge = 960
): CapturedImage | null {
  if (!source) return null;
  const { w: srcW, h: srcH } = getSourceDimensions(source);
  if (!srcW || !srcH) return null;

  const scale = Math.min(1, maxEdge / Math.max(srcW, srcH));
  const outW = Math.max(1, Math.round(srcW * scale));
  const outH = Math.max(1, Math.round(srcH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  if (mirror) {
    ctx.translate(outW, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(source, 0, 0, outW, outH);

  const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
  const base64 = dataUrl.split(',')[1] || '';
  return { dataUrl, base64, mimeType: 'image/jpeg' };
}
