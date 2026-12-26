import { computeChannelSVD } from '../utils/svdCompute';
import type { RGBSVDResult } from '../types/svd';

interface WorkerInput {
  width: number;
  height: number;
  rMatrix: Uint8Array;
  gMatrix: Uint8Array;
  bMatrix: Uint8Array;
}

self.onmessage = (e: MessageEvent<WorkerInput>) => {
  try {
    const { width, height, rMatrix, gMatrix, bMatrix } = e.data;

    self.postMessage({ type: 'progress', channel: 'R', stage: 'Decomposing Red', percent: 10 });
    const R = computeChannelSVD(rMatrix, height, width);
    self.postMessage({ type: 'progress', channel: 'R', stage: 'Red Complete', percent: 33 });

    self.postMessage({ type: 'progress', channel: 'G', stage: 'Decomposing Green', percent: 45 });
    const G = computeChannelSVD(gMatrix, height, width);
    self.postMessage({ type: 'progress', channel: 'G', stage: 'Green Complete', percent: 66 });

    self.postMessage({ type: 'progress', channel: 'B', stage: 'Decomposing Blue', percent: 78 });
    const B = computeChannelSVD(bMatrix, height, width);
    self.postMessage({ type: 'progress', channel: 'B', stage: 'Complete', percent: 100 });

    const result: RGBSVDResult = { R, G, B };
    const transferSet = new Set<ArrayBufferLike>([
      R.U.buffer,
      R.S.buffer,
      R.Vt.buffer,
      G.U.buffer,
      G.S.buffer,
      G.Vt.buffer,
      B.U.buffer,
      B.S.buffer,
      B.Vt.buffer,
    ]);
    (self as unknown as { postMessage: (msg: unknown, transfer: Transferable[]) => void }).postMessage(
      { type: 'complete', result },
      Array.from(transferSet) as Transferable[]
    );
  } catch (err) {
    self.postMessage({
      type: 'error',
      message: err instanceof Error ? err.message : 'SVD computation failed.',
    });
  }
};
