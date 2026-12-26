import { useEffect, useMemo, useRef, useState } from 'react';
import SvdWorker from '../workers/svdWorker?worker';
import { computeChannelSVD } from '../utils/svdCompute';
import { WORKFLOW_STAGES } from '../constants/workflow';
import { WorkspaceHeader } from '../components/workspace/WorkspaceHeader';
import { InputPanel, SAMPLE_SPECIMENS, type ImageAsset } from '../components/workspace/InputPanel';
import { PipelineStepper } from '../components/workspace/PipelineStepper';
import { StageDetailView } from '../components/workspace/StageDetailView';
import {
  extractImagePixels,
  type ExtractedImageData,
  type PixelCoordinate,
  type ProcessingResolution,
} from '../utils/imageProcessing';
import type { RGBSVDResult } from '../types/svd';
import { computeRGBLowRank } from '../utils/lowRankApproximation';
import { ExperimentHistorySection } from '../components/workspace/ExperimentHistorySection';
import {
  deleteExperimentFromDb,
  loadAllExperimentsFromDb,
  type HydratedExperiment,
} from '../utils/experimentDb';

interface WorkspacePageProps {
  onBackToLanding: () => void;
}

const MAX_SAFE_PIXELS = 400_000;
const STAGE_PRESENTATION_MS: (number | null)[] = [
  4000, // 01 Upload Image
  4000, // 02 Pixel Extraction
  4000, // 03 Matrix Formation
  4000, // 04 SVD Decomposition (after actual SVD completes)
  null, // 05 Rank Selection (wait for user)
  4000, // 06 Low-Rank Approximation
  4000, // 07 Image Reconstruction
  4000, // 08 Mathematical Analysis
  null, // 09 Final Result (remain until user action)
];

