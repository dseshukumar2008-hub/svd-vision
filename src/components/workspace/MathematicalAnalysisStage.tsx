import { useMemo } from 'react';
import type { ExtractedImageData } from '../../utils/imageProcessing';
import type { RGBSVDResult } from '../../types/svd';
import type { RGBLowRankResult } from '../../utils/lowRankApproximation';
import {
  computeFullAnalysis,
  computeRankSweep,
  type RankSweepPoint,
} from '../../utils/mathematicalAnalysis';

interface MathematicalAnalysisStageProps {
  extractedData: ExtractedImageData;
  svdResult: RGBSVDResult;
  lowRankResult: RGBLowRankResult;
}

function formatPsnr(val: number): string {
  if (!Number.isFinite(val)) return '∞ dB';
  return `${val.toFixed(2)} dB`;
}

function MiniLineChart({
  title,
  points,
  accessor,
  color,
  currentRank,
}: {
  title: string;
  points: RankSweepPoint[];
  accessor: (p: RankSweepPoint) => number;
  color: string;
  currentRank: number;
}) {
  const maxY = Math.max(...points.map(accessor), 1e-9);
  const minY = Math.min(...points.map(accessor));
  const rangeY = maxY - minY || 1;
  const maxK = points[points.length - 1]?.k || 1;

  const polyPoints = points
    .map((p) => {
      const x = 10 + (p.k / maxK) * 280;
      const y = 85 - ((accessor(p) - minY) / rangeY) * 70;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const currentX = 10 + (currentRank / maxK) * 280;

  return (
    <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-3.5">
      <div className="mb-2 flex items-center justify-between font-mono text-[11px]">
        <span className="text-on-surface">{title}</span>
        <span className="text-outline">k = 1 … {maxK}</span>
      </div>
      <svg viewBox="0 0 300 95" className="h-24 w-full rounded bg-background">
        <line
          x1={currentX}
          y1={8}
          x2={currentX}
          y2={88}
          stroke="#D2BBFF"
          strokeWidth={1}
          strokeDasharray="3 3"
        />
        <polyline
          fill="none"
          stroke={color}
          strokeWidth={2}
          points={polyPoints}
        />
      </svg>
    </div>
  );
}

export function MathematicalAnalysisStage({
  extractedData,
  svdResult,
  lowRankResult,
}: MathematicalAnalysisStageProps) {
  const analysis = useMemo(
    () => computeFullAnalysis(extractedData, lowRankResult),
    [extractedData, lowRankResult]
  );

  const sweepPoints = useMemo(
    () => computeRankSweep(extractedData, svdResult, 8),
    [extractedData, svdResult]
  );

  const avgFrob =
    (analysis.R.frobeniusError +
      analysis.G.frobeniusError +
      analysis.B.frobeniusError) /
    3;

  return (
    <div className="space-y-5">
      {/* Top Metric Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-4">
          <span className="font-mono text-[11px] text-outline">
            Mean Frobenius Error ||A - Aₖ||_F
          </span>
          <p className="mt-1.5 font-mono text-lg font-bold text-primary">
            {avgFrob.toFixed(2)}
          </p>
          <p className="mt-1 font-body text-[11px] text-on-surface-variant">
            Matrix approximation difference
          </p>
        </div>

        <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-4">
          <span className="font-mono text-[11px] text-outline">Overall RGB MSE</span>
          <p className="mt-1.5 font-mono text-lg font-bold text-tertiary">
            {analysis.overallMse.toFixed(4)}
          </p>
          <p className="mt-1 font-body text-[11px] text-on-surface-variant">
            Pixel-level squared error (clamped)
          </p>
        </div>

        <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-4">
          <span className="font-mono text-[11px] text-outline">Overall PSNR</span>
          <p className="mt-1.5 font-mono text-lg font-bold text-emerald-400">
            {formatPsnr(analysis.overallPsnr)}
          </p>
          <p className="mt-1 font-body text-[11px] text-on-surface-variant">
            Higher dB = closer to original
          </p>
        </div>

        <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-4">
          <span className="font-mono text-[11px] text-outline">
            Theoretical Matrix Storage
          </span>
          <p
            className={`mt-1.5 font-mono text-lg font-bold ${
              analysis.storage.isStorageReduced ? 'text-tertiary' : 'text-error'
            }`}
          >
            {analysis.storage.isStorageReduced
              ? `${analysis.storage.reductionPercent.toFixed(1)}% saved`
              : 'No reduction'}
          </p>
          <p className="mt-1 font-body text-[11px] text-on-surface-variant">
            Ratio: {analysis.storage.compressionRatio.toFixed(2)}&times; (scalar estimate)
          </p>
        </div>
      </div>

      {/* Per-Channel Breakdown Table */}
      <div className="overflow-x-auto rounded-xl border border-outline-variant bg-surface-container-lowest p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-sm font-semibold text-on-surface">
            Per-Channel Mathematical Metrics (Rank k = {analysis.rankUsed})
          </h3>
          <span className="font-mono text-[11px] text-outline">
            Theoretical Scalars: {analysis.storage.svdScalars.toLocaleString()} /{' '}
            {analysis.storage.originalScalars.toLocaleString()}
          </span>
        </div>

        <table className="w-full border-collapse font-mono text-xs">
          <thead>
            <tr className="border-b border-outline-variant text-left text-outline">
              <th className="py-2 pr-4">Channel</th>
              <th className="py-2 pr-4">||A - Aₖ||_F</th>
              <th className="py-2 pr-4">Relative Error</th>
              <th className="py-2 pr-4">MSE</th>
              <th className="py-2">PSNR</th>
            </tr>
          </thead>
          <tbody>
            {(['R', 'G', 'B'] as const).map((ch) => {
              const m = analysis[ch];
              return (
                <tr key={ch} className="border-b border-outline-variant/40 text-on-surface-variant">
                  <td className="py-2 pr-4 font-bold text-primary">{ch}</td>
                  <td className="py-2 pr-4">{m.frobeniusError.toFixed(2)}</td>
                  <td className="py-2 pr-4">{(m.relativeError * 100).toFixed(2)}%</td>
                  <td className="py-2 pr-4">{m.mse.toFixed(4)}</td>
                  <td className="py-2 text-tertiary">{formatPsnr(m.psnr)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Data-Driven Charts */}
      <div className="grid gap-4 md:grid-cols-2">
        <MiniLineChart
          title="Rank k vs. Frobenius Error"
          points={sweepPoints}
          accessor={(p) => p.frobeniusError}
          color="#D2BBFF"
          currentRank={analysis.rankUsed}
        />
        <MiniLineChart
          title="Rank k vs. Overall MSE"
          points={sweepPoints}
          accessor={(p) => p.mse}
          color="#4CD7F6"
          currentRank={analysis.rankUsed}
        />
        <MiniLineChart
          title="Rank k vs. Overall PSNR (dB)"
          points={sweepPoints}
          accessor={(p) => p.psnr}
          color="#34D399"
          currentRank={analysis.rankUsed}
        />
        <MiniLineChart
          title="Rank k vs. Theoretical SVD Scalars"
          points={sweepPoints}
          accessor={(p) => p.svdScalars}
          color="#C3C0FF"
          currentRank={analysis.rankUsed}
        />
      </div>
    </div>
  );
}
