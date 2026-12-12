import React from 'react';
import {
  calculateMaterialCosts,
  computeMaterialPack,
  countActiveEdges,
  formatBoardGrainLabel,
  formatGrainLabel,
} from '../engine/packer';
import {Project} from '../types/cutting';
import {getWoodPieceStyle} from '../utils/colorUtils';

interface PrintReportProps {
  project: Project;
}

export const PrintReport: React.FC<PrintReportProps> = ({project}) => {
  const summaries = project.materials.map((mat) => {
    const pack = computeMaterialPack(mat);
    const costs = calculateMaterialCosts(mat, pack);
    return {mat, pack, costs};
  });

  const grandBoards = summaries.reduce((s, x) => s + x.pack.boardsCount, 0);
  const grandEdge = summaries.reduce((s, x) => s + x.pack.grossEdgeMeters, 0);
  const grandCost = summaries.reduce((s, x) => s + x.costs.totalCost, 0);

  return (
    <div className="hidden print-only bg-white text-ink p-2 space-y-6">
      {/* Header */}
      <div className="border-b-2 border-ink pb-3 flex items-end justify-between">
        <div>
          <h1 className="text-xl font-extrabold text-ink">{project.name}</h1>
          <p className="text-xs text-ink-muted mt-0.5">
            {project.clientName ? `العميل: ${project.clientName} · ` : ''}
            تاريخ التقرير: {new Date().toLocaleDateString('ar-EG')}
          </p>
        </div>
        <div className="text-left text-xs font-bold tabular-nums">
          <div>إجمالي الألواح: {grandBoards} لوح</div>
          <div>إجمالي شريط الحرف: {grandEdge.toFixed(1)} متر</div>
          {grandCost > 0 && (
            <div>
              إجمالي التكلفة: {Math.round(grandCost).toLocaleString('ar-EG')} {project.currency}
            </div>
          )}
        </div>
      </div>

      {/* Each Material */}
      {summaries.map(({mat, pack, costs}, mIdx) => {
        const boardW = mat.boardW > 0 ? mat.boardW : 122;
        const boardH = mat.boardH > 0 ? mat.boardH : 244;
        const canvasW = 196;
        const canvasH = Math.round(canvasW * (boardH / boardW));
        const woodStyle = getWoodPieceStyle(mat.swatchColor);

        return (
          <div key={mat.id} className="space-y-4 pb-4 border-b border-border-warm">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-ink flex items-center gap-2">
                <span
                  className="inline-block w-4 h-4 rounded-xs border border-black/25"
                  style={{backgroundColor: mat.swatchColor}}
                />
                <span>
                  {mIdx + 1}. الخامة: {mat.name}
                  {mat.woodCode ? ` (كود: ${mat.woodCode})` : ''}
                </span>
              </h2>
              <div className="text-xs font-bold text-ink-muted tabular-nums">
                {boardH}×{boardW} سم · {formatBoardGrainLabel(mat.boardGrain, boardW, boardH)} · رفة +
                {mat.allowance} سم
              </div>
            </div>

            <div className="grid grid-cols-4 gap-2 text-xs border border-border-warm rounded-lg p-2.5 tabular-nums">
              <div>
                <div className="text-ink-muted">الألواح</div>
                <div className="font-extrabold text-sm">{pack.boardsCount} لوح</div>
              </div>
              <div>
                <div className="text-ink-muted">القطع والمساحة</div>
                <div className="font-extrabold text-sm">
                  {pack.totalQty} قطعة ({pack.totalAreaM2.toFixed(2)} م²)
                </div>
              </div>
              <div>
                <div className="text-ink-muted">الاستغلال / شريط الحرف</div>
                <div className="font-extrabold text-sm">
                  {pack.efficiencyPct.toFixed(1)}% · {pack.grossEdgeMeters.toFixed(1)} م
                </div>
              </div>
              <div>
                <div className="text-ink-muted">تكلفة الخامة</div>
                <div className="font-extrabold text-sm">
                  {costs.totalCost > 0
                    ? `${Math.round(costs.totalCost).toLocaleString('ar-EG')} ${project.currency}`
                    : '-'}
                </div>
              </div>
            </div>

            {/* Table */}
            <table className="w-full border-collapse text-[11px] tabular-nums">
              <thead>
                <tr className="bg-surface-subtle">
                  <th className="border border-border-warm p-1">م</th>
                  <th className="border border-border-warm p-1">العرض</th>
                  <th className="border border-border-warm p-1">الطول</th>
                  <th className="border border-border-warm p-1">العدد</th>
                  <th className="border border-border-warm p-1">الثمرة</th>
                  <th className="border border-border-warm p-1">شريط</th>
                  <th className="border border-border-warm p-1">اللوح</th>
                  <th className="border border-border-warm p-1">ملاحظة</th>
                </tr>
              </thead>
              <tbody>
                {mat.items
                  .filter((i) => Number(i.w) > 0 && Number(i.h) > 0 && i.qty > 0)
                  .map((it, idx) => (
                    <tr key={it.id}>
                      <td className="border border-border-warm p-1 text-center">{idx + 1}</td>
                      <td className="border border-border-warm p-1 text-center font-bold">{it.w}</td>
                      <td className="border border-border-warm p-1 text-center font-bold">{it.h}</td>
                      <td className="border border-border-warm p-1 text-center font-bold">
                        {it.qty}
                      </td>
                      <td className="border border-border-warm p-1 text-center">
                        {formatGrainLabel(it.grain)}
                      </td>
                      <td className="border border-border-warm p-1 text-center">
                        {countActiveEdges(it.edges)} جوانب
                      </td>
                      <td className="border border-border-warm p-1 text-center font-bold">
                        {(pack.rowBoardsMap[it.id] || []).join(' و ') || '-'}
                      </td>
                      <td className="border border-border-warm p-1 text-right">{it.note}</td>
                    </tr>
                  ))}
              </tbody>
            </table>

            {/* Diagrams */}
            {pack.boards.length > 0 && (
              <div className="grid grid-cols-3 gap-3">
                {pack.boards.map((board, bIdx) => (
                  <div
                    key={bIdx}
                    className="print-break-avoid border border-border-warm rounded-lg p-2 flex flex-col items-center gap-1.5"
                  >
                    <div className="w-full flex items-center justify-between text-[11px] font-extrabold">
                      <span>لوح ({bIdx + 1})</span>
                      <span className="text-ink-muted">
                        {board.placed.length} ق · {board.utilizationPct.toFixed(0)}%
                      </span>
                    </div>
                    <div
                      className="relative waste-hatch border border-ink"
                      style={{width: `${canvasW}px`, height: `${canvasH}px`, direction: 'ltr'}}
                    >
                      {board.placed.map((p) => (
                        <div
                          key={p.pieceKey}
                          className="absolute border flex items-center justify-center text-[8px] font-bold overflow-hidden"
                          style={{
                            backgroundColor: woodStyle.bg,
                            borderColor: woodStyle.border,
                            color: woodStyle.text,
                            left: `${(p.x / boardW) * 100}%`,
                            top: `${(p.y / boardH) * 100}%`,
                            width: `${(p.pw / boardW) * 100}%`,
                            height: `${(p.ph / boardH) * 100}%`,
                          }}
                        >
                          {p.label}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
