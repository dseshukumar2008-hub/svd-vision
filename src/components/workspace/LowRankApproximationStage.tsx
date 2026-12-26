import { useState } from 'react';
import type { ColorChannel } from '../../utils/imageProcessing';
import type { RGBLowRankResult } from '../../utils/lowRankApproximation';

interface LowRankApproximationStageProps {
  lowRankResult: RGBLowRankResult;
}

export function LowRankApproximationStage({
  lowRankResult,
}: LowRankApproximationStageProps) {
  const [channel, setChannel] = useState<ColorChannel>('R');
  const { rows, cols, rankUsed } = lowRankResult;
  const approxMatrix = lowRankResult[channel];

  const previewRows = Math.min(6, rows);
  const previewCols = Math.min(6, cols);

  return (
    <div className="space-y-5">
      {/* Mathematical Formula & Truncated Dimensions */}
      <div className="grid gap-4 rounded-xl border border-outline-variant bg-surface-container-lowest p-4 md:grid-cols-12">
        <div className="space-y-1.5 md:col-span-7">
          <div className="font-mono text-xs text-tertiary">
            A&#x2096; = U&#x2096; &Sigma;&#x2096; V&#x2096;&#x1D40; = &Sigma;&#x1D62;&#x208C;&#x2081;&#x1D4F; &sigma;&#x1D62; u&#x1D62; v&#x1D62;&#x1D40;
          </div>
          <p className="font-body text-xs leading-relaxed text-on-surface-variant">
            Each rank-1 outer product <span className="font-mono text-primary">&sigma;ᵢ uᵢ vᵢᵀ</span> adds
            a layer of spatial structure. Summing the top <span className="font-mono text-tertiary">k = {rankUsed}</span>{' '}
            layers forms the optimal rank-{rankUsed} approximation.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2 font-mono text-[11px] md:col-span-5">
          <div className="rounded-lg border border-primary/30 bg-surface-container-low p-2.5 text-center">
            <span className="text-primary">U&#x2096;</span>
            <p className="mt-1 text-on-surface">
              {rows} &times; {rankUsed}
            </p>
          </div>
          <div className="rounded-lg border border-tertiary/30 bg-surface-container-low p-2.5 text-center">
            <span className="text-tertiary">&Sigma;&#x2096;</span>
            <p className="mt-1 text-on-surface">
              {rankUsed} &times; {rankUsed}
            </p>
          </div>
          <div className="rounded-lg border border-secondary/30 bg-surface-container-low p-2.5 text-center">
            <span className="text-secondary">V&#x2096;&#x1D40;</span>
            <p className="mt-1 text-on-surface">
              {rankUsed} &times; {cols}
            </p>
          </div>
        </div>
      </div>

      {/* Channel Switcher & Actual Approximated Matrix Preview */}
      <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-2">
            {(['R', 'G', 'B'] as ColorChannel[]).map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => setChannel(ch)}
                className={`rounded-lg border px-3 py-1 font-mono text-xs font-bold transition ${
                  channel === ch
                    ? 'border-tertiary bg-tertiary-container/25 text-tertiary'
                    : 'border-outline-variant bg-surface-container text-on-surface-variant hover:border-primary/50'
                }`}
              >
                {ch}&#x2096; Matrix
              </button>
            ))}
          </div>

          <span className="font-mono text-xs text-outline">
            Computed {channel}&#x2096; ({rows} &times; {cols}) &bull; Top-left {previewRows}&times;{previewCols}
          </span>
        </div>

        <div className="overflow-x-auto rounded-lg border border-outline-variant bg-background p-3">
          <table className="w-full border-collapse font-mono text-xs">
            <tbody>
              {Array.from({ length: previewRows }, (_, r) => (
                <tr key={r}>
                  {Array.from({ length: previewCols }, (_, c) => (
                    <td key={c} className="p-1.5 text-right text-tertiary">
                      {approxMatrix[r * cols + c].toFixed(2)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
