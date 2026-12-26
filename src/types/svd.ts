export interface WorkflowStage {
  id: string;
  stepNumber: number;
  title: string;
  shortLabel: string;
  description: string;
  mathNotation?: string;
}

export interface ChannelSVDResult {
  rows: number;
  cols: number;
  U: Float64Array;
  uRows: number;
  uCols: number;
  S: Float64Array;
  Vt: Float64Array;
  vtRows: number;
  vtCols: number;
  reconstructionError: number;
  relativeError: number;
  orthogonalityErrorU: number;
  orthogonalityErrorV: number;
  verified: boolean;
  computeTimeMs: number;
}

export interface RGBSVDResult {
  R: ChannelSVDResult;
  G: ChannelSVDResult;
  B: ChannelSVDResult;
}
