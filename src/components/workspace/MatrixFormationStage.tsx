import { lazy, Suspense, useState } from 'react';
import { Box } from 'lucide-react';
import type {
  ColorChannel,
  ExtractedImageData,
  PixelCoordinate,
} from '../../utils/imageProcessing';

const MatrixSurface3D = lazy(() => import('../three/MatrixSurface3D'));

interface MatrixFormationStageProps {
  imageSrc: string;
  imageName: string;
  extractedData: ExtractedImageData;
  selectedPixel: PixelCoordinate;
  onSelectPixel: (coord: PixelCoordinate) => void;
}

export function MatrixFormationStage({
  imageSrc,
  imageName,
  extractedData,
  selectedPixel,
  onSelectPixel,
}: MatrixFormationStageProps) {
  const [channel, setChannel] = useState<ColorChannel>('R');
  const [expanded, setExpanded] = useState<boolean>(false);
  const [show3D, setShow3D] = useState<boolean>(false);

  const { width, height, rMatrix, gMatrix, bMatrix } = extractedData;
  const activeMatrix = channel === 'R' ? rMatrix : channel === 'G' ? gMatrix : bMatrix;

  const clampedX = Math.max(0, Math.min(width - 1, selectedPixel.x));
  const clampedY = Math.max(0, Math.min(height - 1, selectedPixel.y));
  const selectedVal = activeMatrix[clampedY * width + clampedX];

  const windowSize = expanded ? 12 : 8;
  const half = Math.floor(windowSize / 2);
  const startRow = Math.max(0, Math.min(height - windowSize, clampedY - half));
  const startCol = Math.max(0, Math.min(width - windowSize, clampedX - half));
  const rowCount = Math.min(windowSize, height);
  const colCount = Math.min(windowSize, width);

  const markerLeftPct = ((clampedX + 0.5) / width) * 100;
  const markerTopPct = ((clampedY + 0.5) / height) * 100;

  return (
    <div className="space-y-5">
      {/* Mathematical Explanation & Channel Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-outline-variant bg-surface-container-lowest p-4">
        <div className="space-y-1">
          <div className="font-mono text-xs text-tertiary">
            Original Image &rarr; Pixel Extraction &rarr; R, G, B Matrices
          </div>
          <p className="font-body text-xs text-on-surface-variant">
            A color image of size <span className="font-mono text-on-surface">{height} &times; {width}</span> is
            represented as three numerical matrices <span className="font-mono text-primary">R, G, B ∈ ℝᵐˣⁿ</span> with
            intensities in <span className="font-mono">[0, 255]</span>.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {(['R', 'G', 'B'] as ColorChannel[]).map((ch) => (
            <button
              key={ch}
              type="button"
              onClick={() => setChannel(ch)}
              className={`rounded-lg border px-3 py-1.5 font-mono text-xs font-bold transition ${
                channel === ch
                  ? 'border-tertiary bg-tertiary-container/25 text-tertiary'
                  : 'border-outline-variant bg-surface-container text-on-surface-variant hover:border-primary/50'
              }`}
            >
              {ch} Matrix
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Interactive Matrix Viewer */}
        <div className="flex flex-col gap-3 rounded-xl border border-outline-variant bg-surface-container-lowest p-4 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-mono text-xs text-on-surface">
              <span className="text-primary">{channel}</span> &isin; ℝ
              <sup>{height}&times;{width}</sup>
              <span className="ml-3 text-outline">
                Selected: {channel}[{clampedY}, {clampedX}] ={' '}
                <strong className="text-tertiary">{selectedVal}</strong>
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShow3D((v) => !v)}
                className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 font-mono text-[11px] transition ${
                  show3D
                    ? 'border-tertiary bg-tertiary-container/25 text-tertiary'
                    : 'border-outline-variant bg-surface-container text-on-surface-variant hover:border-primary/50'
                }`}
              >
                <Box className="h-3 w-3" />
                <span>{show3D ? '2D Table' : '3D Surface'}</span>
              </button>
              <button
                type="button"
                onClick={() => setExpanded((e) => !e)}
                className="rounded-full border border-outline-variant bg-surface-container px-3 py-1 font-mono text-[11px] text-on-surface-variant transition hover:border-primary/50 hover:text-primary"
              >
                {expanded ? 'Compact (8×8)' : 'Expand (12×12)'}
              </button>
            </div>
          </div>

          {show3D ? (
            <Suspense
              fallback={
                <div className="py-10 text-center font-mono text-xs text-outline">
                  Loading 3D Matrix Surface…
                </div>
              }
            >
              <MatrixSurface3D
                extractedData={extractedData}
                channel={channel}
                selectedPixel={selectedPixel}
              />
            </Suspense>
          ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse font-mono text-[11px]">
              <thead>
                <tr>
                  <th className="p-1 text-right text-outline">y \ x</th>
                  {Array.from({ length: colCount }, (_, cOffset) => {
                    const col = startCol + cOffset;
                    const isColActive = col === clampedX;
                    return (
                      <th
                        key={col}
                        className={`p-1 text-center ${
                          isColActive ? 'text-tertiary font-bold' : 'text-outline'
                        }`}
                      >
                        {col}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: rowCount }, (_, rOffset) => {
                  const row = startRow + rOffset;
                  const isRowActive = row === clampedY;
                  return (
                    <tr key={row}>
                      <td
                        className={`p-1 text-right ${
                          isRowActive ? 'text-tertiary font-bold' : 'text-outline'
                        }`}
                      >
                        {row}
                      </td>
                      {Array.from({ length: colCount }, (_, cOffset) => {
                        const col = startCol + cOffset;
                        const val = activeMatrix[row * width + col];
                        const isExact = row === clampedY && col === clampedX;
                        const isCrosshair = isRowActive || col === clampedX;

                        return (
                          <td key={col} className="p-0.5">
                            <button
                              type="button"
                              onClick={() => onSelectPixel({ x: col, y: row })}
                              className={`w-full rounded px-1.5 py-1 text-center transition ${
                                isExact
                                  ? 'bg-tertiary text-on-tertiary font-bold ring-1 ring-tertiary'
                                  : isCrosshair
                                    ? 'bg-primary-container/20 text-primary'
                                    : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                              }`}
                            >
                              {val}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          )}
        </div>

        {/* Right: Synchronized Pixel Highlight in Image */}
        <div className="flex flex-col gap-3 rounded-xl border border-outline-variant bg-surface-container-lowest p-4 lg:col-span-4">
          <span className="font-mono text-xs uppercase tracking-wider text-on-surface-variant">
            Corresponding Pixel ({clampedX}, {clampedY})
          </span>
          <div className="relative overflow-hidden rounded-lg border border-outline-variant bg-background">
            <img
              src={imageSrc}
              alt={imageName}
              className="block w-full object-contain"
            />
            <div
              className="pointer-events-none absolute h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-sm border-2 border-tertiary shadow-[0_0_0_1px_rgba(0,0,0,0.9)]"
              style={{ left: `${markerLeftPct}%`, top: `${markerTopPct}%` }}
            />
          </div>
          <p className="font-body text-xs text-on-surface-variant">
            Click any entry in the <span className="font-mono text-primary">{channel}</span> matrix
            to highlight its exact pixel coordinate in the image.
          </p>
        </div>
      </div>
    </div>
  );
}