export function WorkspacePage({ onBackToLanding }: WorkspacePageProps) {
  const [selectedImage, setSelectedImage] = useState<ImageAsset>(SAMPLE_SPECIMENS[0]);
  const [resolution, setResolution] = useState<ProcessingResolution>(256);
  const [isInputExpanded, setIsInputExpanded] = useState<boolean>(true);
  const [experimentStarted, setExperimentStarted] = useState<boolean>(false);
  const [autoRunPhase, setAutoRunPhase] = useState<'idle' | 'to-rank' | 'to-final'>('idle');
  const [isPresentationPaused, setIsPresentationPaused] = useState<boolean>(false);
  const [remainingMs, setRemainingMs] = useState<number | null>(null);
  const [activeView, setActiveView] = useState<'pipeline' | 'history'>('pipeline');
  const [activeStageIndex, setActiveStageIndex] = useState<number>(0);
  const prevBlobUrlRef = useRef<string | null>(null);
  const [rank, setRank] = useState<number | null>(null);
  const [debouncedRank, setDebouncedRank] = useState<number | null>(null);

  useEffect(() => {
    if (rank === null) {
      setDebouncedRank(null);
      return;
    }
    const t = setTimeout(() => setDebouncedRank(rank), 120);
    return () => clearTimeout(t);
  }, [rank]);
  const [extractedData, setExtractedData] = useState<ExtractedImageData | null>(null);
  const [isExtracting, setIsExtracting] = useState<boolean>(false);
  const [extractionError, setExtractionError] = useState<string | null>(null);
  const [selectedPixel, setSelectedPixel] = useState<PixelCoordinate>({ x: 0, y: 0 });
  const [svdResult, setSvdResult] = useState<RGBSVDResult | null>(null);
  const [isComputingSVD, setIsComputingSVD] = useState<boolean>(false);
  const [svdProgress, setSvdProgress] = useState<{ channel: string; percent: number } | null>(null);
  const [svdError, setSvdError] = useState<string | null>(null);
  const [savedExperiments, setSavedExperiments] = useState<HydratedExperiment[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState<boolean>(true);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const workerRef = useRef<Worker | null>(null);
  const experimentIdRef = useRef<number>(0);
  const pipelineSectionRef = useRef<HTMLElement>(null);

  const refreshHistory = () => {
    setIsLoadingHistory(true);
    setHistoryError(null);
    loadAllExperimentsFromDb()
      .then((list) => setSavedExperiments(list))
      .catch((err: unknown) =>
        setHistoryError(
          err instanceof Error ? err.message : 'Failed to load experiment history.'
        )
      )
      .finally(() => setIsLoadingHistory(false));
  };

  useEffect(() => {
    refreshHistory();
  }, []);

  useEffect(() => {
    let cancelled = false;
    setIsExtracting(true);
    setExtractionError(null);
    setExtractedData(null);
    setSvdResult(null);
    setSvdError(null);
    setSvdProgress(null);
    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null;
      setIsComputingSVD(false);
    }

    extractImagePixels(selectedImage.src, resolution)
      .then((data) => {
        if (cancelled) return;
        setExtractedData(data);
        setSelectedPixel({
          x: Math.floor(data.width / 2),
          y: Math.floor(data.height / 2),
        });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setExtractedData(null);
        setExtractionError(
          err instanceof Error ? err.message : 'Failed to extract image pixels.'
        );
      })
      .finally(() => {
        if (!cancelled) setIsExtracting(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedImage.src, resolution]);

  useEffect(() => {
    const prev = prevBlobUrlRef.current;
    if (prev && prev !== selectedImage.src && prev.startsWith('blob:')) {
      URL.revokeObjectURL(prev);
    }
    prevBlobUrlRef.current = selectedImage.src.startsWith('blob:') ? selectedImage.src : null;
  }, [selectedImage.src]);

  useEffect(() => {
    return () => {
      if (workerRef.current) {
        workerRef.current.terminate();
        workerRef.current = null;
      }
      if (prevBlobUrlRef.current && prevBlobUrlRef.current.startsWith('blob:')) {
        URL.revokeObjectURL(prevBlobUrlRef.current);
      }
    };
  }, []);

  const handleRunSVD = () => {
    if (!extractedData) return;
    if (workerRef.current) {
      workerRef.current.terminate();
    }

    const expId = experimentIdRef.current;
    setIsComputingSVD(true);
    setSvdError(null);
    setSvdProgress({ channel: 'R', percent: 5 });

    const worker = new SvdWorker();
    workerRef.current = worker;

    worker.onmessage = (e: MessageEvent) => {
      if (experimentIdRef.current !== expId) {
        worker.terminate();
        return;
      }
      const msg = e.data;
      if (msg.type === 'progress') {
        setSvdProgress({ channel: msg.channel, percent: msg.percent });
      } else if (msg.type === 'complete') {
        const result: RGBSVDResult = msg.result;
        const maxRank = result.R.S.length;
        setSvdResult(result);
        setRank((prev) => (prev === null ? null : Math.max(1, Math.min(prev, maxRank))));
        setIsComputingSVD(false);
        setSvdProgress(null);
        worker.terminate();
        workerRef.current = null;
      } else if (msg.type === 'error') {
        setSvdError(msg.message);
        setIsComputingSVD(false);
        setSvdProgress(null);
        worker.terminate();
        workerRef.current = null;
      }
    };

    const runFallbackSVD = async () => {
      try {
        const yieldFrame = () => new Promise((r) => setTimeout(r, 20));
        setSvdProgress({ channel: 'R', percent: 10 });
        await yieldFrame();
        if (experimentIdRef.current !== expId) return;
        const R = computeChannelSVD(extractedData.rMatrix, extractedData.height, extractedData.width);
        setSvdProgress({ channel: 'G', percent: 45 });
        await yieldFrame();
        if (experimentIdRef.current !== expId) return;
        const G = computeChannelSVD(extractedData.gMatrix, extractedData.height, extractedData.width);
        setSvdProgress({ channel: 'B', percent: 78 });
        await yieldFrame();
        if (experimentIdRef.current !== expId) return;
        const B = computeChannelSVD(extractedData.bMatrix, extractedData.height, extractedData.width);
        const result: RGBSVDResult = { R, G, B };
        const maxRank = result.R.S.length;
        setSvdResult(result);
        setRank((prev) => (prev === null ? null : Math.max(1, Math.min(prev, maxRank))));
        setIsComputingSVD(false);
        setSvdProgress(null);
      } catch (err) {
        if (experimentIdRef.current !== expId) return;
        setSvdError(err instanceof Error ? err.message : 'SVD computation failed.');
        setIsComputingSVD(false);
        setSvdProgress(null);
      }
    };

    worker.onerror = () => {
      if (experimentIdRef.current !== expId) {
        worker.terminate();
        return;
      }
      worker.terminate();
      workerRef.current = null;
      void runFallbackSVD();
    };

    worker.postMessage({
      width: extractedData.width,
      height: extractedData.height,
      rMatrix: extractedData.rMatrix,
      gMatrix: extractedData.gMatrix,
      bMatrix: extractedData.bMatrix,
    });
  };

  const handleCancelSVD = () => {
    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null;
    }
    setIsComputingSVD(false);
    setSvdProgress(null);
  };

  const lowRankResult = useMemo(() => {
    if (!svdResult || debouncedRank === null) return null;
    return computeRGBLowRank(svdResult, debouncedRank);
  }, [svdResult, debouncedRank]);

  const handleStartExperiment = () => {
    experimentIdRef.current += 1;
    setExperimentStarted(true);
    setIsInputExpanded(false);
    setIsPresentationPaused(false);
    setActiveStageIndex(0);
    setRemainingMs(STAGE_PRESENTATION_MS[0]);
    setAutoRunPhase('to-rank');
    pipelineSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleResetExperiment = () => {
    experimentIdRef.current += 1;
    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null;
    }
    setIsComputingSVD(false);
    setSvdProgress(null);
    setSvdError(null);
    setSvdResult(null);
    setSelectedImage(SAMPLE_SPECIMENS[0]);
    setExperimentStarted(false);
    setAutoRunPhase('idle');
    setIsPresentationPaused(false);
    setRemainingMs(null);
    setActiveStageIndex(0);
    setRank(null);
    setDebouncedRank(null);
    setIsInputExpanded(true);
  };

  const isStageReady = useMemo(() => {
    if (activeStageIndex === 0) return true;
    if (activeStageIndex === 1 || activeStageIndex === 2) {
      return Boolean(extractedData && !isExtracting && !extractionError);
    }
    if (activeStageIndex === 3) {
      return Boolean(svdResult && !isComputingSVD && !svdError);
    }
    if (activeStageIndex === 4) return Boolean(svdResult);
    return Boolean(lowRankResult);
  }, [
    activeStageIndex,
    extractedData,
    isExtracting,
    extractionError,
    svdResult,
    isComputingSVD,
    svdError,
    lowRankResult,
  ]);

  // Trigger SVD automatically when entering Stage 04 during auto-run (if within safe pixel threshold)
  useEffect(() => {
    if (!experimentStarted || autoRunPhase !== 'to-rank' || activeStageIndex !== 3) return;
    if (extractedData && extractedData.totalPixels > MAX_SAFE_PIXELS) {
      setAutoRunPhase('idle');
      return;
    }
    if (!svdResult && !isComputingSVD && !svdError && extractedData) {
      handleRunSVD();
    }
  }, [
    experimentStarted,
    autoRunPhase,
    activeStageIndex,
    extractedData,
    svdResult,
    isComputingSVD,
    svdError,
  ]);

  // Initialize presentation timer when stage changes or becomes ready
  useEffect(() => {
    if (!experimentStarted || autoRunPhase === 'idle') {
      setRemainingMs(null);
      return;
    }
    const duration = STAGE_PRESENTATION_MS[activeStageIndex];
    if (duration === null || !isStageReady) {
      setRemainingMs(null);
      return;
    }
    setRemainingMs(duration);
  }, [experimentStarted, autoRunPhase, activeStageIndex, isStageReady]);

  // Countdown tick for presentation interval
  useEffect(() => {
    if (!experimentStarted || autoRunPhase === 'idle' || isPresentationPaused || remainingMs === null) {
      return;
    }
    if (remainingMs <= 0) {
      setRemainingMs(null); // Prevent double-advance / stage-skipping on next render
      if (autoRunPhase === 'to-rank' && activeStageIndex < 4) {
        const next = activeStageIndex + 1;
        setActiveStageIndex(next);
        if (next === 4) setAutoRunPhase('idle');
      } else if (autoRunPhase === 'to-final' && activeStageIndex >= 4 && activeStageIndex < 8) {
        const next = activeStageIndex + 1;
        setActiveStageIndex(next);
        if (next === 8) setAutoRunPhase('idle');
      }
      return;
    }
    const t = setTimeout(() => {
      setRemainingMs((prev) => (prev === null ? null : Math.max(0, prev - 100)));
    }, 100);
    return () => clearTimeout(t);
  }, [experimentStarted, autoRunPhase, isPresentationPaused, remainingMs, activeStageIndex]);

  return (
    <div className="flex min-h-screen flex-col bg-background text-on-surface">
      <WorkspaceHeader
        onBackToLanding={onBackToLanding}
        onResetExperiment={handleResetExperiment}
        activeView={activeView}
        onChangeView={setActiveView}
        historyCount={savedExperiments.length}
      />

      {activeView === 'history' ? (
        <main className="flex-1">
          <ExperimentHistorySection
            experiments={savedExperiments}
            isLoading={isLoadingHistory}
            storageError={historyError}
            onOpenExperiment={(exp) => {
              if (exp.image) {
                setSelectedImage({
                  name: exp.image.name,
                  src: exp.image.src,
                  dimensions: exp.image.dimensions,
                  fileSize: exp.image.fileSize,
                });
              }
              setRank(exp.rank);
              setActiveView('pipeline');
              setActiveStageIndex(0);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onDeleteExperiment={(id) => {
              deleteExperimentFromDb(id)
                .then(refreshHistory)
                .catch((err: unknown) =>
                  setHistoryError(
                    err instanceof Error ? err.message : 'Failed to delete experiment.'
                  )
                );
            }}
          />
        </main>
      ) : (
      <main className="flex-1">
        {isInputExpanded ? (
          <InputPanel
            selectedImage={selectedImage}
            onSelectImage={setSelectedImage}
            onStartExperiment={handleStartExperiment}
          />
        ) : (
          <div className="border-b border-outline-variant bg-surface-container-lowest">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-6 py-2.5">
              <div className="flex items-center gap-3">
                <img
                  src={selectedImage.src}
                  alt={selectedImage.name}
                  className="h-9 w-9 rounded-lg border border-outline-variant object-cover"
                />
                <div className="font-mono text-xs">
                  <span className="font-semibold text-on-surface">{selectedImage.name}</span>
                  <span className="ml-2 text-outline">
                    Orig: {selectedImage.dimensions}
                    {extractedData ? ` • Proc: ${extractedData.width}×${extractedData.height}` : ''}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsInputExpanded(true)}
                className="rounded-full border border-outline-variant bg-surface-container-low px-3.5 py-1 font-label text-xs font-medium text-on-surface transition hover:border-primary/50 hover:text-primary"
              >
                Change Image
              </button>
            </div>
          </div>
        )}

        <section
          ref={pipelineSectionRef}
          id="experiment-pipeline"
          className="border-b border-outline-variant bg-background py-8"
        >
          <div className="mx-auto max-w-7xl space-y-6 px-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-mono text-xs font-bold uppercase tracking-widest text-primary">
                  9-Stage Mathematical Pipeline
                </span>
                <h2 className="mt-1 font-display text-lg font-semibold text-on-surface">
                  Stage {String(WORKFLOW_STAGES[activeStageIndex].stepNumber).padStart(2, '0')} of{' '}
                  {String(WORKFLOW_STAGES.length).padStart(2, '0')}:{' '}
                  {WORKFLOW_STAGES[activeStageIndex].title}
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label htmlFor="res-select" className="font-mono text-[11px] text-outline">
                  Processing Size:
                </label>
                <select
                  id="res-select"
                  value={resolution}
                  onChange={(e) => {
                    const val = e.target.value;
                    const nextRes: ProcessingResolution =
                      val === 'original' ? 'original' : (Number(val) as 128 | 256 | 512);
                    setResolution(nextRes);
                    setSvdResult(null);
                    setRank(null);
                    setAutoRunPhase('idle');
                    setExperimentStarted(false);
                    setActiveStageIndex(0);
                  }}
                  className="rounded-lg border border-outline-variant bg-surface-container-low px-2.5 py-1 font-mono text-xs text-on-surface"
                >
                  <option value={128}>128 px (Fast)</option>
                  <option value={256}>256 px (Balanced)</option>
                  <option value={512}>512 px (High Detail)</option>
                  <option value="original">Original (Full)</option>
                </select>
                {extractedData && (
                  <span className="font-mono text-[11px] text-outline">
                    Matrix: {extractedData.height}&times;{extractedData.width}
                    {svdResult ? ` • SVD: ${svdResult.R.rows}×${svdResult.R.cols} (r=${svdResult.R.S.length})` : ''}
                  </span>
                )}
                <span className="rounded-full border border-outline-variant bg-surface-container-low px-3 py-1 font-mono text-xs text-tertiary">
                  {rank === null ? 'Rank k = Not selected' : `Rank k = ${rank}`}
                </span>
              </div>
            </div>

            <PipelineStepper
              activeStageIndex={activeStageIndex}
              experimentStarted={experimentStarted}
              onSelectStage={(idx) => {
                if (!experimentStarted) return;
                setAutoRunPhase('idle');
                setActiveStageIndex(idx);
                if (idx > 0) setIsInputExpanded(false);
              }}
            />

            {extractedData && extractedData.totalPixels > MAX_SAFE_PIXELS && (
              <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 font-body text-xs text-amber-200">
                <strong>High-Resolution Warning:</strong>{' '}
                {extractedData.width} &times; {extractedData.height} (
                {extractedData.totalPixels.toLocaleString()} px) exceeds the safe{' '}
                {MAX_SAFE_PIXELS.toLocaleString()} px threshold. Full Golub–Reinsch SVD may
                freeze the browser. We recommend selecting <strong>256 px</strong> or{' '}
                <strong>512 px</strong> above before running SVD.
              </div>
            )}

            {experimentStarted && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-2.5 font-mono text-xs">
                <div className="flex items-center gap-2 text-on-surface-variant">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      isPresentationPaused
                        ? 'bg-amber-400'
                        : remainingMs !== null
                          ? 'bg-tertiary animate-pulse'
                          : 'bg-primary'
                    }`}
                  />
                  <span>
                    {activeStageIndex === 4
                      ? 'Paused for Rank Selection — adjust k and click Continue'
                      : activeStageIndex === 8
                        ? 'Experiment complete — inspect, save, or export'
                        : !isStageReady
                          ? 'Executing stage operation…'
                          : isPresentationPaused
                            ? `Presentation paused (${((remainingMs ?? 0) / 1000).toFixed(1)}s left)`
                            : remainingMs !== null
                              ? `Next stage in ${(remainingMs / 1000).toFixed(1)}s`
                              : 'Stage ready'}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {remainingMs !== null && (
                    <button
                      type="button"
                      onClick={() => setIsPresentationPaused((p) => !p)}
                      className="rounded-full border border-outline-variant bg-surface-container px-3 py-1 text-[11px] text-on-surface transition hover:border-primary/50"
                    >
                      {isPresentationPaused ? 'Resume' : 'Pause'}
                    </button>
                  )}
                  {activeStageIndex < 8 && isStageReady && activeStageIndex !== 4 && (
                    <button
                      type="button"
                      onClick={() => {
                        const next = activeStageIndex + 1;
                        setActiveStageIndex(next);
                        if (next === 4 || next === 8) setAutoRunPhase('idle');
                      }}
                      className="rounded-full bg-primary-container px-3 py-1 text-[11px] font-semibold text-on-primary-container transition hover:brightness-110"
                    >
                      Continue Now
                    </button>
                  )}
                  {STAGE_PRESENTATION_MS[activeStageIndex] !== null && isStageReady && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsPresentationPaused(false);
                        setAutoRunPhase(activeStageIndex < 4 ? 'to-rank' : 'to-final');
                        setRemainingMs(STAGE_PRESENTATION_MS[activeStageIndex]);
                      }}
                      className="rounded-full border border-outline-variant bg-surface-container px-3 py-1 text-[11px] text-on-surface-variant transition hover:border-tertiary/50 hover:text-tertiary"
                    >
                      Replay Stage
                    </button>
                  )}
                </div>
              </div>
            )}

            {!experimentStarted ? (
              <div className="rounded-2xl border border-outline-variant bg-surface-container-low p-8 text-center">
                <p className="font-display text-base font-semibold text-on-surface">
                  Pipeline Ready
                </p>
                <p className="mt-1 font-body text-sm text-on-surface-variant">
                  Upload or select an image above and click{' '}
                  <strong className="text-primary">Start Experiment</strong> to begin at Stage 01.
                </p>
              </div>
            ) : (
            <StageDetailView
              activeStageIndex={activeStageIndex}
              selectedImage={selectedImage}
              extractedData={extractedData}
              isExtracting={isExtracting}
              extractionError={extractionError}
              selectedPixel={selectedPixel}
              onSelectPixel={setSelectedPixel}
              svdResult={svdResult}
              isComputingSVD={isComputingSVD}
              svdProgress={svdProgress}
              svdError={svdError}
              onRunSVD={handleRunSVD}
              onCancelSVD={handleCancelSVD}
              lowRankResult={lowRankResult}
              onExperimentSaved={refreshHistory}
              onContinueFromRank={() => {
                if (rank === null || !svdResult) return;
                setDebouncedRank(rank);
                setIsPresentationPaused(false);
                setAutoRunPhase('to-final');
                setActiveStageIndex(5);
              }}
              rank={rank}
              onRankChange={setRank}
              onPrevStage={() => {
                setAutoRunPhase('idle');
                setActiveStageIndex((prev) => Math.max(0, prev - 1));
              }}
            />
            )}
          </div>
        </section>
      </main>
      )}
    </div>
  );
}
