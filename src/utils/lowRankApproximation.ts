import type { ChannelSVDResult, RGBSVDResult } from '../types/svd';

export interface RGBLowRankResult {
  rows: number;
  cols: number;
  rankUsed: number;
  maxRank: number;
  R: Float64Array;
  G: Float64Array;
  B: Float64Array;
}

/**
 * Computes A_k = U_k * Sigma_k * V_k^T = sum_{i=1..k} sigma_i * u_i * v_i^T
 * using existing SVD factors without recomputing SVD.
 */
export function computeChannelLowRank(
  svd: ChannelSVDResult,
  k: number
): Float64Array {
  const { rows, cols, U, uCols, S, Vt, vtCols } = svd;
  const rank = Math.max(1, Math.min(k, S.length));
  const approx = new Float64Array(rows * cols);

  for (let i = 0; i < rank; i++) {
    const sigma = S[i];
    const vtRowOffset = i * vtCols;
    for (let r = 0; r < rows; r++) {
      const uVal = U[r * uCols + i] * sigma;
      const outRowOffset = r * cols;
      for (let c = 0; c < cols; c++) {
        approx[outRowOffset + c] += uVal * Vt[vtRowOffset + c];
      }
    }
  }

  return approx;
}

export function computeRGBLowRank(
  svdResult: RGBSVDResult,
  k: number
): RGBLowRankResult {
  const maxRank = svdResult.R.S.length;
  const rankUsed = Math.max(1, Math.min(k, maxRank));

  return {
    rows: svdResult.R.rows,
    cols: svdResult.R.cols,
    rankUsed,
    maxRank,
    R: computeChannelLowRank(svdResult.R, rankUsed),
    G: computeChannelLowRank(svdResult.G, rankUsed),
    B: computeChannelLowRank(svdResult.B, rankUsed),
  };
}
