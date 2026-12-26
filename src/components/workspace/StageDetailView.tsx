import { ArrowLeft, Cpu, Play, SlidersHorizontal } from 'lucide-react';
import { WORKFLOW_STAGES } from '../../constants/workflow';
import type { ImageAsset } from './InputPanel';
import type { ExtractedImageData, PixelCoordinate } from '../../utils/imageProcessing';
import type { RGBSVDResult } from '../../types/svd';
import { PixelExtractionStage } from './PixelExtractionStage';
import { MatrixFormationStage } from './MatrixFormationStage';
import { SvdDecompositionStage } from './SvdDecompositionStage';
import { RankSelectionStage } from './RankSelectionStage';
import { LowRankApproximationStage } from './LowRankApproximationStage';
import { ImageReconstructionStage } from './ImageReconstructionStage';
import { MathematicalAnalysisStage } from './MathematicalAnalysisStage';
import { FinalResultStage } from './FinalResultStage';
import type { RGBLowRankResult } from '../../utils/lowRankApproximation';

interface StageDetailViewProps {
  activeStageIndex: number;
  selectedImage: ImageAsset;
  extractedData: ExtractedImageData | null;
  isExtracting: boolean;
  extractionError: string | null;
  selectedPixel: PixelCoordinate;
  onSelectPixel: (coord: PixelCoordinate) => void;
  svdResult: RGBSVDResult | null;
  isComputingSVD: boolean;
  svdProgress: { channel: string; percent: number } | null;
  svdError: string | null;
  onRunSVD: () => void;
  onCancelSVD: () => void;
  lowRankResult: RGBLowRankResult | null;
  onExperimentSaved: () => void;
  onContinueFromRank: () => void;
  rank: number | null;
  onRankChange: (rank: number) => void;
  onPrevStage: () => void;
}

