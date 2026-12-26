import { lazy, Suspense, useEffect, useState } from 'react';
import { CheckCircle2, Play, Square, AlertTriangle } from 'lucide-react';
import type { ColorChannel, ExtractedImageData } from '../../utils/imageProcessing';
import type { RGBSVDResult } from '../../types/svd';

const SvdFactors3D = lazy(() => import('../three/SvdFactors3D'));

interface SvdDecompositionStageProps {
  extractedData: ExtractedImageData;
  svdResult: RGBSVDResult | null;
  isComputing: boolean;
  progress: { channel: string; percent: number } | null;
  svdError: string | null;
  onRunSVD: () => void;
  onCancelSVD: () => void;
}

type WalkthroughTab = 'input' | 'ata' | 'eigen' | 'singular' | 'factors';

export function SvdDecompositionStage({
  extractedData,
  svdResult,
  isComputing,
  progress,
  svdError,
  onRunSVD,
  onCancelSVD,
}: SvdDecompositionStageProps) {
  const [channel, setChannel] = useState<ColorChannel>('R');
  const [activeTab, setActiveTab] = useState<WalkthroughTab>('singular');
  const [activeFactor, setActiveFactor] = useState<'U' | 'S' | 'Vt'>('U');
  const [elapsedMs, setElapsedMs] = useState<number>(0);

  useEffect(() => {
    if (!isComputing) {
      setElapsedMs(0);
      return;
    }
    const startedAt = performance.now();
    const timer = setInterval(() => {
      setElapsedMs(Math.round(performance.now() - startedAt));
    }, 100);
    return () => clearInterval(timer);
  }, [isComputing]);

  const { width, height, rMatrix, gMatrix, bMatrix } = extractedData;
  const channelMatrix = channel === 'R' ? rMatrix : channel === 'G' ? gMatrix : bMatrix;
  const chResult = svdResult ? svdResult[channel] : null;

  const previewRows = Math.min(6, height);
  const previewCols = Math.min(6, width);

  const renderFlatMatrixPreview = (
    data: Float64Array,
    rows: number,
    cols: number,
    label: string
  ) => {
    const rCount = Math.min(5, rows);
    const cCount = Math.min(5, cols);
    return (
      <div className="overflow-x-auto rounded-lg border border-outline-variant bg-background p-3">
        <div className="mb-2 flex items-center justify-between font-mono text-[11px] text-outline">
          <span>{label}</span>
          <span>
            {rows} &times; {cols}
          </span>
        </div>
        <table className="w-full border-collapse font-mono text-[11px]">
          <tbody>
            {Array.from({ length: rCount }, (_, r) => (
              <tr key={r}>
                {Array.from({ length: cCount }, (_, c) => (
                  <td key={c} className="p-1 text-right text-on-surface-variant">
                    {data[r * cols + c].toFixed(4)}
                  </td>
                ))}
                {cols > cCount && <td className="p-1 text-center text-outline">&hellip;</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Control Bar: Channel Switcher + Run/Cancel SVD */}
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
              {ch} Channel
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          {isComputing ? (
            <button
              type="button"
              onClick={onCancelSVD}
              className="inline-flex items-center gap-1.5 rounded-full border border-error/50 bg-error-container/25 px-4 py-2 font-label text-xs font-semibold text-error transition hover:brightness-110"
            >
              <Square className="h-3.5 w-3.5" />
              <span>Cancel ({progress?.channel ?? '…'} {progress?.percent ?? 0}%)</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onRunSVD}
              className="inline-flex items-center gap-1.5 rounded-full bg-primary-container px-4 py-2 font-label text-xs font-semibold text-on-primary-container transition hover:brightness-110"
            >
              <Play className="h-3.5 w-3.5" />
              <span>{svdResult ? 'Recompute RGB SVD' : 'Compute RGB SVD'}</span>
            </button>
          )}
        </div>
      </div>

      {isComputing && progress && (
        <div className="space-y-1.5 rounded-xl border border-outline-variant bg-surface-container-lowest p-4">
          <div className="flex justify-between font-mono text-xs text-tertiary">
            <span>Running Golub–Reinsch SVD in Web Worker (Channel {progress.channel})…</span>
            <span>
              {(elapsedMs / 1000).toFixed(1)}s &bull; {progress.percent}%
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-surface-container-highest">
            <div
              className="h-full bg-gradient-to-r from-primary-container to-tertiary transition-all"
              style={{ width: `${progress.percent}%` }}
            />
          </div>
        </div>
      )}

      {svdResult && !isComputing && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-2.5 font-mono text-[11px] text-on-surface-variant">
          <span>
            Channel Timings: R={svdResult.R.computeTimeMs}ms &bull; G={svdResult.G.computeTimeMs}ms &bull; B={svdResult.B.computeTimeMs}ms
          </span>
          <span className="text-tertiary">
            Total SVD: {((svdResult.R.computeTimeMs + svdResult.G.computeTimeMs + svdResult.B.computeTimeMs) / 1000).toFixed(2)}s
          </span>
        </div>
      )}

      {svdError && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-error/40 bg-error-container/20 p-4 font-body text-sm text-error">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{svdError}</span>
          </div>
          <button
            type="button"
            onClick={onRunSVD}
            className="rounded-full bg-error-container px-3.5 py-1 font-label text-xs font-semibold text-error hover:brightness-110"
          >
            Retry
          </button>
        </div>
      )}

      {!chResult && !isComputing && (
        <div className="space-y-4 rounded-xl border border-outline-variant bg-surface-container-lowest p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-mono text-xs uppercase tracking-wider text-tertiary">
                Ready for Decomposition &bull; Channel {channel}
              </span>
              <h3 className="mt-1 font-display text-base font-semibold text-on-surface">
                Factorize {height} &times; {width} Matrix into A = U &Sigma; V&#x1D40;
              </h3>
            </div>
            <span className="rounded-full border border-primary/30 bg-primary-container/20 px-3 py-1 font-mono text-xs text-primary">
              r = min({height}, {width}) = {Math.min(height, width)}
            </span>
          </div>

          <p className="font-body text-xs leading-relaxed text-on-surface-variant">
            Singular Value Decomposition factors each RGB channel matrix into orthogonal spatial
            bases (<span className="font-mono text-primary">U</span>,{' '}
            <span className="font-mono text-secondary">V&#x1D40;</span>) and descending singular
            values (<span className="font-mono text-tertiary">&Sigma;</span>) inside a Web Worker.
          </p>

          <div className="grid gap-3 font-mono text-xs sm:grid-cols-3">
            <div className="rounded-lg border border-primary/30 bg-surface-container-low p-3">
              <span className="text-primary">Expected U</span>
              <p className="mt-1 text-on-surface">
                {height} &times; {Math.min(height, width)}
              </p>
            </div>
            <div className="rounded-lg border border-tertiary/30 bg-surface-container-low p-3">
              <span className="text-tertiary">Expected &Sigma;</span>
              <p className="mt-1 text-on-surface">
                {Math.min(height, width)} &times; {Math.min(height, width)} (diag)
              </p>
            </div>
            <div className="rounded-lg border border-secondary/30 bg-surface-container-low p-3">
              <span className="text-secondary">Expected V&#x1D40;</span>
              <p className="mt-1 text-on-surface">
                {Math.min(height, width)} &times; {width}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 5-Step Educational & Mathematical Walkthrough */}
      {chResult && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'input', label: 'A. Input Matrix' },
                { id: 'ata', label: 'B. AᵀA Symmetric' },
                { id: 'eigen', label: 'C. Eigenvalues' },
                { id: 'singular', label: 'D. Singular Values' },
                { id: 'factors', label: 'E. U, Σ, Vᵀ & Verify' },
              ] as { id: WalkthroughTab; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-full border px-3.5 py-1.5 font-label text-xs font-medium transition ${
                  activeTab === tab.id
                    ? 'border-primary bg-primary-container/25 text-primary'
                    : 'border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:border-primary/40'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-5">
            {activeTab === 'input' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-semibold text-on-surface">
                    Input Channel Matrix {channel} ({height} &times; {width})
                  </h3>
                  <span className="font-mono text-xs text-tertiary">
                    Top-left {previewRows}&times;{previewCols} preview
                  </span>
                </div>
                <div className="overflow-x-auto rounded-lg border border-outline-variant bg-background p-3">
                  <table className="w-full border-collapse font-mono text-xs">
                    <tbody>
                      {Array.from({ length: previewRows }, (_, r) => (
                        <tr key={r}>
                          {Array.from({ length: previewCols }, (_, c) => (
                            <td key={c} className="p-1.5 text-right text-on-surface-variant">
                              {channelMatrix[r * width + c]}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === 'ata' && (
              <div className="space-y-2">
                <h3 className="font-display text-sm font-semibold text-on-surface">
                  Symmetric Matrix A&#x1D40;A ({width} &times; {width})
                </h3>
                <p className="font-body text-sm leading-relaxed text-on-surface-variant">
                  Transposing <span className="font-mono text-primary">A ({height}&times;{width})</span> gives{' '}
                  <span className="font-mono text-primary">A&#x1D40; ({width}&times;{height})</span>.
                  Their product <span className="font-mono text-tertiary">A&#x1D40;A</span> is always
                  a real symmetric, positive semi-definite matrix, guaranteeing real non-negative
                  eigenvalues and orthogonal eigenvectors.
                </p>
              </div>
            )}

            {activeTab === 'eigen' && (
              <div className="space-y-3">
                <h3 className="font-display text-sm font-semibold text-on-surface">
                  Eigenvalues (&lambda;ᵢ = &sigma;ᵢ&sup2;) &amp; Right Singular Vectors V
                </h3>
                <p className="font-body text-xs text-on-surface-variant">
                  The eigenvectors of <span className="font-mono text-tertiary">A&#x1D40;A</span> form
                  the columns of <span className="font-mono text-secondary">V</span>, and its
                  eigenvalues satisfy <span className="font-mono">&lambda;ᵢ = &sigma;ᵢ&sup2;</span>.
                </p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {Array.from(chResult.S.slice(0, 10)).map((sigma, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-outline-variant bg-surface-container-low p-2 font-mono text-[11px]"
                    >
                      <span className="text-outline">&lambda;_{idx + 1}</span>
                      <p className="font-bold text-primary">{(sigma * sigma).toExponential(2)}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'singular' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-semibold text-on-surface">
                    Singular Values &sigma;ᵢ = &radic;&lambda;ᵢ (Descending, n = {chResult.S.length})
                  </h3>
                  <span className="font-mono text-xs text-tertiary">
                    &sigma;₁ = {chResult.S[0]?.toFixed(2)}
                  </span>
                </div>

                {/* SVG Singular Value Distribution Chart */}
                <div className="rounded-lg border border-outline-variant bg-background p-3">
                  <svg viewBox="0 0 400 100" className="h-28 w-full">
                    {Array.from(chResult.S.slice(0, 50)).map((val, i, arr) => {
                      const maxVal = arr[0] || 1;
                      const barH = Math.max(2, (val / maxVal) * 85);
                      return (
                        <rect
                          key={i}
                          x={i * 8}
                          y={95 - barH}
                          width={6}
                          height={barH}
                          rx={1}
                          fill="#4CD7F6"
                          opacity={0.85}
                        />
                      );
                    })}
                  </svg>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {Array.from(chResult.S.slice(0, 10)).map((sigma, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-outline-variant bg-surface-container-low p-2 font-mono text-[11px]"
                    >
                      <span className="text-outline">&sigma;_{idx + 1}</span>
                      <p className="font-bold text-tertiary">{sigma.toFixed(2)}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'factors' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex gap-2">
                    {(['U', 'S', 'Vt'] as const).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setActiveFactor(f)}
                        className={`rounded-lg border px-3 py-1 font-mono text-xs font-bold ${
                          activeFactor === f
                            ? 'border-primary bg-primary-container/25 text-primary'
                            : 'border-outline-variant bg-surface-container text-on-surface-variant'
                        }`}
                      >
                        {f === 'Vt' ? 'Vᵀ' : f === 'S' ? 'Σ' : 'U'}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5 font-mono text-xs">
                    <CheckCircle2
                      className={`h-4 w-4 ${chResult.verified ? 'text-emerald-400' : 'text-error'}`}
                    />
                    <span className={chResult.verified ? 'text-emerald-400' : 'text-error'}>
                      {chResult.verified
                        ? chResult.rows > 48 || chResult.cols > 48
                          ? 'A ≈ UΣVᵀ Verified (Sampled 48×48 / 32 cols)'
                          : 'A ≈ UΣVᵀ Verified (Full Matrix)'
                        : 'Verification Warning'}
                    </span>
                  </div>
                </div>

                {activeFactor === 'U' &&
                  renderFlatMatrixPreview(chResult.U, chResult.uRows, chResult.uCols, 'U Matrix')}
                {activeFactor === 'Vt' &&
                  renderFlatMatrixPreview(chResult.Vt, chResult.vtRows, chResult.vtCols, 'Vᵀ Matrix')}
                {activeFactor === 'S' && (
                  <div className="rounded-lg border border-outline-variant bg-background p-3 font-mono text-xs text-tertiary">
                    Diagonal &Sigma; ({chResult.S.length} singular values): [
                    {Array.from(chResult.S.slice(0, 6))
                      .map((v) => v.toFixed(2))
                      .join(', ')}
                    , &hellip;]
                  </div>
                )}

                <div className="grid gap-2 font-mono text-[11px] sm:grid-cols-3">
                  <div className="rounded-lg border border-outline-variant bg-surface-container-low p-2.5">
                    <span className="text-outline">||A - UΣVᵀ||_F</span>
                    <p className="text-on-surface">{chResult.reconstructionError.toExponential(3)}</p>
                  </div>
                  <div className="rounded-lg border border-outline-variant bg-surface-container-low p-2.5">
                    <span className="text-outline">||UᵀU - I||_F</span>
                    <p className="text-on-surface">{chResult.orthogonalityErrorU.toExponential(3)}</p>
                  </div>
                  <div className="rounded-lg border border-outline-variant bg-surface-container-low p-2.5">
                    <span className="text-outline">||VᵀV - I||_F</span>
                    <p className="text-on-surface">{chResult.orthogonalityErrorV.toExponential(3)}</p>
                  </div>
                </div>

                <Suspense
                  fallback={
                    <div className="py-6 text-center font-mono text-xs text-outline">
                      Loading 3D SVD Factor View…
                    </div>
                  }
                >
                  <SvdFactors3D channelResult={chResult} channelName={channel} />
                </Suspense>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
