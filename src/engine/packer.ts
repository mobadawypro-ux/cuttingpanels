import {
  BoardGrain,
  EdgeBanding,
  FreeRect,
  GrainDirection,
  MaterialCostSummary,
  MaterialPackResult,
  MaterialSheet,
  PackedBoard,
  PlacedPiece,
} from '../types/cutting';

interface ExpandedPiece {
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
}

interface OrientationOption {
  pw: number;
  ph: number;
  rotated: boolean;
}

const EPS = 1e-6;

/**
 * Determine allowed placements (pw, ph, rotated) for a piece given boardGrain and pieceGrain.
 * boardW is horizontal (X), boardH is vertical (Y).
 */
export function getAllowedOrientations(
  gw: number,
  gh: number,
  pieceGrain: GrainDirection,
  boardGrain: BoardGrain
): OrientationOption[] {
  if (boardGrain === 'none' || pieceGrain === 'free') {
    if (Math.abs(gw - gh) < EPS) {
      return [{pw: gw, ph: gh, rotated: false}];
    }
    return [
      {pw: gw, ph: gh, rotated: false},
      {pw: gh, ph: gw, rotated: true},
    ];
  }

  const alignHeightVertically =
    (boardGrain === 'length' && pieceGrain === 'length') ||
    (boardGrain === 'width' && pieceGrain === 'width');

  if (alignHeightVertically) {
    return [{pw: gw, ph: gh, rotated: false}];
  }
  return [{pw: gh, ph: gw, rotated: true}];
}

/**
 * MaxRects 2D Bin Packing supporting per-piece orientation rules.
 * Evaluates 4 heuristics (bssf, baf, blsf, bl) x 4 sort orders to minimize boards
 * and maximize largest remaining free rectangle on the final board.
 */
