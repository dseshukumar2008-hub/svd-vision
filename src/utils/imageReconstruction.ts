import type { RGBLowRankResult } from './lowRankApproximation';

export interface ReconstructedImageResult {
  width: number;
  height: number;
  rankUsed: number;
  reconstructedDataUrl: string;
  residualDataUrl: string;
}

export function clampByte(value: number): number {
  const rounded = Math.round(value);
  if (rounded < 0) return 0;
  if (rounded > 255) return 255;
  return rounded;
}

/**
 * Reconstructs an RGBA image buffer from approximated R, G, B matrices,
 * rounding and clamping each channel to [0, 255] and preserving the original
 * alpha channel from `originalRgba`.
 */
export function buildReconstructedBuffers(
  lowRank: RGBLowRankResult,
  originalRgba: Uint8ClampedArray
): { reconstructedRgba: Uint8ClampedArray; residualRgba: Uint8ClampedArray } {
  const { rows, cols, R, G, B } = lowRank;
  const totalPixels = rows * cols;
  const reconstructedRgba = new Uint8ClampedArray(totalPixels * 4);
  const residualRgba = new Uint8ClampedArray(totalPixels * 4);

  for (let i = 0; i < totalPixels; i++) {
    const offset = i * 4;
    const rr = clampByte(R[i]);
    const gg = clampByte(G[i]);
    const bb = clampByte(B[i]);

    reconstructedRgba[offset] = rr;
    reconstructedRgba[offset + 1] = gg;
    reconstructedRgba[offset + 2] = bb;
    reconstructedRgba[offset + 3] = originalRgba[offset + 3];

    // Amplified 3x absolute residual for visual inspection
    residualRgba[offset] = Math.min(255, Math.abs(originalRgba[offset] - rr) * 3);
    residualRgba[offset + 1] = Math.min(255, Math.abs(originalRgba[offset + 1] - gg) * 3);
    residualRgba[offset + 2] = Math.min(255, Math.abs(originalRgba[offset + 2] - bb) * 3);
    residualRgba[offset + 3] = 255;
  }

  return { reconstructedRgba, residualRgba };
}

function bufferToDataUrl(
  rgba: Uint8ClampedArray,
  width: number,
  height: number
): string {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to acquire 2D canvas context for reconstruction.');
  }
  const imageData = new ImageData(new Uint8ClampedArray(rgba), width, height);
  ctx.putImageData(imageData, 0, 0);
  return canvas.toDataURL('image/png');
}

export function reconstructRGBImage(
  lowRank: RGBLowRankResult,
  originalRgba: Uint8ClampedArray
): ReconstructedImageResult {
  const { rows, cols, rankUsed } = lowRank;
  const { reconstructedRgba, residualRgba } = buildReconstructedBuffers(
    lowRank,
    originalRgba
  );

  return {
    width: cols,
    height: rows,
    rankUsed,
    reconstructedDataUrl: bufferToDataUrl(reconstructedRgba, cols, rows),
    residualDataUrl: bufferToDataUrl(residualRgba, cols, rows),
  };
}