export function StageDetailView({
  activeStageIndex,
  selectedImage,
  extractedData,
  isExtracting,
  extractionError,
  selectedPixel,
  onSelectPixel,
  svdResult,
  isComputingSVD,
  svdProgress,
  svdError,
  onRunSVD,
  onCancelSVD,
  lowRankResult,
  onExperimentSaved,
  onContinueFromRank,
  rank,
  onRankChange,
  onPrevStage,
}: StageDetailViewProps) {
  const stage = WORKFLOW_STAGES[activeStageIndex];
  const isFirst = activeStageIndex === 0;

  return (
    <div className="rounded-2xl border border-outline-variant bg-surface-container-low p-6">
      {/* Stage Header & Prev/Next Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-outline-variant pb-4">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-tertiary text-on-tertiary font-mono text-sm font-bold">
            {String(stage.stepNumber).padStart(2, '0')}
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display text-xl font-semibold text-on-surface">
                {stage.title}
              </h2>
              {stage.mathNotation && (
                <span className="rounded-full border border-primary/30 bg-primary-container/20 px-2.5 py-0.5 font-mono text-xs text-primary">
                  {stage.mathNotation}
                </span>
              )}
            </div>
            <p className="font-body text-sm text-on-surface-variant">
              {stage.description}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onPrevStage}
            disabled={isFirst}
            className="inline-flex items-center gap-1.5 rounded-full border border-outline-variant bg-surface-container px-4 py-2 font-label text-xs font-semibold text-on-surface transition hover:border-primary/50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Previous</span>
          </button>
          {stage.id === 'rank-selection' && svdResult && (
            <button
              type="button"
              onClick={onContinueFromRank}
              disabled={rank === null}
              className="inline-flex items-center gap-1.5 rounded-full bg-primary-container px-4 py-2 font-label text-xs font-semibold text-on-primary-container transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Play className="h-3.5 w-3.5" />
              <span>Continue</span>
            </button>
          )}
        </div>
      </div>

      {/* Stage-Specific Body (Strictly 1 stage at a time) */}
      {stage.id === 'pixel-extraction' ? (
        <div className="mt-6">
          {isExtracting ? (
            <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-8 text-center font-mono text-xs text-tertiary">
              Extracting RGBA pixel data via HTML5 Canvas...
            </div>
          ) : extractionError ? (
            <div className="rounded-xl border border-error/40 bg-error-container/20 p-6 text-center font-body text-sm text-error">
              {extractionError}
            </div>
          ) : extractedData ? (
            <PixelExtractionStage
              imageSrc={selectedImage.src}
              imageName={selectedImage.name}
              extractedData={extractedData}
              selectedPixel={selectedPixel}
              onSelectPixel={onSelectPixel}
            />
          ) : null}
        </div>
      ) : stage.id === 'matrix-formation' ? (
        <div className="mt-6">
          {isExtracting ? (
            <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-8 text-center font-mono text-xs text-tertiary">
              Constructing R, G, B channel matrices...
            </div>
          ) : extractionError ? (
            <div className="rounded-xl border border-error/40 bg-error-container/20 p-6 text-center font-body text-sm text-error">
              {extractionError}
            </div>
          ) : extractedData ? (
            <MatrixFormationStage
              imageSrc={selectedImage.src}
              imageName={selectedImage.name}
              extractedData={extractedData}
              selectedPixel={selectedPixel}
              onSelectPixel={onSelectPixel}
            />
          ) : null}
        </div>
      ) : stage.id === 'svd-decomposition' ? (
        <div className="mt-6">
          {extractedData ? (
            <SvdDecompositionStage
              extractedData={extractedData}
              svdResult={svdResult}
              isComputing={isComputingSVD}
              progress={svdProgress}
              svdError={svdError}
              onRunSVD={onRunSVD}
              onCancelSVD={onCancelSVD}
            />
          ) : (
            <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-6 text-center font-mono text-xs text-outline">
              Waiting for pixel extraction to complete...
            </div>
          )}
        </div>
      ) : stage.id === 'rank-selection' && svdResult ? (
        <div className="mt-6">
          <RankSelectionStage
            svdResult={svdResult}
            rank={rank}
            onRankChange={onRankChange}
          />
        </div>
      ) : stage.id === 'low-rank-approximation' && lowRankResult ? (
        <div className="mt-6">
          <LowRankApproximationStage lowRankResult={lowRankResult} />
        </div>
      ) : stage.id === 'image-reconstruction' && lowRankResult && extractedData ? (
        <div className="mt-6">
          <ImageReconstructionStage
            originalSrc={selectedImage.src}
            imageName={selectedImage.name}
            originalRgba={extractedData.rgbaData}
            lowRankResult={lowRankResult}
            onRankChange={onRankChange}
          />
        </div>
      ) : stage.id === 'mathematical-analysis' && extractedData && svdResult && lowRankResult ? (
        <div className="mt-6">
          <MathematicalAnalysisStage
            extractedData={extractedData}
            svdResult={svdResult}
            lowRankResult={lowRankResult}
          />
        </div>
      ) : stage.id === 'final-result' && extractedData && svdResult && lowRankResult ? (
        <div className="mt-6">
          <FinalResultStage
            selectedImage={selectedImage}
            extractedData={extractedData}
            lowRankResult={lowRankResult}
            onExperimentSaved={onExperimentSaved}
          />
        </div>
      ) : (
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Left: Preserved Original Image Reference */}
        <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-4 lg:col-span-5">
          <div className="flex items-center justify-between pb-3">
            <span className="font-mono text-xs uppercase tracking-wider text-on-surface-variant">
              Reference Image
            </span>
            <span className="font-mono text-[11px] text-outline">
              {selectedImage.dimensions}
            </span>
          </div>
          <div className="aspect-square overflow-hidden rounded-lg border border-outline-variant bg-background">
            <img
              src={selectedImage.src}
              alt={selectedImage.name}
              className="h-full w-full object-contain"
            />
          </div>
          <p className="mt-2.5 truncate font-mono text-[11px] text-on-surface-variant">
            {selectedImage.name} &bull; {selectedImage.fileSize}
          </p>
        </div>

        {/* Right: Active Stage Visualization / Rank Control / Phase 3+ Placeholder */}
        <div className="flex flex-col justify-between rounded-xl border border-outline-variant bg-surface-container-lowest p-5 lg:col-span-7">
          {stage.id === 'upload-image' ? (
            <div className="flex h-full flex-col justify-center">
              <span className="font-mono text-xs uppercase tracking-wider text-tertiary">
                Stage 01 Ready
              </span>
              <h3 className="mt-2 font-display text-lg font-semibold text-on-surface">
                Original Image Loaded
              </h3>
              <p className="mt-2 font-body text-sm leading-relaxed text-on-surface-variant">
                Your selected specimen (<span className="font-mono text-on-surface">{selectedImage.name}</span>)
                is preserved in memory. Click <span className="font-semibold text-primary">Next</span> to
                proceed to Pixel Extraction.
              </p>
            </div>
          ) : stage.id === 'rank-selection' ? (
            <div className="flex h-full flex-col justify-between gap-6">
              <div>
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4 text-tertiary" />
                  <span className="font-mono text-xs uppercase tracking-wider text-tertiary">
                    Target Rank Parameter
                  </span>
                </div>
                <h3 className="mt-2 font-display text-lg font-semibold text-on-surface">
                  Select Approximation Rank (k)
                </h3>
                <p className="mt-1 font-body text-sm text-on-surface-variant">
                  Adjust <span className="font-mono text-primary">k</span> to control how many
                  singular value triplets (<span className="font-mono">σᵢ uᵢ vᵢᵀ</span>) will
                  be retained during Low-Rank Approximation.
                </p>
              </div>

              <div className="rounded-xl border border-primary/30 bg-surface-container-low p-5">
                <div className="flex items-center justify-between">
                  <label htmlFor="rank-slider" className="font-label text-sm font-semibold text-on-surface">
                    Rank k
                  </label>
                  <span className="rounded-full bg-primary-container/25 px-3 py-1 font-mono text-sm font-bold text-primary">
                    k = {rank}
                  </span>
                </div>
                <input
                  id="rank-slider"
                  type="range"
                  min={1}
                  max={100}
                  value={rank ?? 1}
                  onChange={(e) => onRankChange(Number(e.target.value))}
                  className="mt-4 w-full accent-[#7C3AED]"
                />
                <div className="mt-2 flex justify-between font-mono text-[11px] text-outline">
                  <span>k = 1 (Coarse)</span>
                  <span>k = 50</span>
                  <span>k = 100 (High Detail)</span>
                </div>
              </div>

              <p className="font-mono text-xs text-outline">
                Selected rank k = {rank} will be applied in Stage 06 (Low-Rank Approximation).
              </p>
            </div>
          ) : (
            <div className="flex h-full flex-col items-center justify-center py-10 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-primary/30 bg-primary-container/15">
                <Cpu className="h-6 w-6 text-primary" />
              </div>
              <span className="mt-4 rounded-full border border-tertiary/30 bg-tertiary-container/20 px-3 py-0.5 font-mono text-[11px] text-tertiary">
                SVD REQUIRED
              </span>
              <h3 className="mt-3 font-display text-lg font-semibold text-on-surface">
                {stage.title}
              </h3>
              <p className="mt-2 max-w-md font-body text-sm leading-relaxed text-on-surface-variant">
                Run RGB SVD decomposition first to compute real singular values and factors for{' '}
                <span className="font-mono text-on-surface">{selectedImage.name}</span>.
              </p>
              {isComputingSVD ? (
                <div className="mt-4 w-full max-w-xs space-y-1.5">
                  <div className="flex justify-between font-mono text-[11px] text-tertiary">
                    <span>Computing Channel {svdProgress?.channel ?? '…'}</span>
                    <span>{svdProgress?.percent ?? 0}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-surface-container-highest">
                    <div
                      className="h-full bg-gradient-to-r from-primary-container to-tertiary transition-all"
                      style={{ width: `${svdProgress?.percent ?? 0}%` }}
                    />
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={onRunSVD}
                  className="mt-4 rounded-full bg-primary-container px-5 py-2 font-label text-xs font-semibold text-on-primary-container transition hover:brightness-110"
                >
                  Compute RGB SVD Now
                </button>
              )}
            </div>
          )}
        </div>
      </div>
      )}
    </div>
  );
}