export function packPieces(
  piecesList: ExpandedPiece[],
  boardW: number,
  boardH: number,
  boardGrain: BoardGrain
): PackedBoard[] {
  if (!piecesList.length) return [];

  type ScoreMode = 'bssf' | 'baf' | 'blsf' | 'bl';

  function runMaxRects(sortedPieces: ExpandedPiece[], mode: ScoreMode) {
    const boards: Array<{free: FreeRect[]; placed: PlacedPiece[]}> = [];

    function createBoard() {
      return {
        free: [{x: 0, y: 0, w: boardW, h: boardH}],
        placed: [] as PlacedPiece[],
      };
    }

    function compareTuple(a: number[], b: number[]): number {
      for (let i = 0; i < a.length; i++) {
        if (a[i] < b[i] - EPS) return -1;
        if (a[i] > b[i] + EPS) return 1;
      }
      return 0;
    }

    function scoreRect(r: FreeRect, w: number, h: number): number[] {
      const remW = r.w - w;
      const remH = r.h - h;
      if (mode === 'bssf') return [Math.min(remW, remH), Math.max(remW, remH), r.y, r.x];
      if (mode === 'blsf') return [Math.max(remW, remH), Math.min(remW, remH), r.y, r.x];
      if (mode === 'baf') return [r.w * r.h - w * h, Math.min(remW, remH), r.y, r.x];
      return [r.y + h, r.x];
    }

    function placeInBoard(board: {free: FreeRect[]; placed: PlacedPiece[]}, p: ExpandedPiece): boolean {
      const orientations = getAllowedOrientations(p.gw, p.gh, p.grain, boardGrain);
      let bestIdx = -1;
      let bestOrient: OrientationOption | null = null;
      let bestScore: number[] | null = null;

      for (let i = 0; i < board.free.length; i++) {
        const r = board.free[i];
        for (const orient of orientations) {
          if (orient.pw <= r.w + EPS && orient.ph <= r.h + EPS) {
            const sc = scoreRect(r, orient.pw, orient.ph);
            if (bestScore === null || compareTuple(sc, bestScore) < 0) {
              bestScore = sc;
              bestIdx = i;
              bestOrient = orient;
            }
          }
        }
      }

      if (bestIdx === -1 || !bestOrient) return false;

      const chosen = board.free[bestIdx];
      const px = chosen.x;
      const py = chosen.y;
      const w = bestOrient.pw;
      const h = bestOrient.ph;

      board.placed.push({
        ...p,
        x: px,
        y: py,
        pw: w,
        ph: h,
        rotated: bestOrient.rotated,
      });

      const newFree: FreeRect[] = [];
      for (let i = 0; i < board.free.length; i++) {
        const fr = board.free[i];
        if (
          px >= fr.x + fr.w - EPS ||
          px + w <= fr.x + EPS ||
          py >= fr.y + fr.h - EPS ||
          py + h <= fr.y + EPS
        ) {
          newFree.push(fr);
        } else {
          if (px > fr.x + EPS) {
            newFree.push({
              x: fr.x,
              y: fr.y,
              w: Math.round((px - fr.x) * 1000) / 1000,
              h: fr.h,
            });
          }
          if (px + w < fr.x + fr.w - EPS) {
            newFree.push({
              x: Math.round((px + w) * 1000) / 1000,
              y: fr.y,
              w: Math.round((fr.x + fr.w - (px + w)) * 1000) / 1000,
              h: fr.h,
            });
          }
          if (py > fr.y + EPS) {
            newFree.push({
              x: fr.x,
              y: fr.y,
              w: fr.w,
              h: Math.round((py - fr.y) * 1000) / 1000,
            });
          }
          if (py + h < fr.y + fr.h - EPS) {
            newFree.push({
              x: fr.x,
              y: Math.round((py + h) * 1000) / 1000,
              w: fr.w,
              h: Math.round((fr.y + fr.h - (py + h)) * 1000) / 1000,
            });
          }
        }
      }

      const pruned: FreeRect[] = [];
      for (let i = 0; i < newFree.length; i++) {
        const a = newFree[i];
        if (a.w < 0.5 || a.h < 0.5) continue;
        let contained = false;
        for (let j = 0; j < newFree.length; j++) {
          if (i === j) continue;
          const b = newFree[j];
          if (
            a.x >= b.x - EPS &&
            a.y >= b.y - EPS &&
            a.x + a.w <= b.x + b.w + EPS &&
            a.y + a.h <= b.y + b.h + EPS
          ) {
            contained = true;
            break;
          }
        }
        if (!contained) pruned.push(a);
      }

      board.free = pruned;
      return true;
    }

    for (let i = 0; i < sortedPieces.length; i++) {
      const p = sortedPieces[i];
      let done = false;
      for (let bIdx = 0; bIdx < boards.length; bIdx++) {
        if (placeInBoard(boards[bIdx], p)) {
          done = true;
          break;
        }
      }
      if (!done) {
        const nb = createBoard();
        if (placeInBoard(nb, p)) {
          boards.push(nb);
        }
      }
    }

    return boards;
  }

  const sortStrategies: ExpandedPiece[][] = [
    [...piecesList].sort((a, b) => b.gh - a.gh || b.gw - a.gw),
    [...piecesList].sort((a, b) => b.gw * b.gh - a.gw * a.gh),
    [...piecesList].sort((a, b) => b.gw + b.gh - (a.gw + a.gh)),
    [...piecesList].sort((a, b) => Math.max(b.gw, b.gh) - Math.max(a.gw, a.gh)),
  ];

  const modes: ScoreMode[] = ['bssf', 'baf', 'blsf', 'bl'];
  let bestBoards: Array<{free: FreeRect[]; placed: PlacedPiece[]}> | null = null;
  let bestLastBoardMaxFree = -1;

  for (const mode of modes) {
    for (const strat of sortStrategies) {
      const res = runMaxRects(strat, mode);
      const lastBoard = res[res.length - 1];
      const maxFree =
        lastBoard && lastBoard.free.length
          ? Math.max(...lastBoard.free.map((r) => r.w * r.h))
          : 0;

      if (
        !bestBoards ||
        res.length < bestBoards.length ||
        (res.length === bestBoards.length && maxFree > bestLastBoardMaxFree)
      ) {
        bestBoards = res;
        bestLastBoardMaxFree = maxFree;
      }
    }
  }

  const boardAreaCm2 = boardW * boardH;
  return (bestBoards || []).map((b) => {
    const usedAreaCm2 = b.placed.reduce((acc, p) => acc + p.pw * p.ph, 0);
    return {
      ...b,
      usedAreaCm2,
      utilizationPct: boardAreaCm2 > 0 ? (usedAreaCm2 / boardAreaCm2) * 100 : 0,
    };
  });
}

export function calculateEdgeMetersForItem(
  gw: number,
  gh: number,
  qty: number,
  edges: EdgeBanding
): number {
  let perPieceCm = 0;
  if (edges.top) perPieceCm += gw;
  if (edges.bottom) perPieceCm += gw;
  if (edges.left) perPieceCm += gh;
  if (edges.right) perPieceCm += gh;
  return (perPieceCm * qty) / 100;
}

