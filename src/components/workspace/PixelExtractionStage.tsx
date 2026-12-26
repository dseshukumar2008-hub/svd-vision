import { lazy, Suspense, useState } from 'react';
import { Box, ZoomIn, ZoomOut } from 'lucide-react';
import type { ExtractedImageData, PixelCoordinate } from '../../utils/imageProcessing';

const PixelGrid3D = lazy(() => import('../three/PixelGrid3D'));

interface PixelExtractionStageProps {
  imageSrc: string;
  imageName: string;
  extractedData: ExtractedImageData;
  selectedPixel: PixelCoordinate;
  onSelectPixel: (coord: PixelCoordinate) => void;
}

export function PixelExtractionStage({
  imageSrc,
  imageName,
  extractedData,
  selectedPixel,
  onSelectPixel,
}: PixelExtractionStageProps) {
  const [zoomLevel, setZoomLevel] = useState<number>(2); // 1: 7x7, 2: 9x9, 3: 11x11
  const [show3D, setShow3D] = useState<boolean>(false);
  const gridRadius = zoomLevel + 2; // 3 -> 7x7, 4 -> 9x9, 5 -> 11x11
  const gridSize = gridRadius * 2 + 1;

  const { width, height, totalPixels, rgbaData } = extractedData;
  const clampedX = Math.max(0, Math.min(width - 1, selectedPixel.x));
  const clampedY = Math.max(0, Math.min(height - 1, selectedPixel.y));

  const offset = (clampedY * width + clampedX) * 4;
  const r = rgbaData[offset];
  const g = rgbaData[offset + 1];
  const b = rgbaData[offset + 2];
  const a = rgbaData[offset + 3];

  const handleImageClick = (e: React.MouseEvent<HTMLImageElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;
    const relY = (e.clientY - rect.top) / rect.height;
    const x = Math.max(0, Math.min(width - 1, Math.floor(relX * width)));
    const y = Math.max(0, Math.min(height - 1, Math.floor(relY * height)));
    onSelectPixel({ x, y });
  };

  const markerLeftPct = ((clampedX + 0.5) / width) * 100;
  const markerTopPct = ((clampedY + 0.5) / height) * 100;

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left: Clickable Original Image with Pixel Marker */}
      <div className="flex flex-col gap-3 rounded-xl border border-outline-variant bg-surface-container-lowest p-4 lg:col-span-5">
        <div className="flex items-center justify-between">
          <span className="font-mono text-xs uppercase tracking-wider text-tertiary">
            Click Image to Sample Pixel
          </span>
          <span className="font-mono text-[11px] text-outline">
            {width} &times; {height} ({totalPixels.toLocaleString()} px)
          </span>
        </div>

        <div className="relative overflow-hidden rounded-lg border border-outline-variant bg-background">
          <img
            src={imageSrc}
            alt={imageName}
            onClick={handleImageClick}
            className="block w-full cursor-crosshair object-contain"
          />
          <div
            className="pointer-events-none absolute h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-sm border-2 border-tertiary shadow-[0_0_0_1px_rgba(0,0,0,0.9)]"
            style={{ left: `${markerLeftPct}%`, top: `${markerTopPct}%` }}
          />
        </div>
      </div>

      {/* Right: Zoomable Pixel Grid & Selected Pixel RGBA Telemetry */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-outline-variant bg-surface-container-lowest p-4 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="font-mono text-xs uppercase tracking-wider text-primary">
              Zoomed Pixel Grid ({gridSize}&times;{gridSize})
            </span>
            <p className="font-body text-xs text-on-surface-variant">
              Click any cell to inspect its exact RGBA values.
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShow3D((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-mono text-[11px] transition ${
                show3D
                  ? 'border-tertiary bg-tertiary-container/25 text-tertiary'
                  : 'border-outline-variant bg-surface-container text-on-surface-variant hover:border-primary/50'
              }`}
            >
              <Box className="h-3.5 w-3.5" />
              <span>{show3D ? '2D Grid' : '3D Grid'}</span>
            </button>
            <button
              type="button"
              onClick={() => setZoomLevel((z) => Math.max(1, z - 1))}
              disabled={zoomLevel === 1}
              className="rounded-lg border border-outline-variant bg-surface-container p-1.5 text-on-surface-variant transition hover:border-tertiary/50 disabled:opacity-40"
              aria-label="Zoom in (fewer pixels)"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoomLevel((z) => Math.min(3, z + 1))}
              disabled={zoomLevel === 3}
              className="rounded-lg border border-outline-variant bg-surface-container p-1.5 text-on-surface-variant transition hover:border-tertiary/50 disabled:opacity-40"
              aria-label="Zoom out (more pixels)"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Pixel Grid (2D or 3D) */}
        {show3D ? (
          <Suspense
            fallback={
              <div className="py-10 text-center font-mono text-xs text-outline">
                Loading 3D Pixel Grid…
              </div>
            }
          >
            <PixelGrid3D extractedData={extractedData} selectedPixel={selectedPixel} />
          </Suspense>
        ) : (
        <div className="flex justify-center overflow-x-auto py-1">
          <div
            className="grid gap-1 rounded-xl border border-outline-variant bg-background p-2"
            style={{ gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: gridSize }, (_, dy) => {
              const py = clampedY + (dy - gridRadius);
              return Array.from({ length: gridSize }, (_, dx) => {
                const px = clampedX + (dx - gridRadius);
                const inBounds = px >= 0 && px < width && py >= 0 && py < height;
                const isSelected = px === clampedX && py === clampedY;

                if (!inBounds) {
                  return (
                    <div
                      key={`${dx}-${dy}`}
                      className="h-7 w-7 rounded-sm border border-outline-variant/20 bg-surface-container-lowest/40"
                    />
                  );
                }

                const idx = (py * width + px) * 4;
                const cr = rgbaData[idx];
                const cg = rgbaData[idx + 1];
                const cb = rgbaData[idx + 2];
                const ca = rgbaData[idx + 3] / 255;

                return (
                  <button
                    key={`${dx}-${dy}`}
                    type="button"
                    onClick={() => onSelectPixel({ x: px, y: py })}
                    title={`(${px}, ${py}) RGB(${cr}, ${cg}, ${cb})`}
                    className={`h-7 w-7 rounded-sm transition ${
                      isSelected
                        ? 'ring-2 ring-tertiary ring-offset-1 ring-offset-background scale-110 z-10'
                        : 'border border-outline-variant/40 hover:scale-105'
                    }`}
                    style={{ backgroundColor: `rgba(${cr}, ${cg}, ${cb}, ${ca})` }}
                  />
                );
              });
            })}
          </div>
        </div>
        )}

        {/* Selected Pixel RGBA Telemetry */}
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          <div className="rounded-lg border border-outline-variant bg-surface-container-low p-2">
            <span className="font-mono text-[10px] text-outline">X Coord</span>
            <p className="font-mono text-sm font-bold text-on-surface">{clampedX}</p>
          </div>
          <div className="rounded-lg border border-outline-variant bg-surface-container-low p-2">
            <span className="font-mono text-[10px] text-outline">Y Coord</span>
            <p className="font-mono text-sm font-bold text-on-surface">{clampedY}</p>
          </div>
          <div className="rounded-lg border border-outline-variant bg-surface-container-low p-2">
            <span className="font-mono text-[10px] text-red-400">Red (R)</span>
            <p className="font-mono text-sm font-bold text-on-surface">{r}</p>
          </div>
          <div className="rounded-lg border border-outline-variant bg-surface-container-low p-2">
            <span className="font-mono text-[10px] text-emerald-400">Green (G)</span>
            <p className="font-mono text-sm font-bold text-on-surface">{g}</p>
          </div>
          <div className="rounded-lg border border-outline-variant bg-surface-container-low p-2">
            <span className="font-mono text-[10px] text-sky-400">Blue (B)</span>
            <p className="font-mono text-sm font-bold text-on-surface">{b}</p>
          </div>
          <div className="rounded-lg border border-outline-variant bg-surface-container-low p-2">
            <span className="font-mono text-[10px] text-outline">Alpha (A)</span>
            <p className="font-mono text-sm font-bold text-on-surface">{a}</p>
          </div>
        </div>

        {/* Educational Breakdown: 1 Pixel -> 4 Values -> 3 SVD Channels */}
        <div className="space-y-2.5 rounded-xl border border-outline-variant bg-surface-container-low p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
            <span className="text-tertiary">
              1 Pixel ({clampedX}, {clampedY}) &rarr; [R={r}, G={g}, B={b}, A={a}]
            </span>
            <span className="text-outline">
              {width}&times;{height} = {totalPixels.toLocaleString()} px &bull; {(totalPixels * 4).toLocaleString()} RGBA values
            </span>
          </div>
          <p className="font-body text-xs leading-relaxed text-on-surface-variant">
            Canvas <span className="font-mono text-on-surface">getImageData()</span> extracts 4 bytes per pixel.{' '}
            <strong className="text-on-surface">Alpha (A={a})</strong> controls transparency and is preserved separately—only{' '}
            <span className="font-mono text-primary">R, G, B</span> form the three{' '}
            <span className="font-mono text-on-surface">{height}&times;{width}</span> matrices for SVD in Stage 03.
          </p>
          <div className="grid gap-1.5 font-mono text-[10px] text-on-surface-variant sm:grid-cols-3">
            <div className="truncate rounded bg-background px-2 py-1">
              <span className="text-red-400">R[]:</span> [
              {Array.from(extractedData.rMatrix.slice(Math.max(0, clampedY * width + clampedX - 2), clampedY * width + clampedX + 3)).join(', ')}]
            </div>
            <div className="truncate rounded bg-background px-2 py-1">
              <span className="text-emerald-400">G[]:</span> [
              {Array.from(extractedData.gMatrix.slice(Math.max(0, clampedY * width + clampedX - 2), clampedY * width + clampedX + 3)).join(', ')}]
            </div>
            <div className="truncate rounded bg-background px-2 py-1">
              <span className="text-sky-400">B[]:</span> [
              {Array.from(extractedData.bMatrix.slice(Math.max(0, clampedY * width + clampedX - 2), clampedY * width + clampedX + 3)).join(', ')}]
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
