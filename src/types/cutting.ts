export type GrainDirection = 'length' | 'width' | 'free';
export type BoardGrain = 'length' | 'width' | 'none';

export interface EdgeBanding {
  top: boolean;
  bottom: boolean;
  left: boolean;
  right: boolean;
}

export interface CutItem {
  id: string;
  w: number | '';
  h: number | '';
  qty: number;
  grain: GrainDirection;
  edges: EdgeBanding;
  note: string;
}

export interface MaterialSheet {
  id: string;
  name: string;
  woodCode?: string;
  swatchColor: string;
  boardW: number;
  boardH: number;
  boardGrain: BoardGrain;
  allowance: number;
  boardPrice: number;
  edgePricePerMeter: number;
  cuttingFeePerBoard: number;
  edgeWastePct: number;
  items: CutItem[];
  cutPieceKeys: string[];
}

export interface Project {
  id: string;
  name: string;
  clientName: string;
  currency: string;
  updatedAt: number;
  materials: MaterialSheet[];
}

export interface PlacedPiece {
  pieceKey: string;
  rowIdx: number;
  itemId: string;
  copyIdx: number;
  w: number;
  h: number;
  gw: number;
  gh: number;
  grain: GrainDirection;
  edges: EdgeBanding;
  note: string;
  label: string;
  x: number;
  y: number;
  pw: number;
  ph: number;
  rotated: boolean;
}

export interface FreeRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PackedBoard {
  free: FreeRect[];
  placed: PlacedPiece[];
  usedAreaCm2: number;
  utilizationPct: number;
}

export interface MaterialPackResult {
  boards: PackedBoard[];
  boardsCount: number;
  oversized: string[];
  rowBoardsMap: Record<string, number[]>;
  totalQty: number;
  validRowCount: number;
  totalAreaM2: number;
  singleBoardAreaM2: number;
  efficiencyPct: number;
  wastePct: number;
  netEdgeMeters: number;
  grossEdgeMeters: number;
  totalPlacedPieces: number;
  cutCount: number;
}

export interface MaterialCostSummary {
  boardsCost: number;
  edgeCost: number;
  cuttingCost: number;
  totalCost: number;
}

export type AppTab = 'sizes' | 'diagrams' | 'costs' | 'projects';
