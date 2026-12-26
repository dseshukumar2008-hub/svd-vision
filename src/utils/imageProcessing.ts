export type ColorChannel = 'R' | 'G' | 'B';

export interface PixelCoordinate {
  x: number;
  y: number;
}

export interface ExtractedImageData {
  width: number;
  height: number;
  totalPixels: number;
  processedDataUrl: string;
  rgbaData: Uint8ClampedArray;
  rMatrix: Uint8Array;
  gMatrix: Uint8Array;
  bMatrix: Uint8Array;
}

/**
 * Loads an image into an offscreen HTML5 Canvas, extracts its exact RGBA
 * pixel buffer via getImageData(), and constructs separate R, G, and B
 * typed-array channel matrices.
 */
export type ProcessingResolution = 128 | 256 | 512 | 'original';

export async function extractImagePixels(
  imageSrc: string,
  resolution: ProcessingResolution = 256
): Promise<ExtractedImageData> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Failed to load image for pixel extraction.'));
    image.src = imageSrc;
  });

  const natW = img.naturalWidth;
  const natH = img.naturalHeight;

  if (natW === 0 || natH === 0) {
    throw new Error('Invalid image dimensions (0 × 0).');
  }

  let width = natW;
  let height = natH;
  if (resolution !== 'original' && Math.max(natW, natH) > resolution) {
    const scale = resolution / Math.max(natW, natH);
    width = Math.max(1, Math.round(natW * scale));
    height = Math.max(1, Math.round(natH * scale));
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('Unable to acquire 2D canvas context.');
  }

  ctx.drawImage(img, 0, 0, width, height);
  const processedDataUrl = canvas.toDataURL('image/png');
  const imageData = ctx.getImageData(0, 0, width, height);
  const rgbaData = imageData.data;

  const totalPixels = width * height;
  const rMatrix = new Uint8Array(totalPixels);
  const gMatrix = new Uint8Array(totalPixels);
  const bMatrix = new Uint8Array(totalPixels);

  for (let i = 0; i < totalPixels; i++) {
    const offset = i * 4;
    rMatrix[i] = rgbaData[offset];
    gMatrix[i] = rgbaData[offset + 1];
    bMatrix[i] = rgbaData[offset + 2];
  }

  return {
    width,
    height,
    totalPixels,
    processedDataUrl,
    rgbaData,
    rMatrix,
    gMatrix,
    bMatrix,
  };
}
