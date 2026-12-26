import { useMemo, useState } from 'react';
import type { ExtractedImageData } from '../../utils/imageProcessing';
import type { RGBSVDResult } from '../../types/svd';
import { computeRGBLowRank } from '../../utils/lowRankApproximation';
import { reconstructRGBImage } from '../../utils/imageReconstruction';
import { computeFullAnalysis } from '../../utils/mathematicalAnalysis';

interface VisualFidelityComparisonProps {
  extractedData: ExtractedImageData;
  svdResult: RGBSVDResult;
  currentRank: number;
}

export function VisualFidelityComparison({
  extractedData,
  svdResult,
  currentRank,
}: VisualFidelityComparisonProps) {
  const maxRank = svdResult.R.S.length;
  const [rankA, setRankA] = useState<number>(() => Math.min(100, maxRank));
  const [rankB, setRankB] = useState<number>(() =>
    maxRank >= 199 ? 199 : currentRank !== Math.min(100, maxRank) ? currentRank : maxRank
  );
  const [zoom, setZoom] = useState<number>(4);
  const [regionX, setRegionX] = useState<number>(50);
  const [regionY, setRegionY] = useState<number>(50);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [customBox, setCustomBox] = useState<{
    left: number;
    top: number;
    size: number;
  } | null>(null);

  const validA = Math.max(1, Math.min(rankA, maxRank));
  const validB = Math.max(1, Math.min(rankB, maxRank));

  const dataA = useMemo(() => {
    const lr = computeRGBLowRank(svdResult, validA);
    const recon = reconstructRGBImage(lr, extractedData.rgbaData);
    const analysis = computeFullAnalysis(extractedData, lr);
    const frob =
      (analysis.R.frobeniusError +
        analysis.G.frobeniusError +
        analysis.B.frobeniusError) /
      3;
    return { recon, analysis, frob };
  }, [svdResult, validA, extractedData]);

  const dataB = useMemo(() => {
    const lr = computeRGBLowRank(svdResult, validB);
    const recon = reconstructRGBImage(lr, extractedData.rgbaData);
    const analysis = computeFullAnalysis(extractedData, lr);
    const frob =
      (analysis.R.frobeniusError +
        analysis.G.frobeniusError +
        analysis.B.frobeniusError) /
      3;
    return { recon, analysis, frob };
  }, [svdResult, validB, extractedData]);

  const boxSizePct = customBox ? customBox.size : 100 / zoom;
  const boxLeftPct = customBox
    ? customBox.left
    : Math.max(0, Math.min(100 - boxSizePct, regionX - boxSizePct / 2));
  const boxTopPct = customBox
    ? customBox.top
    : Math.max(0, Math.min(100 - boxSizePct, regionY - boxSizePct / 2));
  const effectiveZoom = Math.max(1, Math.min(8, 100 / boxSizePct));
  const cropOriginX = boxLeftPct + boxSizePct / 2;
  const cropOriginY = boxTopPct + boxSizePct / 2;

  const getRelCoords = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    return { x, y };
  };

  const higherRank = validB >= validA ? validB : validA;
  const lowerRank = validB >= validA ? validA : validB;
  const higherData = validB >= validA ? dataB : dataA;
  const lowerData = validB >= validA ? dataA : dataB;

  return (
    <div className="space-y-4 rounded-2xl border border-outline-variant bg-surface-container-low p-4 sm:p-5">
      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant pb-3">
        <span className="font-display text-sm font-semibold text-on-surface">
          Visual Fidelity Comparison ({extractedData.width} &times; {extractedData.height})
        </span>
        <div className="flex flex-wrap items-center gap-3 font-mono text-xs">
          <label className="flex items-center gap-1.5 text-on-surface-variant">
            <span>Rank A:</span>
            <input
              type="number"
              min={1}
              max={maxRank}
              value={validA}
              onChange={(e) => setRankA(Number(e.target.value) || 1)}
              className="w-16 rounded border border-outline-variant bg-surface-container-lowest px-2 py-1 text-primary"
            />
          </label>
          <label className="flex items-center gap-1.5 text-on-surface-variant">
            <span>Rank B:</span>
            <input
              type="number"
              min={1}
              max={maxRank}
              value={validB}
              onChange={(e) => setRankB(Number(e.target.value) || 1)}
              className="w-16 rounded border border-outline-variant bg-surface-container-lowest px-2 py-1 text-tertiary"
            />
          </label>
          <div className="flex items-center gap-1">
            {[1, 2, 3, 4].map((z) => (
              <button
                key={z}
                type="button"
                onClick={() => {
                  setZoom(z);
                  setCustomBox(null);
                }}
                className={`rounded px-2 py-0.5 ${
                  !customBox && zoom === z
                    ? 'bg-tertiary text-on-tertiary font-bold'
                    : 'bg-surface-container text-on-surface-variant'
                }`}
              >
                {z}x
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              setZoom(4);
              setRegionX(50);
              setRegionY(50);
              setCustomBox(null);
            }}
            className="rounded border border-outline-variant bg-surface-container px-2 py-0.5 text-[11px] text-on-surface-variant hover:border-tertiary/50 hover:text-tertiary"
          >
            Reset Selection
          </button>
          <label className="flex items-center gap-1 text-outline">
            <span>X</span>
            <input
              type="range"
              min={0}
              max={100}
              value={regionX}
              onChange={(e) => setRegionX(Number(e.target.value))}
              className="w-16 accent-[#4CD7F6]"
            />
          </label>
          <label className="flex items-center gap-1 text-outline">
            <span>Y</span>
            <input
              type="range"
              min={0}
              max={100}
              value={regionY}
              onChange={(e) => setRegionY(Number(e.target.value))}
              className="w-16 accent-[#4CD7F6]"
            />
          </label>
        </div>
      </div>

      {/* Top Row: 4 Equal Panels */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            title: `Original (${extractedData.width} × ${extractedData.height})`,
            src: extractedData.processedDataUrl,
            showBox: true,
          },
          {
            title: `Reconstructed (k = ${validA})`,
            src: dataA.recon.reconstructedDataUrl,
            showBox: true,
          },
          {
            title: `Reconstructed (k = ${validB})`,
            src: dataB.recon.reconstructedDataUrl,
            showBox: true,
          },
          {
            title: `Error Map (|Original − k=${validA}|)`,
            src: dataA.recon.residualDataUrl,
            showBox: false,
          },
        ].map((panel, idx) => (
          <div
            key={panel.title}
            className="overflow-hidden rounded-xl border border-primary/30 bg-surface-container-lowest"
          >
            <div className="bg-primary-container/25 px-3 py-1.5 text-center font-display text-xs font-semibold text-on-surface">
              {panel.title}
            </div>
            <div
              className={`relative aspect-video w-full bg-background ${
                idx === 0 ? 'cursor-crosshair touch-none select-none' : ''
              }`}
              onPointerDown={
                idx === 0
                  ? (e) => {
                      e.currentTarget.setPointerCapture(e.pointerId);
                      const pt = getRelCoords(e);
                      setDragStart(pt);
                    }
                  : undefined
              }
              onPointerMove={
                idx === 0
                  ? (e) => {
                      if (!dragStart) return;
                      const pt = getRelCoords(e);
                      const left = Math.min(dragStart.x, pt.x);
                      const top = Math.min(dragStart.y, pt.y);
                      const size = Math.max(8, Math.max(Math.abs(pt.x - dragStart.x), Math.abs(pt.y - dragStart.y)));
                      setCustomBox({
                        left: Math.min(100 - size, left),
                        top: Math.min(100 - size, top),
                        size: Math.min(100, size),
                      });
                      setRegionX(left + size / 2);
                      setRegionY(top + size / 2);
                    }
                  : undefined
              }
              onPointerUp={idx === 0 ? () => setDragStart(null) : undefined}
            >
              <img
                src={panel.src}
                alt={panel.title}
                className="pointer-events-none h-full w-full object-contain"
              />
              {panel.showBox && effectiveZoom > 1 && (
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
          { label: `Original (Zoom ${effectiveZoom.toFixed(1)}×)`, src: extractedData.processedDataUrl },
          { label: `k = ${validA} (Zoom ${effectiveZoom.toFixed(1)}×)`, src: dataA.recon.reconstructedDataUrl },
          { label: `k = ${validB} (Zoom ${effectiveZoom.toFixed(1)}×)`, src: dataB.recon.reconstructedDataUrl },
        ].map((crop) => (
          <div
            key={crop.label}
            className="relative aspect-square overflow-hidden rounded-xl border border-tertiary/40 bg-background"
          >
            <img
              src={crop.src}
              alt={crop.label}
              className="h-full w-full object-cover"
              style={{
                transform: `scale(${effectiveZoom})`,
                transformOrigin: `${cropOriginX}% ${cropOriginY}%`,
              }}
            />
            <span className="absolute bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-background/85 px-3 py-0.5 font-mono text-[11px] font-semibold text-on-surface">
              {crop.label}
            </span>
          </div>
        ))}

        {/* Metrics Comparison Table */}
        <div className="flex flex-col justify-center rounded-xl border border-outline-variant bg-surface-container-lowest p-3 font-mono text-xs">
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b border-outline-variant text-left text-on-surface">
                <th className="py-1.5 pr-2">Metric</th>
                <th className="py-1.5 pr-2 text-primary">k = {validA}</th>
                <th className="py-1.5 text-tertiary">k = {validB}</th>
              </tr>
            </thead>
            <tbody className="text-[11px] text-on-surface-variant">
              <tr className="border-b border-outline-variant/40">
                <td className="py-1.5 pr-2">MSE</td>
                <td className="py-1.5 pr-2">{dataA.analysis.overallMse.toFixed(4)}</td>
                <td className="py-1.5">{dataB.analysis.overallMse.toFixed(4)}</td>
              </tr>
              <tr className="border-b border-outline-variant/40">
                <td className="py-1.5 pr-2">PSNR</td>
                <td className="py-1.5 pr-2">
                  {Number.isFinite(dataA.analysis.overallPsnr)
                    ? `${dataA.analysis.overallPsnr.toFixed(2)} dB`
                    : '∞ dB'}
                </td>
                <td className="py-1.5">
                  {Number.isFinite(dataB.analysis.overallPsnr)
                    ? `${dataB.analysis.overallPsnr.toFixed(2)} dB`
                    : '∞ dB'}
                </td>
              </tr>
              <tr className="border-b border-outline-variant/40">
                <td className="py-1.5 pr-2">Frobenius</td>
                <td className="py-1.5 pr-2">{dataA.frob.toFixed(2)}</td>
                <td className="py-1.5">{dataB.frob.toFixed(2)}</td>
              </tr>
              <tr className="border-b border-outline-variant/40">
                <td className="py-1.5 pr-2">Scalars</td>
                <td className="py-1.5 pr-2">
                  {dataA.analysis.storage.svdScalars.toLocaleString()}
                </td>
                <td className="py-1.5">
                  {dataB.analysis.storage.svdScalars.toLocaleString()}
                </td>
              </tr>
              <tr>
                <td className="py-1.5 pr-2">Reduction</td>
                <td className="py-1.5 pr-2">
                  {dataA.analysis.storage.reductionPercent.toFixed(1)}%
                </td>
                <td className="py-1.5">
                  {dataB.analysis.storage.reductionPercent.toFixed(1)}%
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Dynamic Observation */}
      <div className="rounded-xl border border-primary/30 bg-surface-container-lowest px-4 py-3 font-body text-xs leading-relaxed text-on-surface-variant">
        <strong className="text-tertiary">Observation:</strong> Comparing{' '}
        <span className="font-mono text-on-surface">k = {lowerRank}</span> (MSE{' '}
        <span className="font-mono">{lowerData.analysis.overallMse.toFixed(4)}</span>) against{' '}
        <span className="font-mono text-on-surface">k = {higherRank}</span> (MSE{' '}
        <span className="font-mono">{higherData.analysis.overallMse.toFixed(4)}</span>) shows
        that retaining more singular components reduces reconstruction error and improves PSNR,
        while increasing theoretical scalar storage from{' '}
        <span className="font-mono">
          {lowerData.analysis.storage.svdScalars.toLocaleString()}
        </span>{' '}
        to{' '}
        <span className="font-mono">
          {higherData.analysis.storage.svdScalars.toLocaleString()}
        </span>
        .
      </div>
    </div>
  );
}
