import { useMemo, useState } from 'react';
import { Check, Download, FileJson, Save } from 'lucide-react';
import type { ImageAsset } from './InputPanel';
import type { ExtractedImageData } from '../../utils/imageProcessing';
import type { RGBLowRankResult } from '../../utils/lowRankApproximation';
import { reconstructRGBImage } from '../../utils/imageReconstruction';
import { computeFullAnalysis } from '../../utils/mathematicalAnalysis';
import {
  buildImageId,
  saveExperimentToDb,
  type SavedExperiment,
} from '../../utils/experimentDb';

interface FinalResultStageProps {
  selectedImage: ImageAsset;
  extractedData: ExtractedImageData;
  lowRankResult: RGBLowRankResult;
  onExperimentSaved: () => void;
}

export function FinalResultStage({
  selectedImage,
  extractedData,
  lowRankResult,
  onExperimentSaved,
}: FinalResultStageProps) {
  const [experimentName, setExperimentName] = useState<string>(
    `${selectedImage.name.replace(/\.[^/.]+$/, '')} (k=${lowRankResult.rankUsed})`
  );
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [compareMode, setCompareMode] = useState<'side-by-side' | 'slider'>('side-by-side');
  const [splitPercent, setSplitPercent] = useState<number>(50);
  const [pixelated, setPixelated] = useState<boolean>(false);

  const reconstructed = useMemo(
    () => reconstructRGBImage(lowRankResult, extractedData.rgbaData),
    [lowRankResult, extractedData.rgbaData]
  );

  const analysis = useMemo(
    () => computeFullAnalysis(extractedData, lowRankResult),
    [extractedData, lowRankResult]
  );

  const avgFrob =
    (analysis.R.frobeniusError +
      analysis.G.frobeniusError +
      analysis.B.frobeniusError) /
    3;
  const avgRel =
    (analysis.R.relativeError +
      analysis.G.relativeError +
      analysis.B.relativeError) /
    3;

  const sanitizeFilename = (name: string) =>
    name.trim().replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-|-$/g, '') || 'svd-experiment';

  const handleSave = async () => {
    setIsSaving(true);
    setSaveError(null);
    setSaveSuccess(false);
    try {
      const imageId = buildImageId(
        selectedImage.name,
        selectedImage.dimensions,
        selectedImage.fileSize
      );
      const record: SavedExperiment = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        imageId,
        name: experimentName.trim() || `Experiment k=${lowRankResult.rankUsed}`,
        rank: lowRankResult.rankUsed,
        reconstructedDataUrl: reconstructed.reconstructedDataUrl,
        reconstructionError: avgFrob,
        relativeError: avgRel,
        mse: analysis.overallMse,
        psnr: analysis.overallPsnr,
        originalScalars: analysis.storage.originalScalars,
        svdScalars: analysis.storage.svdScalars,
        storageReductionPercent: analysis.storage.reductionPercent,
        createdAt: new Date().toISOString(),
      };

      let imageBlob: Blob | undefined;
      try {
        const res = await fetch(selectedImage.src);
        imageBlob = await res.blob();
      } catch {
        imageBlob = undefined;
      }

      await saveExperimentToDb(
        {
          id: imageId,
          name: selectedImage.name,
          src: selectedImage.src,
          blob: imageBlob,
          mimeType: imageBlob?.type,
          dimensions: selectedImage.dimensions,
          fileSize: selectedImage.fileSize,
        },
        record
      );
      setSaveSuccess(true);
      onExperimentSaved();
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : 'Failed to save experiment.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleDownloadPng = () => {
    const link = document.createElement('a');
    link.href = reconstructed.reconstructedDataUrl;
    link.download = `${sanitizeFilename(experimentName)}-rank-${lowRankResult.rankUsed}.png`;
    link.click();
  };

  const handleExportSummary = () => {
    const summary = {
      experimentName: experimentName.trim(),
      originalImage: selectedImage.name,
      dimensions: selectedImage.dimensions,
      rank: lowRankResult.rankUsed,
      metrics: {
        meanFrobeniusError: avgFrob,
        meanRelativeError: avgRel,
        overallMse: analysis.overallMse,
        overallPsnrDb: Number.isFinite(analysis.overallPsnr)
          ? analysis.overallPsnr
          : 'Infinity',
        theoreticalOriginalScalars: analysis.storage.originalScalars,
        theoreticalSvdScalars: analysis.storage.svdScalars,
        theoreticalStorageReductionPercent: analysis.storage.reductionPercent,
        compressionRatio: analysis.storage.compressionRatio,
      },
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(summary, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${sanitizeFilename(experimentName)}-rank-${lowRankResult.rankUsed}-summary.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-xs text-on-surface-variant">
          Original: {selectedImage.dimensions} &bull; Reconstructed: {reconstructed.width} &times; {reconstructed.height} px &bull;{' '}
          <strong className="text-tertiary">Rank k = {lowRankResult.rankUsed}</strong>
        </span>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setPixelated((p) => !p)}
            className={`rounded-full border px-3 py-1 font-mono text-[11px] ${
              pixelated
                ? 'border-primary bg-primary-container/25 text-primary'
                : 'border-outline-variant bg-surface-container text-on-surface-variant'
            }`}
          >
            {pixelated ? 'Pixelated: ON' : 'Pixelated: OFF'}
          </button>
          <button
            type="button"
            onClick={() => setCompareMode('side-by-side')}
            className={`rounded-full border px-3 py-1 font-mono text-[11px] ${
              compareMode === 'side-by-side'
                ? 'border-tertiary bg-tertiary-container/25 text-tertiary'
                : 'border-outline-variant bg-surface-container text-on-surface-variant'
            }`}
          >
            Side-by-Side
          </button>
          <button
            type="button"
            onClick={() => setCompareMode('slider')}
            className={`rounded-full border px-3 py-1 font-mono text-[11px] ${
              compareMode === 'slider'
                ? 'border-tertiary bg-tertiary-container/25 text-tertiary'
                : 'border-outline-variant bg-surface-container text-on-surface-variant'
            }`}
          >
            Split Slider
          </button>
        </div>
      </div>

      {compareMode === 'slider' ? (
        <div className="space-y-3 rounded-xl border border-tertiary/40 bg-surface-container-lowest p-4">
          <div className="relative mx-auto aspect-video max-w-2xl overflow-hidden rounded-lg border border-outline-variant bg-background">
            <img
              src={reconstructed.reconstructedDataUrl}
              alt={`Reconstructed at rank ${lowRankResult.rankUsed}`}
              className="h-full w-full object-contain"
            />
            <div
              className="absolute inset-0 overflow-hidden"
              style={{ clipPath: `inset(0 ${100 - splitPercent}% 0 0)` }}
            >
              <img
                src={extractedData.processedDataUrl}
                alt={`Processing reference (${extractedData.width}×${extractedData.height})`}
                className="h-full w-full object-contain"
              />
            </div>
            <div
              className="pointer-events-none absolute bottom-0 top-0 w-0.5 bg-tertiary"
              style={{ left: `${splitPercent}%` }}
            />
          </div>
          <div className="mx-auto flex max-w-2xl items-center gap-3">
            <span className="font-mono text-[11px] text-on-surface-variant">
              Processing ({extractedData.width}&times;{extractedData.height})
            </span>
            <input
              type="range"
              min={0}
              max={100}
              value={splitPercent}
              onChange={(e) => setSplitPercent(Number(e.target.value))}
              className="w-full accent-[#4CD7F6]"
              aria-label="Comparison split slider"
            />
            <span className="font-mono text-[11px] text-tertiary">Rank k={lowRankResult.rankUsed}</span>
          </div>
        </div>
      ) : (
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-3.5">
          <span className="font-mono text-[11px] text-on-surface-variant">
            1. Original Uploaded ({selectedImage.dimensions})
          </span>
          <img
            src={selectedImage.src}
            alt={selectedImage.name}
            className="mt-2 aspect-video w-full rounded-lg bg-background object-contain"
          />
        </div>

        <div className="rounded-xl border border-primary/30 bg-surface-container-lowest p-3.5">
          <span className="font-mono text-[11px] text-primary">
            2. Processing Reference ({extractedData.width} &times; {extractedData.height})
          </span>
          <img
            src={extractedData.processedDataUrl}
            alt={`Processing reference (${extractedData.width}×${extractedData.height})`}
            className="mt-2 aspect-video w-full rounded-lg bg-background object-contain"
          />
        </div>

        <div className="rounded-xl border border-tertiary/40 bg-surface-container-lowest p-3.5">
          <div className="flex items-center justify-between font-mono text-[11px]">
            <span className="text-tertiary">
              3. SVD Reconstructed (k = {lowRankResult.rankUsed})
            </span>
            <span className="text-outline">
              MSE: {analysis.overallMse.toFixed(4)} &bull; PSNR:{' '}
              {Number.isFinite(analysis.overallPsnr) ? `${analysis.overallPsnr.toFixed(2)} dB` : '∞ dB'}
            </span>
          </div>
          <img
            src={reconstructed.reconstructedDataUrl}
            alt={`Reconstructed at rank ${lowRankResult.rankUsed}`}
            className="mt-2 aspect-video w-full rounded-lg bg-background object-contain"
            style={{ imageRendering: pixelated ? 'pixelated' : 'auto' }}
          />
        </div>
      </div>
      )}

      <p className="rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-2.5 font-body text-xs text-on-surface-variant">
        PSNR and MSE are computed against the{' '}
        <span className="font-mono text-primary">
          {extractedData.width} &times; {extractedData.height}
        </span>{' '}
        Processing Reference. Infinite PSNR at full rank (k = {lowRankResult.maxRank}) means zero
        SVD error against the processing reference, not recovery of downsampled original pixels.
      </p>

      {/* Save, Download & Export Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-outline-variant bg-surface-container-lowest p-4">
        <div className="flex flex-1 items-center gap-3 min-w-[220px]">
          <label htmlFor="exp-name-input" className="font-mono text-xs text-outline whitespace-nowrap">
            Name:
          </label>
          <input
            id="exp-name-input"
            type="text"
            value={experimentName}
            onChange={(e) => {
              setExperimentName(e.target.value);
              setSaveSuccess(false);
            }}
            className="w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-1.5 font-body text-xs text-on-surface focus:border-tertiary focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="inline-flex items-center gap-1.5 rounded-full bg-primary-container px-4 py-2 font-label text-xs font-semibold text-on-primary-container transition hover:brightness-110 disabled:opacity-50"
          >
            {saveSuccess ? <Check className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
            <span>{isSaving ? 'Saving…' : saveSuccess ? 'Saved' : 'Save to IndexedDB'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadPng}
            className="inline-flex items-center gap-1.5 rounded-full border border-tertiary/40 bg-tertiary-container/20 px-4 py-2 font-label text-xs font-semibold text-tertiary transition hover:brightness-110"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download PNG</span>
          </button>

          <button
            type="button"
            onClick={handleExportSummary}
            className="inline-flex items-center gap-1.5 rounded-full border border-outline-variant bg-surface-container px-4 py-2 font-label text-xs font-semibold text-on-surface transition hover:border-primary/50"
          >
            <FileJson className="h-3.5 w-3.5" />
            <span>Export JSON</span>
          </button>
        </div>
      </div>

      {saveError && (
        <p className="font-body text-xs text-error">{saveError}</p>
      )}
    </div>
  );
}
