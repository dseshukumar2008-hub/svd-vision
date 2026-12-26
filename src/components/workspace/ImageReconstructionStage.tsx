import { useMemo, useState } from 'react';
import type { RGBLowRankResult } from '../../utils/lowRankApproximation';
import { reconstructRGBImage } from '../../utils/imageReconstruction';

interface ImageReconstructionStageProps {
  originalSrc: string;
  imageName: string;
  originalRgba: Uint8ClampedArray;
  lowRankResult: RGBLowRankResult;
  onRankChange: (rank: number) => void;
}

export function ImageReconstructionStage({
  originalSrc,
  imageName,
  originalRgba,
  lowRankResult,
  onRankChange,
}: ImageReconstructionStageProps) {
  const [viewMode, setViewMode] = useState<'slider' | 'side-by-side' | 'residual'>('slider');
  const [splitPercent, setSplitPercent] = useState<number>(50);
  const [pixelated, setPixelated] = useState<boolean>(false);

  const reconstructed = useMemo(() => {
    return reconstructRGBImage(lowRankResult, originalRgba);
  }, [lowRankResult, originalRgba]);

  return (
    <div className="space-y-4">
      {/* Compact Control & Rank Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-mono text-xs text-tertiary">
            A&#x2096; = U&#x2096; &Sigma;&#x2096; V&#x2096;&#x1D40;
          </span>
          <span className="font-mono text-[11px] text-outline">
            {reconstructed.width} &times; {reconstructed.height} px
          </span>
          <div className="flex items-center gap-2">
            <label htmlFor="stage7-rank" className="font-mono text-xs text-on-surface-variant">
              Rank k = <strong className="text-primary">{lowRankResult.rankUsed}</strong>
            </label>
            <input
              id="stage7-rank"
              type="range"
              min={1}
              max={lowRankResult.maxRank}
              value={lowRankResult.rankUsed}
              onChange={(e) => onRankChange(Number(e.target.value))}
              className="w-28 accent-[#7C3AED] sm:w-36"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setPixelated((p) => !p)}
            className={`rounded-full border px-3 py-1 font-mono text-[11px] transition ${
              pixelated
                ? 'border-primary bg-primary-container/25 text-primary'
                : 'border-outline-variant bg-surface-container text-on-surface-variant hover:border-primary/50'
            }`}
          >
            {pixelated ? 'Pixelated: ON' : 'Pixelated: OFF'}
          </button>
          {(
            [
              { id: 'slider', label: 'Split Slider' },
              { id: 'side-by-side', label: 'Side-by-Side' },
              { id: 'residual', label: 'Residual Map' },
            ] as const
          ).map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => setViewMode(mode.id)}
              className={`rounded-full border px-3 py-1 font-mono text-[11px] transition ${
                viewMode === mode.id
                  ? 'border-tertiary bg-tertiary-container/25 text-tertiary'
                  : 'border-outline-variant bg-surface-container text-on-surface-variant hover:border-primary/50'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Aligned Viewport */}
      {viewMode === 'slider' && (
        <div className="space-y-2.5 rounded-xl border border-tertiary/40 bg-surface-container-lowest p-3">
          <div className="relative mx-auto aspect-video max-h-[420px] w-full overflow-hidden rounded-lg border border-outline-variant bg-background">
            <img
              src={reconstructed.reconstructedDataUrl}
              alt={`Reconstructed ${imageName} at rank ${reconstructed.rankUsed}`}
              className="h-full w-full object-contain"
              style={{ imageRendering: pixelated ? 'pixelated' : 'auto' }}
            />
            <div
              className="absolute inset-0 overflow-hidden"
              style={{ clipPath: `inset(0 ${100 - splitPercent}% 0 0)` }}
            >
              <img
                src={originalSrc}
                alt={imageName}
                className="h-full w-full object-contain"
              />
            </div>
            <div
              className="pointer-events-none absolute bottom-0 top-0 w-0.5 bg-tertiary"
              style={{ left: `${splitPercent}%` }}
            />
          </div>
          <div className="mx-auto flex max-w-2xl items-center gap-3">
            <span className="font-mono text-[11px] text-on-surface-variant">Original</span>
            <input
              type="range"
              min={0}
              max={100}
              value={splitPercent}
              onChange={(e) => setSplitPercent(Number(e.target.value))}
              className="w-full accent-[#4CD7F6]"
              aria-label="Before and after comparison slider"
            />
            <span className="font-mono text-[11px] text-tertiary">
              Rank k = {reconstructed.rankUsed}
            </span>
          </div>
        </div>
      )}

      {viewMode === 'side-by-side' && (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-3">
            <span className="font-mono text-[11px] text-on-surface-variant">Original</span>
            <img
              src={originalSrc}
              alt={imageName}
              className="mt-2 aspect-video max-h-[380px] w-full rounded-lg bg-background object-contain"
            />
          </div>
          <div className="rounded-xl border border-tertiary/40 bg-surface-container-lowest p-3">
            <span className="font-mono text-[11px] text-tertiary">
              Reconstructed (Rank k = {reconstructed.rankUsed})
            </span>
            <img
              src={reconstructed.reconstructedDataUrl}
              alt={`Reconstructed at rank ${reconstructed.rankUsed}`}
              className="mt-2 aspect-video max-h-[380px] w-full rounded-lg bg-background object-contain"
            />
          </div>
        </div>
      )}

      {viewMode === 'residual' && (
        <div className="space-y-2.5 rounded-xl border border-outline-variant bg-surface-container-lowest p-3">
          <img
            src={reconstructed.residualDataUrl}
            alt="Residual difference map"
            className="mx-auto aspect-video max-h-[400px] w-full rounded-lg bg-background object-contain"
          />
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 font-mono text-[11px] text-on-surface-variant">
            <span>Residual = |Original &minus; Reconstructed| &times; 3</span>
            <span>Dark = 0 difference &bull; Bright = higher pixel error</span>
          </div>
        </div>
      )}
    </div>
  );
}
