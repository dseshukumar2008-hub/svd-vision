import { lazy, Suspense, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import type { ColorChannel } from '../../utils/imageProcessing';
import type { RGBSVDResult } from '../../types/svd';

const RankSpectrum3D = lazy(() => import('../three/RankSpectrum3D'));

interface RankSelectionStageProps {
  svdResult: RGBSVDResult;
  rank: number | null;
  onRankChange: (rank: number) => void;
}

export function RankSelectionStage({
  svdResult,
  rank,
  onRankChange,
}: RankSelectionStageProps) {
  const [channel, setChannel] = useState<ColorChannel>('R');
  const S = svdResult[channel].S;
  const maxRank = S.length;
  const validRank = rank === null ? 0 : Math.max(1, Math.min(rank, maxRank));
  const retentionPct = maxRank > 0 ? ((validRank / maxRank) * 100).toFixed(1) : '0.0';

  const retained = S.slice(0, validRank);
  const discarded = S.slice(validRank);

  // Sample up to 60 bars for the distribution chart
  const chartCount = Math.min(60, maxRank);
  const maxSigma = S[0] || 1;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-outline-variant bg-surface-container-lowest p-4">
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
              {ch} Spectrum
            </button>
          ))}
        </div>

        <span className="font-mono text-xs text-on-surface-variant">
          Available Singular Components: <strong className="text-tertiary">{maxRank}</strong>
        </span>
      </div>

      {/* Interactive Rank Slider */}
      <div className="rounded-xl border border-primary/30 bg-surface-container-lowest p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-tertiary" />
            <label htmlFor="rank-slider-phase5" className="font-label text-sm font-semibold text-on-surface">
              Select Target Rank (k)
            </label>
          </div>
          <span className="rounded-full bg-primary-container/25 px-3 py-1 font-mono text-sm font-bold text-primary">
            {rank === null ? 'k = Not selected' : `k = ${validRank} / ${maxRank}`}
          </span>
        </div>

        <input
          id="rank-slider-phase5"
          type="range"
          min={1}
          max={maxRank}
          value={validRank || 1}
          onChange={(e) => onRankChange(Number(e.target.value))}
          className="mt-4 w-full accent-[#7C3AED]"
        />

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-outline">
          <span>Total: {maxRank} &bull; Retained: {validRank} ({retentionPct}%) &bull; Discarded: {maxRank - validRank}</span>
          <span>Applied independently to R, G, and B channels</span>
        </div>
      </div>

      {/* Singular Value Distribution Graph: Retained vs Discarded */}
      <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-xs text-on-surface">
            Singular Value Distribution (First {chartCount} components)
          </span>
          <div className="flex items-center gap-4 font-mono text-[11px]">
            <span className="flex items-center gap-1.5 text-tertiary">
              <span className="h-2.5 w-2.5 rounded-sm bg-tertiary" />
              Retained ({retained.length})
            </span>
            <span className="flex items-center gap-1.5 text-outline">
              <span className="h-2.5 w-2.5 rounded-sm bg-surface-variant" />
              Discarded ({discarded.length})
            </span>
          </div>
        </div>

        <svg viewBox="0 0 480 110" className="h-32 w-full rounded-lg bg-background p-2">
          {Array.from({ length: chartCount }, (_, i) => {
            const val = S[i];
            const barH = Math.max(2, (val / maxSigma) * 95);
            const isRetained = i < validRank;
            return (
              <rect
                key={i}
                x={i * 8}
                y={100 - barH}
                width={6}
                height={barH}
                rx={1}
                fill={isRetained ? '#4CD7F6' : '#4A4455'}
                opacity={isRetained ? 0.9 : 0.45}
              />
            );
          })}
        </svg>
      </div>

      <Suspense
        fallback={
          <div className="py-6 text-center font-mono text-xs text-outline">
            Loading 3D Rank Spectrum…
          </div>
        }
      >
        <RankSpectrum3D singularValues={S} rank={validRank} />
      </Suspense>
    </div>
  );
}