export function computeMaterialPack(material: MaterialSheet): MaterialPackResult {
  const boardW = material.boardW > 0 ? material.boardW : 122;
  const boardH = material.boardH > 0 ? material.boardH : 244;
  const allowance = Number.isFinite(material.allowance) ? material.allowance : 0;

  const allPieces: ExpandedPiece[] = [];
  const oversized: string[] = [];
  let totalQty = 0;
  let totalAreaM2 = 0;
  let validRowCount = 0;
  let netEdgeMeters = 0;

  material.items.forEach((item, idx) => {
    const wNum = typeof item.w === 'number' ? item.w : parseFloat(String(item.w));
    const hNum = typeof item.h === 'number' ? item.h : parseFloat(String(item.h));
    const qtyNum = Number.isFinite(item.qty) ? Math.max(0, Math.floor(item.qty)) : 0;
    const pGrain = item.grain || 'length';

    if (!Number.isNaN(wNum) && wNum > 0 && !Number.isNaN(hNum) && hNum > 0 && qtyNum > 0) {
      validRowCount++;
      const gw = Math.round((wNum + allowance) * 100) / 100;
      const gh = Math.round((hNum + allowance) * 100) / 100;
      totalQty += qtyNum;
      totalAreaM2 += (gw * gh * qtyNum) / 10000;
      netEdgeMeters += calculateEdgeMetersForItem(gw, gh, qtyNum, item.edges);

      const allowed = getAllowedOrientations(gw, gh, pGrain, material.boardGrain);
      const fits = allowed.some((o) => o.pw <= boardW + EPS && o.ph <= boardH + EPS);

      if (!fits) {
        const gLabel = pGrain === 'length' ? 'طولي' : pGrain === 'width' ? 'عرضي' : 'حر';
        oversized.push(`${wNum}×${hNum} (${gLabel})`);
      } else {
        for (let q = 0; q < qtyNum; q++) {
          allPieces.push({
            pieceKey: `${item.id}#${q}`,
            rowIdx: idx,
            itemId: item.id,
            copyIdx: q,
            w: wNum,
            h: hNum,
            gw,
            gh,
            grain: pGrain,
            edges: item.edges,
            note: item.note || '',
            label: `${gw}×${gh}`,
          });
        }
      }
    }
  });

  const boards = packPieces(allPieces, boardW, boardH, material.boardGrain);
  const boardsCount = boards.length;

  const rowBoardsMap: Record<string, number[]> = {};
  const placedKeys = new Set<string>();

  boards.forEach((b, bIdx) => {
    b.placed.forEach((p) => {
      placedKeys.add(p.pieceKey);
      if (!rowBoardsMap[p.itemId]) rowBoardsMap[p.itemId] = [];
      if (!rowBoardsMap[p.itemId].includes(bIdx + 1)) {
        rowBoardsMap[p.itemId].push(bIdx + 1);
      }
    });
  });

  Object.keys(rowBoardsMap).forEach((k) => {
    rowBoardsMap[k].sort((a, b) => a - b);
  });

  const singleBoardAreaM2 = (boardW * boardH) / 10000;
  const totalBoardAreaM2 = boardsCount * singleBoardAreaM2;
  const efficiencyPct = totalBoardAreaM2 > 0 ? (totalAreaM2 / totalBoardAreaM2) * 100 : 0;
  const wastePct = totalBoardAreaM2 > 0 ? Math.max(0, 100 - efficiencyPct) : 0;

  const wasteFactor = 1 + (Math.max(0, material.edgeWastePct || 0) / 100);
  const grossEdgeMeters = netEdgeMeters * wasteFactor;

  const cutSet = new Set(material.cutPieceKeys || []);
  let cutCount = 0;
  placedKeys.forEach((k) => {
    if (cutSet.has(k)) cutCount++;
  });

  return {
    boards,
    boardsCount,
    oversized,
    rowBoardsMap,
    totalQty,
    validRowCount,
    totalAreaM2,
    singleBoardAreaM2,
    efficiencyPct,
    wastePct,
    netEdgeMeters,
    grossEdgeMeters,
    totalPlacedPieces: placedKeys.size,
    cutCount,
  };
}

export function calculateMaterialCosts(
  material: MaterialSheet,
  pack: MaterialPackResult
): MaterialCostSummary {
  const boardsCost = pack.boardsCount * Math.max(0, material.boardPrice || 0);
  const edgeCost = pack.grossEdgeMeters * Math.max(0, material.edgePricePerMeter || 0);
  const cuttingCost = pack.boardsCount * Math.max(0, material.cuttingFeePerBoard || 0);
  return {
    boardsCost,
    edgeCost,
    cuttingCost,
    totalCost: boardsCost + edgeCost + cuttingCost,
  };
}

export function formatGrainLabel(grain: GrainDirection): string {
  if (grain === 'length') return 'طولي ↕';
  if (grain === 'width') return 'عرضي ↔';
  return 'حر ↻';
}

export function formatBoardGrainLabel(grain: BoardGrain, boardW: number, boardH: number): string {
  if (grain === 'length') return `ثمرة طولي ↕ (${boardH} سم)`;
  if (grain === 'width') return `ثمرة عرضي ↔ (${boardW} سم)`;
  return 'سادة / بدون ثمرة (تدوير حر)';
}

export function countActiveEdges(edges: EdgeBanding): number {
  return (edges.top ? 1 : 0) + (edges.bottom ? 1 : 0) + (edges.left ? 1 : 0) + (edges.right ? 1 : 0);
}
