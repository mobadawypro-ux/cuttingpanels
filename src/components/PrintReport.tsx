import React from 'react';
import {
  calculateMaterialCosts,
  computeMaterialPack,
  countActiveEdges,
  formatBoardGrainLabel,
  formatGrainLabel,
} from '../engine/packer';
import {PlacedPiece, Project} from '../types/cutting';

interface PrintReportProps {
  project: Project;
  previewMode?: boolean;
}

function getEdgeSidesForPrint(p: PlacedPiece) {
  return {
    top: p.rotated ? p.edges.left : p.edges.top,
    bottom: p.rotated ? p.edges.right : p.edges.bottom,
    left: p.rotated ? p.edges.bottom : p.edges.left,
    right: p.rotated ? p.edges.top : p.edges.right,
  };
}

export const PrintReport: React.FC<PrintReportProps> = ({project, previewMode = false}) => {
  const summaries = project.materials.map((mat) => {
    const pack = computeMaterialPack(mat);
    const costs = calculateMaterialCosts(mat, pack);
    return {mat, pack, costs};
  });

  const grandBoards = summaries.reduce((s, x) => s + x.pack.boardsCount, 0);
  const grandPieces = summaries.reduce((s, x) => s + x.pack.totalQty, 0);
  const grandEdge = summaries.reduce((s, x) => s + x.pack.grossEdgeMeters, 0);
  const grandCost = summaries.reduce((s, x) => s + x.costs.totalCost, 0);

  return (
    <div
      className={
        previewMode
          ? 'block bg-white text-[#1F1C18] p-4 sm:p-6 space-y-6'
          : 'hidden print:block print-only bg-white text-[#1F1C18]'
      }
      dir="rtl"
    >
      {/* Page 1: Executive Summary & Cut Tables */}
      <div className="space-y-5">
        <header className="border-b-2 border-[#1F1C18] pb-3 flex items-end justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-xl font-extrabold text-[#1F1C18]">
              بيان ومخطط تقطيع الألواح — {project.name}
            </h1>
            <p className="text-xs font-semibold text-[#5A5248] mt-1">
              {project.clientName ? `العميل: ${project.clientName} · ` : ''}
              عدد الخامات: {project.materials.length} · التاريخ:{' '}
              {new Date().toLocaleDateString('ar-EG')}
            </p>
          </div>

          <div className="text-left text-xs font-extrabold text-[#1F1C18] tabular-nums space-y-0.5">
            <div>
              إجمالي الألواح: {grandBoards} لوح · إجمالي القطع: {grandPieces} قطعة
            </div>
            <div>إجمالي شريط الحرف (PVC): {grandEdge.toFixed(1)} متر</div>
            {grandCost > 0 && (
              <div>
                الإجمالي التقديري: {Math.round(grandCost).toLocaleString('ar-EG')} {project.currency}
              </div>
            )}
          </div>
        </header>

        {summaries.map(({mat, pack, costs}, mIdx) => {
          const boardW = mat.boardW > 0 ? mat.boardW : 122;
          const boardH = mat.boardH > 0 ? mat.boardH : 244;
          const validItems = mat.items.filter(
            (i) => Number(i.w) > 0 && Number(i.h) > 0 && i.qty > 0
          );

          return (
            <section
              key={mat.id}
              className={`space-y-3 ${mIdx > 0 ? 'pt-4 border-t border-[#D6CEC2]' : ''}`}
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h2 className="text-base font-extrabold text-[#1F1C18] flex items-center gap-2">
                  <span
                    className="inline-block w-5 h-5 rounded border border-black/30 shrink-0"
                    style={{backgroundColor: mat.swatchColor}}
                  />
                  <span>
                    {mIdx + 1}. الخامة: {mat.name}
                    {mat.woodCode ? ` (كود: ${mat.woodCode})` : ''}
                  </span>
                </h2>
                <div className="text-xs font-bold text-[#5A5248] tabular-nums">
                  مقاس اللوح: {boardH}×{boardW} سم ·{' '}
                  {formatBoardGrainLabel(mat.boardGrain, boardW, boardH)}
                  {mat.allowance > 0 ? ` · رفة +${mat.allowance} سم` : ''}
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2 text-xs border border-[#D6CEC2] rounded-lg p-2.5 bg-[#FAF8F5] tabular-nums">
                <div>
                  <div className="text-[#665E54] font-semibold">عدد الألواح</div>
                  <div className="font-extrabold text-sm text-[#1F1C18]">{pack.boardsCount} لوح</div>
                </div>
                <div>
                  <div className="text-[#665E54] font-semibold">القطع والمساحة</div>
                  <div className="font-extrabold text-sm text-[#1F1C18]">
                    {pack.totalQty} قطعة ({pack.totalAreaM2.toFixed(2)} م²)
                  </div>
                </div>
                <div>
                  <div className="text-[#665E54] font-semibold">الاستغلال / شريط PVC</div>
                  <div className="font-extrabold text-sm text-[#1F1C18]">
                    {pack.efficiencyPct.toFixed(1)}% · {pack.grossEdgeMeters.toFixed(1)} م
                  </div>
                </div>
                <div>
                  <div className="text-[#665E54] font-semibold">التكلفة التقديرية</div>
                  <div className="font-extrabold text-sm text-[#1F1C18]">
                    {costs.totalCost > 0
                      ? `${Math.round(costs.totalCost).toLocaleString('ar-EG')} ${project.currency}`
                      : 'غير مسعّر'}
                  </div>
                </div>
              </div>

              <table className="w-full border-collapse text-[11px] tabular-nums">
                <thead>
                  <tr className="bg-[#EFECE6] text-[#1F1C18] font-extrabold">
                    <th className="border border-[#CFC6B8] py-1.5 px-1.5 text-center w-8">م</th>
                    <th className="border border-[#CFC6B8] py-1.5 px-1.5 text-center">العرض (سم)</th>
                    <th className="border border-[#CFC6B8] py-1.5 px-1.5 text-center">الطول (سم)</th>
                    <th className="border border-[#CFC6B8] py-1.5 px-1.5 text-center">العدد</th>
                    <th className="border border-[#CFC6B8] py-1.5 px-1.5 text-center">الثمرة</th>
                    <th className="border border-[#CFC6B8] py-1.5 px-1.5 text-center">شريط الحرف</th>
                    <th className="border border-[#CFC6B8] py-1.5 px-1.5 text-center">المساحة (م²)</th>
                    <th className="border border-[#CFC6B8] py-1.5 px-1.5 text-center">اللوح</th>
                    <th className="border border-[#CFC6B8] py-1.5 px-2 text-right">ملاحظة</th>
                  </tr>
                </thead>
                <tbody>
                  {validItems.map((it, idx) => {
                    const gw = Number(it.w) + mat.allowance;
                    const gh = Number(it.h) + mat.allowance;
                    const area = ((gw * gh * it.qty) / 10000).toFixed(3);
                    const edgesCount = countActiveEdges(it.edges);
                    const sideList: string[] = [];
                    if (it.edges.top) sideList.push('أعلى');
                    if (it.edges.bottom) sideList.push('أسفل');
                    if (it.edges.right) sideList.push('يمين');
                    if (it.edges.left) sideList.push('يسار');

                    return (
                      <tr key={it.id} className={idx % 2 === 1 ? 'bg-[#FAF9F7]' : 'bg-white'}>
                        <td className="border border-[#CFC6B8] py-1 px-1 text-center">{idx + 1}</td>
                        <td className="border border-[#CFC6B8] py-1 px-1 text-center font-bold">
                          {it.w}
                        </td>
                        <td className="border border-[#CFC6B8] py-1 px-1 text-center font-bold">
                          {it.h}
                        </td>
                        <td className="border border-[#CFC6B8] py-1 px-1 text-center font-bold">
                          {it.qty}
                        </td>
                        <td className="border border-[#CFC6B8] py-1 px-1 text-center">
                          {formatGrainLabel(it.grain)}
                        </td>
                        <td className="border border-[#CFC6B8] py-1 px-1 text-center">
                          {edgesCount === 4
                            ? '4 جوانب'
                            : sideList.length > 0
                              ? sideList.join('، ')
                              : 'بدون'}
                        </td>
                        <td className="border border-[#CFC6B8] py-1 px-1 text-center font-mono">
                          {area}
                        </td>
                        <td className="border border-[#CFC6B8] py-1 px-1 text-center font-bold">
                          {(pack.rowBoardsMap[it.id] || []).length > 0
                            ? `لوح ${(pack.rowBoardsMap[it.id] || []).join(' و ')}`
                            : '-'}
                        </td>
                        <td className="border border-[#CFC6B8] py-1 px-2 text-right">{it.note}</td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="bg-[#EFECE6] font-extrabold text-[#1F1C18]">
                    <td colSpan={3} className="border border-[#CFC6B8] py-1.5 px-2 text-right">
                      الإجمالي الكلي
                    </td>
                    <td className="border border-[#CFC6B8] py-1.5 px-1 text-center">
                      {pack.totalQty}
                    </td>
                    <td className="border border-[#CFC6B8] py-1.5 px-1 text-center">-</td>
                    <td className="border border-[#CFC6B8] py-1.5 px-1 text-center">
                      {pack.grossEdgeMeters.toFixed(1)} م
                    </td>
                    <td className="border border-[#CFC6B8] py-1.5 px-1 text-center">
                      {pack.totalAreaM2.toFixed(2)} م²
                    </td>
                    <td className="border border-[#CFC6B8] py-1.5 px-1 text-center">
                      {pack.boardsCount} لوح
                    </td>
                    <td className="border border-[#CFC6B8] py-1.5 px-2" />
                  </tr>
                </tfoot>
              </table>
            </section>
          );
        })}
      </div>

      {/* Dedicated Full-Page A4 Sheet For Every Single Board */}
      {summaries.map(({mat, pack}) => {
        const boardW = mat.boardW > 0 ? mat.boardW : 122;
        const boardH = mat.boardH > 0 ? mat.boardH : 244;

        // Scale each board cleanly to fill a full A4 page with header + bottom summary strip
        const maxBoxW = previewMode ? 520 : 680;
        const maxBoxH = previewMode ? 680 : 810;
        const scale = Math.min(maxBoxW / boardW, maxBoxH / boardH);
        const canvasW = Math.round(boardW * scale);
        const canvasH = Math.round(boardH * scale);

        return pack.boards.map((board, bIdx) => {
          const summaryMap = new Map<string, number>();
          board.placed.forEach((p) => {
            const key = `${p.label} سم (${formatGrainLabel(p.grain)})`;
            summaryMap.set(key, (summaryMap.get(key) || 0) + 1);
          });

          return (
            <section
              key={`${mat.id}-board-${bIdx}`}
              className={`print-page-break print-break-avoid flex flex-col justify-between gap-3 ${
                previewMode ? 'pt-6 mt-6 border-t-2 border-dashed border-[#CFC6B8]' : ''
              }`}
              style={!previewMode ? {minHeight: '274mm'} : undefined}
            >
              {/* Full-Page Board Header */}
              <div className="border-b-2 border-[#1F1C18] pb-2 flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2.5">
                  <span
                    className="inline-block w-6 h-6 rounded border border-black/30 shrink-0"
                    style={{backgroundColor: mat.swatchColor}}
                  />
                  <div>
                    <h2 className="text-lg font-extrabold text-[#1F1C18] leading-tight">
                      اللوح رقم ({bIdx + 1}) من ({pack.boardsCount}) — {mat.name}
                      {mat.woodCode ? ` [${mat.woodCode}]` : ''}
                    </h2>
                    <div className="text-xs font-bold text-[#5A5248] tabular-nums">
                      {project.name}
                      {project.clientName ? ` · العميل: ${project.clientName}` : ''} ·{' '}
                      {formatBoardGrainLabel(mat.boardGrain, boardW, boardH)}
                    </div>
                  </div>
                </div>

                <div className="text-left text-xs font-extrabold text-[#1F1C18] tabular-nums">
                  <div>
                    مقاس اللوح: {boardH} × {boardW} سم
                  </div>
                  <div className="text-[#5A5248]">
                    {board.placed.length} قطعة · استغلال {board.utilizationPct.toFixed(1)}%
                  </div>
                </div>
              </div>

              {/* Full-Size Centered Board Canvas */}
              <div className="flex-1 flex flex-col items-center justify-center py-1">
                <div className="text-[11px] font-extrabold text-[#5A5248] mb-1 tabular-nums">
                  العرض: {boardW} سم
                </div>
                <div className="flex items-center gap-2 max-w-full overflow-x-auto">
                  <div
                    className="relative waste-hatch border-2 border-[#1F1C18] shrink-0"
                    style={{
                      width: `${canvasW}px`,
                      height: `${canvasH}px`,
                      direction: 'ltr',
                    }}
                  >
                    {board.placed.map((p) => {
                      const edgeSides = getEdgeSidesForPrint(p);
                      const piecePxW = p.pw * scale;
                      const piecePxH = p.ph * scale;
                      const isLarge = piecePxW >= 95 && piecePxH >= 65;

                      return (
                        <div
                          key={p.pieceKey}
                          className="absolute border-[1.5px] flex flex-col items-center justify-center text-center overflow-hidden px-1"
                          style={{
                            backgroundColor: '#FFFFFF',
                            borderColor: '#1F1C18',
                            borderStyle: p.grain === 'width' ? 'dashed' : 'solid',
                            color: '#000000',
                            left: `${(p.x / boardW) * 100}%`,
                            top: `${(p.y / boardH) * 100}%`,
                            width: `${(p.pw / boardW) * 100}%`,
                            height: `${(p.ph / boardH) * 100}%`,
                          }}
                        >
                          {edgeSides.top && (
                            <span className="absolute top-0 left-0 right-0 h-[4px] bg-[#1F1C18]" />
                          )}
                          {edgeSides.bottom && (
                            <span className="absolute bottom-0 left-0 right-0 h-[4px] bg-[#1F1C18]" />
                          )}
                          {edgeSides.left && (
                            <span className="absolute top-0 bottom-0 left-0 w-[4px] bg-[#1F1C18]" />
                          )}
                          {edgeSides.right && (
                            <span className="absolute top-0 bottom-0 right-0 w-[4px] bg-[#1F1C18]" />
                          )}

                          <div
                            className={`font-mono font-extrabold text-black tabular-nums leading-tight ${
                              isLarge ? 'text-sm' : 'text-[11px]'
                            }`}
                          >
                            {p.label}
                          </div>

                          {piecePxH >= 38 && (
                            <div
                              className={`font-bold text-[#222222] leading-tight mt-0.5 ${
                                isLarge ? 'text-[11px]' : 'text-[9px]'
                              }`}
                            >
                              {formatGrainLabel(p.grain)}
                              {p.rotated ? ' 90°' : ''}
                            </div>
                          )}

                          {isLarge && p.note && (
                            <div className="text-[9px] font-semibold text-[#333333] truncate max-w-full mt-0.5">
                              {p.note}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
                <div className="text-[11px] font-extrabold text-[#5A5248] mt-1 tabular-nums">
                  الطول: {boardH} سم · الخط الداكن على حافة القطعة يوضح جوانب شريط الحرف (PVC)
                </div>
              </div>

              {/* Compact Multi-Column Piece Summary Footer */}
              <div className="border border-[#CFC6B8] rounded-xl bg-[#FAF8F5] px-3 py-2">
                <div className="text-[11px] font-extrabold text-[#1F1C18] mb-1">
                  ملخص قطع اللوح رقم ({bIdx + 1}):
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-0.5 text-[10.5px] text-[#1F1C18] tabular-nums">
                  {Array.from(summaryMap.entries()).map(([desc, count]) => (
                    <div key={desc} className="truncate">
                      • <strong>{desc}</strong> — العدد: <strong>{count}</strong>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          );
        });
      })}
    </div>
  );
};
