import type { ExtractedImageData } from './imageProcessing';
import type { RGBSVDResult } from '../types/svd';
import { computeRGBLowRank, type RGBLowRankResult } from './lowRankApproximation';
import { clampByte } from './imageReconstruction';

export interface ChannelAnalysisMetrics {
  frobeniusError: number;
  relativeError: number;
  mse: number;
  psnr: number;
}

export interface StorageComparison {
  originalScalars: number;
  svdScalars: number;
  reductionPercent: number;
  compressionRatio: number;
  isStorageReduced: boolean;
}

export interface FullAnalysisResult {
  rankUsed: number;
  maxRank: number;
  R: ChannelAnalysisMetrics;
  G: ChannelAnalysisMetrics;
  B: ChannelAnalysisMetrics;
  overallMse: number;
  overallPsnr: number;
  storage: StorageComparison;
}

export interface RankSweepPoint {
  k: number;
  frobeniusError: number;
  mse: number;
  psnr: number;
  svdScalars: number;
}

export function computeChannelMetrics(
  orig: Uint8Array,
  approx: Float64Array
): ChannelAnalysisMetrics {
  const n = orig.length;
  let normASq = 0;
  let frobErrSq = 0;
  let pixelErrSq = 0;

  for (let i = 0; i < n; i++) {
    const a = orig[i];
    const ak = approx[i];
    normASq += a * a;
    const diffMatrix = a - ak;
    frobErrSq += diffMatrix * diffMatrix;

    const reconPixel = clampByte(ak);
    const diffPixel = a - reconPixel;
    pixelErrSq += diffPixel * diffPixel;
  }

  const normA = Math.sqrt(normASq);
  const frobeniusError = Math.sqrt(frobErrSq);
  const relativeError = normA > 0 ? frobeniusError / normA : 0;
  const mse = n > 0 ? pixelErrSq / n : 0;
  const psnr = mse === 0 ? Infinity : 10 * Math.log10((255 * 255) / mse);

  return { frobeniusError, relativeError, mse, psnr };
}

export function computeStorageComparison(
  rows: number,
  cols: number,
  k: number
): StorageComparison {
  const originalScalars = 3 * rows * cols;
  const svdScalars = 3 * k * (rows + cols + 1);
  const reductionPercent =
    originalScalars > 0
      ? ((originalScalars - svdScalars) / originalScalars) * 100
      : 0;
  const compressionRatio = svdScalars > 0 ? originalScalars / svdScalars : 0;

  return {
    originalScalars,
    svdScalars,
    reductionPercent,
    compressionRatio,
    isStorageReduced: svdScalars < originalScalars,
  };
}

export function computeFullAnalysis(
  extracted: ExtractedImageData,
  lowRank: RGBLowRankResult
): FullAnalysisResult {
  const R = computeChannelMetrics(extracted.rMatrix, lowRank.R);
  const G = computeChannelMetrics(extracted.gMatrix, lowRank.G);
  const B = computeChannelMetrics(extracted.bMatrix, lowRank.B);

  const overallMse = (R.mse + G.mse + B.mse) / 3;
  const overallPsnr =
    overallMse === 0 ? Infinity : 10 * Math.log10((255 * 255) / overallMse);

  const storage = computeStorageComparison(
    lowRank.rows,
    lowRank.cols,
    lowRank.rankUsed
  );

  return {
    rankUsed: lowRank.rankUsed,
    maxRank: lowRank.maxRank,
    R,
    G,
    B,
    overallMse,
    overallPsnr,
    storage,
  };
}

export function computeRankSweep(
  extracted: ExtractedImageData,
  svdResult: RGBSVDResult,
  steps = 8
): RankSweepPoint[] {
  const maxRank = svdResult.R.S.length;
  const rankSet = new Set<number>([1, maxRank]);
  for (let i = 1; i < steps; i++) {
    rankSet.add(Math.max(1, Math.round((i / steps) * maxRank)));
  }
  const ranks = Array.from(rankSet).sort((a, b) => a - b);

  return ranks.map((k) => {
    const lr = computeRGBLowRank(svdResult, k);
    const analysis = computeFullAnalysis(extracted, lr);
    const avgFrob =
      (analysis.R.frobeniusError +
        analysis.G.frobeniusError +
        analysis.B.frobeniusError) /
      3;

    return {
      k,
      frobeniusError: avgFrob,
      mse: analysis.overallMse,
      psnr: Number.isFinite(analysis.overallPsnr) ? analysis.overallPsnr : 100,
      svdScalars: analysis.storage.svdScalars,
    };
  });
}
