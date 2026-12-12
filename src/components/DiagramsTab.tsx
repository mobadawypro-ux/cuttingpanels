import React, {useMemo, useState} from 'react';
import {
  Check,
  CheckCheck,
  Maximize2,
  RotateCcw,
  Share2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {formatBoardGrainLabel, formatGrainLabel} from '../engine/packer';
import {MaterialPackResult, MaterialSheet, PackedBoard, PlacedPiece} from '../types/cutting';
import {getWoodPieceStyle} from '../utils/colorUtils';
import {exportOrShareBoardPng} from '../utils/exportShare';

interface DiagramsTabProps {
  projectName: string;
  material: MaterialSheet;
  pack: MaterialPackResult;
  onTogglePieceCut: (pieceKey: string) => void;
  onSetBoardPiecesCut: (pieceKeys: string[], markCut: boolean) => void;
  onResetAllCut: () => void;
  onNotify: (msg: string) => void;
}

function getEdgeLinesForPlaced(p: PlacedPiece) {
  return {
    top: p.rotated ? p.edges.left : p.edges.top,
    bottom: p.rotated ? p.edges.right : p.edges.bottom,
    left: p.rotated ? p.edges.bottom : p.edges.left,
    right: p.rotated ? p.edges.top : p.edges.right,
  };
}

export const DiagramsTab: React.FC<DiagramsTabProps> = ({
  projectName,
  material,
  pack,
  onTogglePieceCut,
  onSetBoardPiecesCut,
  onResetAllCut,
  onNotify,
}) => {
  const [zoomBoardIdx, setZoomBoardIdx] = useState<number | null>(null);
  const [zoomLevel, setZoomLevel] = useState<number>(1.35);
  const [selectedPiece, setSelectedPiece] = useState<PlacedPiece | null>(null);
  const [exportingIdx, setExportingIdx] = useState<number | null>(null);

  const cutSet = useMemo(() => new Set(material.cutPieceKeys || []), [material.cutPieceKeys]);
  const woodStyle = useMemo(() => getWoodPieceStyle(material.swatchColor), [material.swatchColor]);
  const boardW = material.boardW > 0 ? material.boardW : 122;
  const boardH = material.boardH > 0 ? material.boardH : 244;
  const aspectRatio = boardH / boardW;

  const progressPct =
    pack.totalPlacedPieces > 0
      ? Math.round((pack.cutCount / pack.totalPlacedPieces) * 100)
      : 0;

  const handleShareBoard = async (board: PackedBoard, idx: number) => {
    setExportingIdx(idx);
    try {
      const res = await exportOrShareBoardPng(material, board, idx, projectName, cutSet);
      if (res === 'shared') {
        onNotify(`تم تجهيز صورة اللوح رقم (${idx + 1}) للمشاركة`);
      } else if (res === 'downloaded') {
        onNotify(`تم حفظ صورة اللوح رقم (${idx + 1}) بنجاح`);
      } else {
        onNotify('تعذر إنشاء صورة اللوح');
      }
    } finally {
      setExportingIdx(null);
    }
  };

  const openWorkshopZoom = (idx: number) => {
    setZoomBoardIdx(idx);
    setZoomLevel(1.4);
    setSelectedPiece(null);
  };

  const renderBoardCanvas = (
    board: PackedBoard,
    canvasWidthPx: number,
    interactiveLarge: boolean
  ) => {
    const canvasHeightPx = Math.round(canvasWidthPx * aspectRatio);

    return (
      <div
        className="relative waste-hatch border-2 border-ink/80 select-none shrink-0"
        style={{
          width: `${canvasWidthPx}px`,
          height: `${canvasHeightPx}px`,
          direction: 'ltr',
        }}
      >
        {board.placed.map((p) => {
          const leftPct = (p.x / boardW) * 100;
          const topPct = (p.y / boardH) * 100;
          const widthPct = (p.pw / boardW) * 100;
          const heightPct = (p.ph / boardH) * 100;
          const isCut = cutSet.has(p.pieceKey);
          const isSelected = selectedPiece?.pieceKey === p.pieceKey;
          const edgeSides = getEdgeLinesForPlaced(p);

          let surfaceClasses = 'hover:brightness-95';
          let inlineColors: React.CSSProperties = {
            backgroundColor: woodStyle.bg,
            borderColor: woodStyle.border,
            color: woodStyle.text,
          };
          let edgeColor = woodStyle.edgeLine;

          if (isCut) {
            surfaceClasses =
              'bg-[#D2EBD9] border-[#1F6E4A] text-[#12452D] hover:brightness-95';
            inlineColors = {};
            edgeColor = '#1F6E4A';
          } else if (p.grain === 'width') {
            surfaceClasses =
              'bg-[#DCE8F7] border-[#2B5B9E] text-[#1B3A68] hover:brightness-95';
            inlineColors = {};
            edgeColor = '#2B5B9E';
          } else if (p.grain === 'free') {
            surfaceClasses =
              'bg-[#E1F0E7] border-[#2A6F4B] text-[#17422B] hover:brightness-95';
            inlineColors = {};
            edgeColor = '#2A6F4B';
          }

          return (
            <button
              key={p.pieceKey}
              type="button"
              onClick={() => {
                onTogglePieceCut(p.pieceKey);
                if (interactiveLarge) {
                  setSelectedPiece(p);
                }
              }}
              title={`${p.label} سم | ${formatGrainLabel(p.grain)}${
                p.rotated ? ' (مدوّر 90°)' : ''
              }${p.note ? ' — ' + p.note : ''} | اضغط لتعليم القص`}
              className={`absolute border flex flex-col items-center justify-center text-center overflow-hidden transition cursor-pointer ${surfaceClasses} ${
                isSelected ? 'ring-2 ring-walnut z-10' : ''
              }`}
              style={{
                ...inlineColors,
                left: `${leftPct}%`,
                top: `${topPct}%`,
                width: `${widthPct}%`,
                height: `${heightPct}%`,
              }}
            >
              {/* PVC Edge Banding Visual Lines */}
              {edgeSides.top && (
                <span
                  className="pointer-events-none absolute top-0 left-0 right-0 h-[3px]"
                  style={{backgroundColor: edgeColor}}
                />
              )}
              {edgeSides.bottom && (
                <span
                  className="pointer-events-none absolute bottom-0 left-0 right-0 h-[3px]"
                  style={{backgroundColor: edgeColor}}
                />
              )}
              {edgeSides.left && (
                <span
                  className="pointer-events-none absolute top-0 bottom-0 left-0 w-[3px]"
                  style={{backgroundColor: edgeColor}}
                />
              )}
              {edgeSides.right && (
                <span
                  className="pointer-events-none absolute top-0 bottom-0 right-0 w-[3px]"
                  style={{backgroundColor: edgeColor}}
                />
              )}

              <div
                className={`font-mono font-bold leading-tight px-0.5 tabular-nums flex items-center gap-0.5 ${
                  interactiveLarge ? 'text-xs' : 'text-[10px]'
                }`}
              >
                {isCut && <Check className="w-3 h-3 shrink-0 stroke-[3]" />}
                <span>{p.label}</span>
              </div>

              {p.ph >= 24 && (
                <div
                  className={`font-sans font-bold opacity-85 leading-none mt-0.5 ${
                    interactiveLarge ? 'text-[11px]' : 'text-[9px]'
                  }`}
                >
                  {formatGrainLabel(p.grain)}
                  {p.rotated ? ' 90°' : ''}
                </div>
              )}
            </button>
          );
        })}
      </div>
    );
  };

  if (pack.boards.length === 0) {
    return (
      <div className="rounded-2xl bg-surface border border-dashed border-border-warm p-10 text-center space-y-2">
        <div className="text-base font-extrabold text-ink">لا توجد مقاسات للرسم بعد</div>
        <p className="text-sm text-ink-muted">
          أضف المقاسات في تبويب «المقاسات» وسيظهر مخطط التقطيع التفاعلي هنا فوراً.
        </p>
      </div>
    );
  }

  const activeZoomBoard = zoomBoardIdx !== null ? pack.boards[zoomBoardIdx] : null;

  return (
    <div className="space-y-4">
      {/* Workshop Cutting Progress Header */}
      <section className="rounded-2xl bg-surface border border-border-warm p-4 space-y-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h2 className="text-base font-extrabold text-ink">وضع الورشة ومخطط التقطيع</h2>
            <p className="text-xs font-semibold text-ink-muted mt-0.5">
              اضغط على أي قطعة فوق اللوح لتعليمها «تم القص ✓» أثناء العمل على المنشار
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const allKeys = pack.boards.flatMap((b) => b.placed.map((p) => p.pieceKey));
                onSetBoardPiecesCut(allKeys, true);
              }}
              className="min-h-[40px] px-3 rounded-xl bg-workshop-green-soft text-workshop-green text-xs font-bold inline-flex items-center gap-1.5 hover:bg-emerald-100 transition cursor-pointer whitespace-nowrap"
            >
              <CheckCheck className="w-4 h-4" />
              <span>تم قص الكل</span>
            </button>

            {pack.cutCount > 0 && (
              <button
                type="button"
                onClick={onResetAllCut}
                className="min-h-[40px] px-3 rounded-xl border border-border-warm bg-surface text-ink-muted hover:text-ink text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>تصفير</span>
              </button>
            )}
          </div>
        </div>

        {/* Progress Bar */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold tabular-nums">
            <span className="text-workshop-green">
              تم قص {pack.cutCount} من {pack.totalPlacedPieces} قطعة
            </span>
            <span className="text-ink-muted">{progressPct}%</span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-surface-subtle overflow-hidden">
            <div
              className="h-full bg-workshop-green transition-all duration-200 rounded-full"
              style={{width: `${progressPct}%`}}
            />
          </div>
        </div>

        {/* Quiet inline legend (no pill boxes) */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-2 border-t border-border-warm/70 text-xs font-semibold text-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="w-3.5 h-3.5 rounded-xs border border-black/20"
              style={{backgroundColor: material.swatchColor}}
            />
            لون الخامة ({material.name}
            {material.woodCode ? ` · ${material.woodCode}` : ''})
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-xs bg-[#DCE8F7] border border-[#2B5B9E]" />
            ثمرة عرضي ↔
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-xs bg-[#D2EBD9] border border-[#1F6E4A]" />
            تم القص ✓
          </span>
        </div>
      </section>

      {/* Boards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {pack.boards.map((board, bIdx) => {
          const boardCutCount = board.placed.filter((p) => cutSet.has(p.pieceKey)).length;
          const boardDone = boardCutCount === board.placed.length && board.placed.length > 0;

          // Group pieces on this board for quick checklist summary
          const grouped = new Map<
            string,
            {label: string; grain: string; keys: string[]; cutKeys: number}
          >();
          board.placed.forEach((p) => {
            const gLabel = formatGrainLabel(p.grain);
            const gKey = `${p.label}|${p.grain}`;
            const cur = grouped.get(gKey) || {label: p.label, grain: gLabel, keys: [], cutKeys: 0};
            cur.keys.push(p.pieceKey);
            if (cutSet.has(p.pieceKey)) cur.cutKeys++;
            grouped.set(gKey, cur);
          });

          return (
            <article
              key={bIdx}
              className="rounded-2xl bg-surface border border-border-warm p-4 flex flex-col gap-3"
            >
              {/* Board Header */}
              <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-border-warm/80">
                <div>
                  <h3 className="text-base font-extrabold text-ink flex items-center gap-1.5">
                    <span>اللوح رقم ({bIdx + 1})</span>
                    {boardDone && <Check className="w-4 h-4 text-workshop-green stroke-[3]" />}
                  </h3>
                  <div className="text-xs font-bold text-ink-muted tabular-nums mt-0.5">
                    {board.placed.length} قطعة · استغلال {board.utilizationPct.toFixed(0)}% · مقصوص{' '}
                    <span className="text-workshop-green">
                      {boardCutCount}/{board.placed.length}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openWorkshopZoom(bIdx)}
                    className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl border border-border-warm bg-canvas text-ink hover:bg-walnut-soft hover:text-walnut transition cursor-pointer"
                    title="تكبير اللوح وفتح وضع الورشة"
                    aria-label="تكبير اللوح"
                  >
                    <Maximize2 className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    disabled={exportingIdx === bIdx}
                    onClick={() => handleShareBoard(board, bIdx)}
                    className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl border border-border-warm bg-canvas text-ink hover:bg-walnut-soft hover:text-walnut transition cursor-pointer disabled:opacity-50"
                    title="مشاركة أو حفظ صورة اللوح PNG"
                    aria-label="مشاركة صورة اللوح"
                  >
                    <Share2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="text-xs font-bold text-amber-warn bg-amber-soft px-3 py-1.5 rounded-xl text-center">
                {formatBoardGrainLabel(material.boardGrain, boardW, boardH)}
              </div>

              {/* Board Diagram Canvas */}
              <div className="flex justify-center py-1 overflow-x-auto">
                {renderBoardCanvas(board, 256, false)}
              </div>

              {/* Interactive Checklist for this Board */}
              <div className="rounded-xl bg-canvas border border-border-warm/80 p-3 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-extrabold text-ink-muted mb-1">
                  <span>قطع هذا اللوح (اضغط للتعليم):</span>
                  <button
                    type="button"
                    onClick={() =>
                      onSetBoardPiecesCut(
                        board.placed.map((p) => p.pieceKey),
                        !boardDone
                      )
                    }
                    className="text-walnut hover:underline cursor-pointer"
                  >
                    {boardDone ? 'إلغاء الكل' : 'تعليم اللوح بالكامل'}
                  </button>
                </div>

                <ul className="divide-y divide-border-warm/60">
                  {Array.from(grouped.values()).map((grp) => {
                    const allGroupCut = grp.cutKeys === grp.keys.length;
                    return (
                      <li key={`${grp.label}-${grp.grain}`}>
                        <button
                          type="button"
                          onClick={() => {
                            const nextUncut = grp.keys.find((k) => !cutSet.has(k));
                            if (nextUncut) {
                              onTogglePieceCut(nextUncut);
                            } else {
                              onSetBoardPiecesCut(grp.keys, false);
                            }
                          }}
                          className="w-full min-h-[38px] py-1.5 flex items-center justify-between gap-2 text-xs text-right hover:bg-surface/80 rounded-lg px-1.5 transition cursor-pointer"
                        >
                          <span
                            className={`font-bold tabular-nums ${
                              allGroupCut ? 'line-through text-workshop-green' : 'text-ink'
                            }`}
                          >
                            {grp.label} سم{' '}
                            <span className="font-semibold text-ink-muted">({grp.grain})</span>
                          </span>
                          <span
                            className={`font-extrabold tabular-nums whitespace-nowrap ${
                              allGroupCut ? 'text-workshop-green' : 'text-ink-muted'
                            }`}
                          >
                            {grp.cutKeys}/{grp.keys.length} {allGroupCut ? '✓' : ''}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </article>
          );
        })}
      </div>

      {/* Full-Screen Workshop Zoom Modal */}
      {activeZoomBoard && zoomBoardIdx !== null && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex flex-col"
          onClick={() => setZoomBoardIdx(null)}
        >
          <div
            className="flex flex-col h-full w-full max-w-4xl mx-auto bg-canvas sm:my-4 sm:rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Top Bar */}
            <div className="flex items-center justify-between gap-2 px-4 py-3 bg-surface border-b border-border-warm">
              <div>
                <h3 className="text-sm sm:text-base font-extrabold text-ink">
                  وضع الورشة — اللوح رقم ({zoomBoardIdx + 1})
                </h3>
                <p className="text-xs text-ink-muted font-semibold tabular-nums">
                  {boardW}×{boardH} سم · مقصوص{' '}
                  {activeZoomBoard.placed.filter((p) => cutSet.has(p.pieceKey)).length} من{' '}
                  {activeZoomBoard.placed.length}
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setZoomLevel((z) => Math.max(0.9, +(z - 0.25).toFixed(2)))}
                  className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl border border-border-warm bg-canvas text-ink cursor-pointer"
                  aria-label="تصغير"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <span className="text-xs font-extrabold tabular-nums min-w-[44px] text-center text-ink">
                  {Math.round(zoomLevel * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoomLevel((z) => Math.min(2.6, +(z + 0.25).toFixed(2)))}
                  className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl border border-border-warm bg-canvas text-ink cursor-pointer"
                  aria-label="تكبير"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoomBoardIdx(null)}
                  className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl bg-surface-subtle text-ink cursor-pointer mr-1"
                  aria-label="إغلاق"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Scrollable Zoom Area */}
            <div className="flex-1 overflow-auto p-5 flex justify-center items-start">
              {renderBoardCanvas(activeZoomBoard, Math.round(280 * zoomLevel), true)}
            </div>

            {/* Bottom Selected Piece Inspector */}
            <div className="px-4 py-3 bg-surface border-t border-border-warm flex items-center justify-between gap-3 flex-wrap">
              {selectedPiece ? (
                <div className="text-xs sm:text-sm font-bold text-ink">
                  القطعة المحددة:{' '}
                  <span className="font-mono text-walnut-dark">{selectedPiece.label} سم</span> ·{' '}
                  {formatGrainLabel(selectedPiece.grain)}
                  {selectedPiece.rotated ? ' (مدوّرة 90°)' : ''}
                  {selectedPiece.note ? ` · ${selectedPiece.note}` : ''}
                </div>
              ) : (
                <div className="text-xs font-semibold text-ink-muted">
                  اضغط على أي قطعة على اللوح لتبديل حالتها (تم القص ✓)
                </div>
              )}

              <button
                type="button"
                onClick={() => handleShareBoard(activeZoomBoard, zoomBoardIdx)}
                className="min-h-[42px] px-4 rounded-xl bg-walnut text-white text-xs font-bold inline-flex items-center gap-1.5 hover:bg-walnut-dark cursor-pointer whitespace-nowrap"
              >
                <Share2 className="w-4 h-4" />
                <span>مشاركة صورة اللوح</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
