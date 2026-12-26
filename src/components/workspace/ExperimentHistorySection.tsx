import { useEffect, useState } from 'react';
import { Download, FolderOpen, Trash2, GitCompare } from 'lucide-react';
import type { HydratedExperiment } from '../../utils/experimentDb';

interface ExperimentHistorySectionProps {
  experiments: HydratedExperiment[];
  isLoading: boolean;
  storageError: string | null;
  onOpenExperiment: (exp: HydratedExperiment) => void;
  onDeleteExperiment: (id: string) => void;
}

function formatMse(mse: number): string {
  if (mse === 0) return '0.0000';
  if (mse < 0.0001) return mse.toExponential(2);
  return mse.toFixed(4);
}

export function ExperimentHistorySection({
  experiments,
  isLoading,
  storageError,
  onOpenExperiment,
  onDeleteExperiment,
}: ExperimentHistorySectionProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [zoom, setZoom] = useState<number>(1);
  const [focusX, setFocusX] = useState<number>(50);
  const [focusY, setFocusY] = useState<number>(50);
  const [diffMapUrl, setDiffMapUrl] = useState<string | null>(null);
  const [compareIdxA, setCompareIdxA] = useState<number>(0);
  const [compareIdxB, setCompareIdxB] = useState<number>(1);

  const selectedExperiments = experiments.filter((e) => selectedIds.includes(e.id));
  const activeCompareImageId = selectedExperiments[0]?.imageId ?? null;

  const toggleSelect = (exp: HydratedExperiment) => {
    if (selectedIds.includes(exp.id)) {
      setSelectedIds((prev) => prev.filter((id) => id !== exp.id));
      return;
    }
    if (activeCompareImageId && exp.imageId !== activeCompareImageId) {
      return; // Prevent comparing unrelated original images
    }
    setSelectedIds((prev) => [...prev, exp.id]);
  };

  const handleDownload = (exp: HydratedExperiment) => {
    const link = document.createElement('a');
    link.href = exp.reconstructedDataUrl;
    const safeName = exp.name.replace(/[^a-zA-Z0-9_-]+/g, '-') || 'svd-experiment';
    link.download = `${safeName}-rank-${exp.rank}.png`;
    link.click();
  };

  // Determine highest quality (lowest MSE) and greatest storage reduction
  const bestQuality =
    selectedExperiments.length >= 2
      ? selectedExperiments.reduce((a, b) => (a.mse <= b.mse ? a : b))
      : null;
  const bestCompression =
    selectedExperiments.length >= 2
      ? selectedExperiments.reduce((a, b) =>
          a.storageReductionPercent >= b.storageReductionPercent ? a : b
        )
      : null;

  useEffect(() => {
    if (selectedExperiments.length < 2) {
      setDiffMapUrl(null);
      return;
    }
    let cancelled = false;
    const [expA, expB] = selectedExperiments;
    const loadImg = (src: string) =>
      new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('Failed to load image'));
        img.src = src;
      });

    Promise.all([loadImg(expA.reconstructedDataUrl), loadImg(expB.reconstructedDataUrl)])
      .then(([imgA, imgB]) => {
        if (cancelled) return;
        if (imgA.naturalWidth !== imgB.naturalWidth || imgA.naturalHeight !== imgB.naturalHeight) {
          setDiffMapUrl(null);
          return;
        }
        const w = imgA.naturalWidth;
        const h = imgA.naturalHeight;
        const cA = document.createElement('canvas');
        const cB = document.createElement('canvas');
        cA.width = cB.width = w;
        cA.height = cB.height = h;
        const ctxA = cA.getContext('2d');
        const ctxB = cB.getContext('2d');
        if (!ctxA || !ctxB) return;
        ctxA.drawImage(imgA, 0, 0);
        ctxB.drawImage(imgB, 0, 0);
        const dA = ctxA.getImageData(0, 0, w, h).data;
        const dB = ctxB.getImageData(0, 0, w, h).data;
        const out = new Uint8ClampedArray(dA.length);
        for (let i = 0; i < dA.length; i += 4) {
          out[i] = Math.min(255, Math.abs(dA[i] - dB[i]) * 4);
          out[i + 1] = Math.min(255, Math.abs(dA[i + 1] - dB[i + 1]) * 4);
          out[i + 2] = Math.min(255, Math.abs(dA[i + 2] - dB[i + 2]) * 4);
          out[i + 3] = 255;
        }
        ctxA.putImageData(new ImageData(out, w, h), 0, 0);
        setDiffMapUrl(cA.toDataURL('image/png'));
      })
      .catch(() => {
        if (!cancelled) setDiffMapUrl(null);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedExperiments]);

  return (
    <section
      id="experiment-history"
      className="border-t border-outline-variant bg-surface-container-lowest py-10"
    >
      <div className="mx-auto max-w-7xl space-y-6 px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="font-mono text-xs font-bold uppercase tracking-widest text-primary">
              IndexedDB Persistence
            </span>
            <h2 className="mt-1 font-display text-xl font-semibold text-on-surface">
              Experiment History &amp; Multi-Rank Comparison
            </h2>
          </div>
          {selectedIds.length > 0 && (
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="rounded-full border border-outline-variant bg-surface-container-low px-3.5 py-1.5 font-mono text-xs text-on-surface-variant hover:border-primary/50"
            >
              Clear Selection ({selectedIds.length})
            </button>
          )}
        </div>

        {storageError && (
          <div className="rounded-xl border border-error/40 bg-error-container/20 p-4 font-body text-xs text-error">
            {storageError}
          </div>
        )}

        {isLoading ? (
          <p className="font-mono text-xs text-outline">Loading saved experiments…</p>
        ) : experiments.length === 0 ? (
          <div className="rounded-2xl border border-outline-variant bg-surface-container-low p-6 text-center font-body text-sm text-on-surface-variant">
            No saved experiments yet. Complete Stage 09 and click{' '}
            <strong className="text-primary">Save to IndexedDB</strong> to store results.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {experiments.map((exp) => {
              const isSelected = selectedIds.includes(exp.id);
              const isDisabledForCompare =
                Boolean(activeCompareImageId) && exp.imageId !== activeCompareImageId;

              return (
                <div
                  key={exp.id}
                  className={`flex flex-col justify-between rounded-2xl border p-4 transition ${
                    isSelected
                      ? 'border-tertiary bg-surface-container-high'
                      : 'border-outline-variant bg-surface-container-low'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {exp.image?.src && (
                          <img
                            src={exp.image.src}
                            alt={exp.image.name}
                            className="h-10 w-10 shrink-0 rounded-lg border border-outline-variant object-cover"
                          />
                        )}
                        <div className="min-w-0">
                          <h3 className="truncate font-display text-sm font-semibold text-on-surface">
                            {exp.name}
                          </h3>
                          <p className="font-mono text-[11px] text-outline">
                            {new Date(exp.createdAt).toLocaleString()}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full bg-primary-container/25 px-2.5 py-0.5 font-mono text-xs font-bold text-primary">
                        k = {exp.rank}
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl border border-outline-variant bg-surface-container-lowest p-2.5 font-mono text-[11px]">
                      <div>
                        <span className="text-outline">MSE</span>
                        <p className="text-on-surface">{formatMse(exp.mse)}</p>
                      </div>
                      <div>
                        <span className="text-outline">PSNR</span>
                        <p className="text-tertiary">
                          {Number.isFinite(exp.psnr) ? `${exp.psnr.toFixed(1)} dB` : '∞'}
                        </p>
                      </div>
                      <div>
                        <span className="text-outline">Saved</span>
                        <p className="text-on-surface">
                          {exp.storageReductionPercent.toFixed(1)}%
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-outline-variant pt-3">
                    <label
                      className={`inline-flex items-center gap-1.5 font-mono text-[11px] ${
                        isDisabledForCompare
                          ? 'cursor-not-allowed text-outline opacity-50'
                          : 'cursor-pointer text-on-surface-variant'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        disabled={isDisabledForCompare}
                        onChange={() => toggleSelect(exp)}
                        className="accent-[#4CD7F6]"
                      />
                      <span>Compare</span>
                    </label>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onOpenExperiment(exp)}
                        className="rounded-lg border border-outline-variant bg-surface-container p-1.5 text-on-surface-variant hover:border-primary/50 hover:text-primary"
                        title="Open experiment"
                      >
                        <FolderOpen className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownload(exp)}
                        className="rounded-lg border border-outline-variant bg-surface-container p-1.5 text-on-surface-variant hover:border-tertiary/50 hover:text-tertiary"
                        title="Download reconstructed PNG"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </button>
                      {confirmDeleteId === exp.id ? (
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteExperiment(exp.id);
                            setConfirmDeleteId(null);
                            setSelectedIds((prev) => prev.filter((id) => id !== exp.id));
                          }}
                          className="rounded-lg bg-error-container px-2 py-1 font-mono text-[10px] font-bold text-error"
                        >
                          Confirm
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(exp.id)}
                          className="rounded-lg border border-outline-variant bg-surface-container p-1.5 text-on-surface-variant hover:border-error/50 hover:text-error"
                          title="Delete experiment"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Multi-Rank Comparison Panel */}
        {selectedExperiments.length >= 2 && (
          <div className="space-y-4 rounded-2xl border border-tertiary/40 bg-surface-container-low p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <GitCompare className="h-5 w-5 text-tertiary" />
                <h3 className="font-display text-base font-semibold text-on-surface">
                  Multi-Rank Comparison ({selectedExperiments.length} experiments)
                </h3>
              </div>
              <p className="font-body text-xs text-on-surface-variant">
                Higher <span className="font-mono text-tertiary">k</span> preserves more visual
                fidelity (higher PSNR), while lower <span className="font-mono text-primary">k</span>{' '}
                achieves greater theoretical storage reduction.
              </p>
            </div>

            {/* Synchronized Zoom Controls */}
            <div className="flex flex-wrap items-center gap-4 rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-2.5 font-mono text-xs">
              <div className="flex items-center gap-2">
                <span className="text-outline">Zoom:</span>
                {[1, 2, 3, 4].map((z) => (
                  <button
                    key={z}
                    type="button"
                    onClick={() => setZoom(z)}
                    className={`rounded px-2 py-0.5 ${
                      zoom === z
                        ? 'bg-tertiary text-on-tertiary font-bold'
                        : 'bg-surface-container text-on-surface-variant'
                    }`}
                  >
                    {z}x
                  </button>
                ))}
              </div>
              {zoom > 1 && (
                <>
                  <label className="flex items-center gap-2 text-on-surface-variant">
                    <span>X:</span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={focusX}
                      onChange={(e) => setFocusX(Number(e.target.value))}
                      className="w-24 accent-[#4CD7F6]"
                    />
                  </label>
                  <label className="flex items-center gap-2 text-on-surface-variant">
                    <span>Y:</span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={focusY}
                      onChange={(e) => setFocusY(Number(e.target.value))}
                      className="w-24 accent-[#4CD7F6]"
                    />
                  </label>
                </>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {selectedExperiments.map((exp) => (
                <div
                  key={exp.id}
                  className="rounded-xl border border-outline-variant bg-surface-container-lowest p-3.5"
                >
                  <div className="mb-2 flex items-center justify-between font-mono text-xs">
                    <span className="font-bold text-primary">Rank k = {exp.rank}</span>
                    <div className="flex gap-1.5">
                      {bestQuality?.id === exp.id && (
                        <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] text-emerald-300">
                          Best Quality
                        </span>
                      )}
                      {bestCompression?.id === exp.id && (
                        <span className="rounded bg-tertiary-container/30 px-1.5 py-0.5 text-[10px] text-tertiary">
                          Max Reduction
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="aspect-video w-full overflow-hidden rounded-lg bg-background">
                    <img
                      src={exp.reconstructedDataUrl}
                      alt={`Rank ${exp.rank}`}
                      className="h-full w-full object-contain transition-transform duration-150"
                      style={{
                        transform: `scale(${zoom})`,
                        transformOrigin: `${focusX}% ${focusY}%`,
                      }}
                    />
                  </div>
                  <div className="mt-3 space-y-1 font-mono text-[11px] text-on-surface-variant">
                    <div className="flex justify-between">
                      <span>MSE:</span>
                      <span className="text-on-surface">{formatMse(exp.mse)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>PSNR:</span>
                      <span className="text-tertiary">
                        {Number.isFinite(exp.psnr) ? `${exp.psnr.toFixed(2)} dB` : '∞ dB'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Frobenius Error:</span>
                      <span className="text-on-surface">{exp.reconstructionError.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Theoretical Scalars:</span>
                      <span className="text-on-surface">{exp.svdScalars.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Storage Reduction:</span>
                      <span className="text-primary">{exp.storageReductionPercent.toFixed(1)}%</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Visual Fidelity Comparison (4 Panels + 3 Zoomed Crops + Metrics Table) */}
            {(() => {
              const expA = selectedExperiments[compareIdxA] ?? selectedExperiments[0];
              const expB = selectedExperiments[compareIdxB] ?? selectedExperiments[1];
              const origSrc = expA.image?.src || '';
              const hasOriginal = Boolean(origSrc);
              const boxSizePct = 100 / Math.max(1, zoom);
              const boxLeftPct = Math.max(0, Math.min(100 - boxSizePct, focusX - boxSizePct / 2));
              const boxTopPct = Math.max(0, Math.min(100 - boxSizePct, focusY - boxSizePct / 2));
              const higher = expB.rank >= expA.rank ? expB : expA;
              const lower = expB.rank >= expA.rank ? expA : expB;

              return (
                <div className="space-y-4 rounded-xl border border-outline-variant bg-surface-container-lowest p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-display text-sm font-semibold text-on-surface">
                      Visual Fidelity Comparison (k = {expA.rank} vs k = {expB.rank})
                    </span>
                    <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                      <select
                        value={compareIdxA}
                        onChange={(e) => setCompareIdxA(Number(e.target.value))}
                        aria-label="Select Rank A"
                        className="rounded border border-outline-variant bg-surface-container px-2 py-1 text-primary"
                      >
                        {selectedExperiments.map((e, i) => (
                          <option key={e.id} value={i}>
                            Rank A: k={e.rank}
                          </option>
                        ))}
                      </select>
                      <select
                        value={compareIdxB}
                        onChange={(e) => setCompareIdxB(Number(e.target.value))}
                        aria-label="Select Rank B"
                        className="rounded border border-outline-variant bg-surface-container px-2 py-1 text-tertiary"
                      >
                        {selectedExperiments.map((e, i) => (
                          <option key={e.id} value={i}>
                            Rank B: k={e.rank}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => {
                          setZoom(1);
                          setFocusX(50);
                          setFocusY(50);
                        }}
                        className="rounded border border-outline-variant bg-surface-container px-2.5 py-1 text-[11px] text-on-surface-variant hover:border-tertiary/50 hover:text-tertiary"
                      >
                        Reset Selection
                      </button>
                    </div>
                  </div>

                  {/* Top Row: 4 Equal Panels */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {[
                      { title: `Original (${expA.image?.dimensions ?? 'Reference'})`, src: origSrc, showBox: true },
                      { title: `Reconstructed (k = ${expA.rank})`, src: expA.reconstructedDataUrl, showBox: true },
                      { title: `Reconstructed (k = ${expB.rank})`, src: expB.reconstructedDataUrl, showBox: true },
                      ...(diffMapUrl
                        ? [{ title: `Error Map (|k=${expA.rank} − k=${expB.rank}|)`, src: diffMapUrl, showBox: false }]
                        : []),
                    ].map((panel) => (
                      <div
                        key={panel.title}
                        className="overflow-hidden rounded-xl border border-primary/30 bg-background"
                      >
                        <div className="bg-primary-container/25 px-3 py-1.5 text-center font-display text-xs font-semibold text-on-surface">
                          {panel.title}
                        </div>
                        <div className="relative aspect-video w-full bg-background">
                          {panel.src ? (
                            <img src={panel.src} alt={panel.title} className="h-full w-full object-contain" />
                          ) : (
                            <div className="flex h-full items-center justify-center p-3 text-center font-mono text-[10px] text-outline">
                              Original image unavailable. Re-save experiment to restore.
                            </div>
                          )}
                          {panel.showBox && zoom > 1 && (
                            <div
                              className="pointer-events-none absolute border-2 border-tertiary"
                              style={{
                                left: `${boxLeftPct}%`,
                                top: `${boxTopPct}%`,
                                width: `${boxSizePct}%`,
                                height: `${boxSizePct}%`,
                              }}
                            />
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Bottom Row: 3 Zoomed Crops + Metrics Table */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {[
                      { label: `Original (Zoom ${zoom}×)`, src: origSrc },
                      { label: `k = ${expA.rank} (Zoom ${zoom}×)`, src: expA.reconstructedDataUrl },
                      { label: `k = ${expB.rank} (Zoom ${zoom}×)`, src: expB.reconstructedDataUrl },
                    ].map((crop) => (
                      <div
                        key={crop.label}
                        className="relative aspect-square overflow-hidden rounded-xl border border-tertiary/40 bg-background"
                      >
                        {crop.src ? (
                          <img
                            src={crop.src}
                            alt={crop.label}
                            className="h-full w-full object-cover"
                            style={{
                              transform: `scale(${zoom})`,
                              transformOrigin: `${focusX}% ${focusY}%`,
                            }}
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center p-3 text-center font-mono text-[10px] text-outline">
                            {hasOriginal ? 'Loading…' : 'Re-save experiment to restore original'}
                          </div>
                        )}
                        <span className="absolute bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-background/85 px-3 py-0.5 font-mono text-[11px] font-semibold text-on-surface">
                          {crop.label}
                        </span>
                      </div>
                    ))}

                    <div className="flex flex-col justify-center rounded-xl border border-outline-variant bg-surface-container-low p-3 font-mono text-xs">
                      <table className="w-full border-collapse">
                        <thead>
                          <tr className="border-b border-outline-variant text-left text-on-surface">
                            <th className="py-1.5 pr-2">Metric</th>
                            <th className="py-1.5 pr-2 text-primary">k = {expA.rank}</th>
                            <th className="py-1.5 text-tertiary">k = {expB.rank}</th>
                          </tr>
                        </thead>
                        <tbody className="text-[11px] text-on-surface-variant">
                          <tr className="border-b border-outline-variant/40">
                            <td className="py-1.5 pr-2">MSE</td>
                            <td className="py-1.5 pr-2">{formatMse(expA.mse)}</td>
                            <td className="py-1.5">{formatMse(expB.mse)}</td>
                          </tr>
                          <tr className="border-b border-outline-variant/40">
                            <td className="py-1.5 pr-2">PSNR</td>
                            <td className="py-1.5 pr-2">
                              {Number.isFinite(expA.psnr) ? `${expA.psnr.toFixed(2)} dB` : '∞ dB'}
                            </td>
                            <td className="py-1.5">
                              {Number.isFinite(expB.psnr) ? `${expB.psnr.toFixed(2)} dB` : '∞ dB'}
                            </td>
                          </tr>
                          <tr className="border-b border-outline-variant/40">
                            <td className="py-1.5 pr-2">Frobenius</td>
                            <td className="py-1.5 pr-2">{expA.reconstructionError.toFixed(2)}</td>
                            <td className="py-1.5">{expB.reconstructionError.toFixed(2)}</td>
                          </tr>
                          <tr className="border-b border-outline-variant/40">
                            <td className="py-1.5 pr-2">Scalars</td>
                            <td className="py-1.5 pr-2">{expA.svdScalars.toLocaleString()}</td>
                            <td className="py-1.5">{expB.svdScalars.toLocaleString()}</td>
                          </tr>
                          <tr>
                            <td className="py-1.5 pr-2">Reduction</td>
                            <td className="py-1.5 pr-2">{expA.storageReductionPercent.toFixed(1)}%</td>
                            <td className="py-1.5">{expB.storageReductionPercent.toFixed(1)}%</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="rounded-xl border border-primary/30 bg-surface-container-low px-4 py-3 font-body text-xs leading-relaxed text-on-surface-variant">
                    <strong className="text-tertiary">Observation:</strong> Comparing{' '}
                    <span className="font-mono text-on-surface">k = {lower.rank}</span> (MSE{' '}
                    <span className="font-mono">{formatMse(lower.mse)}</span>) against{' '}
                    <span className="font-mono text-on-surface">k = {higher.rank}</span> (MSE{' '}
                    <span className="font-mono">{formatMse(higher.mse)}</span>) shows that retaining
                    more singular components lowers reconstruction error and improves PSNR, while
                    increasing theoretical scalar storage from{' '}
                    <span className="font-mono">{lower.svdScalars.toLocaleString()}</span> to{' '}
                    <span className="font-mono">{higher.svdScalars.toLocaleString()}</span>.
                  </div>
                </div>
              );
            })()}

            {/* Difference Map & Rank vs Quality Graph */}
            <div className="grid gap-4 md:grid-cols-2">
              {diffMapUrl && (
                <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-3.5">
                  <div className="mb-2 flex items-center justify-between font-mono text-[11px]">
                    <span className="text-tertiary">
                      Difference Map: |k={selectedExperiments[0].rank} &minus; k={selectedExperiments[1].rank}| &times; 4
                    </span>
                    <span className="text-outline">Dark = 0 &bull; Bright = higher diff</span>
                  </div>
                  <img
                    src={diffMapUrl}
                    alt="Pixel-wise absolute difference map"
                    className="aspect-video w-full rounded-lg bg-background object-contain"
                  />
                </div>
              )}

              <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-3.5">
                <div className="mb-2 flex items-center justify-between font-mono text-[11px]">
                  <span className="text-primary">Rank k vs. PSNR (dB)</span>
                  <span className="text-outline">Actual stored experiments</span>
                </div>
                {(() => {
                  const sorted = [...selectedExperiments].sort((a, b) => a.rank - b.rank);
                  const maxK = sorted[sorted.length - 1]?.rank || 1;
                  const psnrs = sorted.map((e) => (Number.isFinite(e.psnr) ? e.psnr : 100));
                  const maxP = Math.max(...psnrs, 1);
                  const minP = Math.min(...psnrs);
                  const rangeP = maxP - minP || 1;
                  const pts = sorted
                    .map((e, i) => {
                      const x = 15 + (e.rank / maxK) * 270;
                      const y = 85 - ((psnrs[i] - minP) / rangeP) * 65;
                      return `${x.toFixed(1)},${y.toFixed(1)}`;
                    })
                    .join(' ');
                  return (
                    <svg viewBox="0 0 300 100" className="h-36 w-full rounded bg-background">
                      <polyline fill="none" stroke="#4CD7F6" strokeWidth={2} points={pts} />
                      {sorted.map((e, i) => {
                        const x = 15 + (e.rank / maxK) * 270;
                        const y = 85 - ((psnrs[i] - minP) / rangeP) * 65;
                        return <circle key={e.id} cx={x} cy={y} r={3.5} fill="#D2BBFF" />;
                      })}
                    </svg>
                  );
                })()}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
