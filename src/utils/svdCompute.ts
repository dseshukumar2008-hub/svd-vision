import { Matrix, SingularValueDecomposition } from 'ml-matrix';
import type { ChannelSVDResult } from '../types/svd';

export function computeChannelSVD(
  channelData: Uint8Array,
  rows: number,
  cols: number
): ChannelSVDResult {
  const start = performance.now();

  let A: Matrix | null = new Matrix(rows, cols);
  let normASq = 0;
  for (let r = 0; r < rows; r++) {
    const rowOffset = r * cols;
    for (let c = 0; c < cols; c++) {
      const val = channelData[rowOffset + c];
      A.set(r, c, val);
      normASq += val * val;
    }
  }
  const normA = Math.sqrt(normASq);

  let svd: SingularValueDecomposition | null = new SingularValueDecomposition(A, {
    autoTranspose: true,
  });
  const Umat = svd.leftSingularVectors;
  const Vmat = svd.rightSingularVectors;
  const sArr = svd.diagonal;

  const uRows = Umat.rows;
  const uCols = Umat.columns;
  const vRows = Vmat.rows;
  const vCols = Vmat.columns;
  const rank = sArr.length;

  const U = new Float64Array(uRows * uCols);
  for (let r = 0; r < uRows; r++) {
    for (let c = 0; c < uCols; c++) {
      U[r * uCols + c] = Umat.get(r, c);
    }
  }

  const S = new Float64Array(rank);
  for (let i = 0; i < rank; i++) {
    S[i] = sArr[i];
  }

  const vtRows = vCols;
  const vtCols = vRows;
  const Vt = new Float64Array(vtRows * vtCols);
  for (let r = 0; r < vtRows; r++) {
    for (let c = 0; c < vtCols; c++) {
      Vt[r * vtCols + c] = Vmat.get(c, r);
    }
  }

  const sampleRows = Math.min(rows, 48);
  const sampleCols = Math.min(cols, 48);
  let errSq = 0;
  for (let r = 0; r < sampleRows; r++) {
    for (let c = 0; c < sampleCols; c++) {
      let recon = 0;
      for (let k = 0; k < rank; k++) {
        recon += U[r * uCols + k] * S[k] * Vt[k * vtCols + c];
      }
      const diff = A.get(r, c) - recon;
      errSq += diff * diff;
    }
  }
  const reconstructionError = Math.sqrt(errSq);
  const relativeError = normA > 0 ? reconstructionError / normA : 0;

  const checkU = Math.min(uCols, 32);
  let orthoUSq = 0;
  for (let i = 0; i < checkU; i++) {
    for (let j = 0; j < checkU; j++) {
      let dot = 0;
      for (let r = 0; r < uRows; r++) {
        dot += U[r * uCols + i] * U[r * uCols + j];
      }
      const target = i === j ? 1 : 0;
      orthoUSq += (dot - target) * (dot - target);
    }
  }

  const checkV = Math.min(vCols, 32);
  let orthoVSq = 0;
  for (let i = 0; i < checkV; i++) {
    for (let j = 0; j < checkV; j++) {
      let dot = 0;
      for (let r = 0; r < vRows; r++) {
        dot += Vmat.get(r, i) * Vmat.get(r, j);
      }
      const target = i === j ? 1 : 0;
      orthoVSq += (dot - target) * (dot - target);
    }
  }

  const orthogonalityErrorU = Math.sqrt(orthoUSq);
  const orthogonalityErrorV = Math.sqrt(orthoVSq);
  const verified =
    relativeError < 1e-5 && orthogonalityErrorU < 1e-5 && orthogonalityErrorV < 1e-5;

  A = null;
  svd = null;

  return {
    rows,
    cols,
    U,
    uRows,
    uCols,
    S,
    Vt,
    vtRows,
    vtCols,
    reconstructionError,
    relativeError,
    orthogonalityErrorU,
    orthogonalityErrorV,
    verified,
    computeTimeMs: Math.round(performance.now() - start),
  };
}
