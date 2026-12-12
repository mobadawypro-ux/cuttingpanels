import React from 'react';
import {Printer, Share2} from 'lucide-react';
import {CURRENCY_OPTIONS} from '../data/defaults';
import {
  calculateEdgeMetersForItem,
  calculateMaterialCosts,
  computeMaterialPack,
  countActiveEdges,
} from '../engine/packer';
import {MaterialPackResult, MaterialSheet, Project} from '../types/cutting';

interface CostsTabProps {
  project: Project;
  activeMaterial: MaterialSheet;
  activePack: MaterialPackResult;
  onUpdateMaterial: (patch: Partial<MaterialSheet>) => void;
  onUpdateCurrency: (currency: string) => void;
  onShareWhatsApp: () => void;
  onPrintPdf: () => void;
}

export const CostsTab: React.FC<CostsTabProps> = ({
  project,
  activeMaterial,
  activePack,
  onUpdateMaterial,
  onUpdateCurrency,
  onShareWhatsApp,
  onPrintPdf,
}) => {
  const activeCosts = calculateMaterialCosts(activeMaterial, activePack);

  const projectSummaries = project.materials.map((mat) => {
    const pack = mat.id === activeMaterial.id ? activePack : computeMaterialPack(mat);
    const costs = calculateMaterialCosts(mat, pack);
    return {mat, pack, costs};
  });

  const grandBoards = projectSummaries.reduce((s, r) => s + r.pack.boardsCount, 0);
  const grandEdgeMeters = projectSummaries.reduce((s, r) => s + r.pack.grossEdgeMeters, 0);
  const grandTotalCost = projectSummaries.reduce((s, r) => s + r.costs.totalCost, 0);

  const fmtMoney = (val: number) =>
    `${Math.round(val).toLocaleString('ar-EG')} ${project.currency}`;

  return (
    <div className="space-y-5">
      {/* Pricing Inputs for Active Material */}
      <section className="rounded-2xl bg-surface border border-border-warm p-4 space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2.5">
            <span
              className="w-7 h-7 rounded-lg border border-black/20 shrink-0"
              style={{backgroundColor: activeMaterial.swatchColor}}
            />
            <div>
              <h2 className="text-base font-extrabold text-ink">
                تسعير خامة: {activeMaterial.name}
                {activeMaterial.woodCode && (
                  <span className="font-mono text-sm text-walnut-dark mr-2" dir="ltr">
                    ({activeMaterial.woodCode})
                  </span>
                )}
              </h2>
              <p className="text-xs font-semibold text-ink-muted mt-0.5">
                أدخل أسعار الورشة المحلية لحساب التكلفة الفعلية للخامة والمشروع تلقائياً
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-ink-muted">العملة:</span>
            <select
              value={project.currency}
              onChange={(e) => onUpdateCurrency(e.target.value)}
              className="min-h-[40px] px-3 rounded-xl border border-border-warm bg-canvas text-xs font-extrabold text-ink focus:outline-none focus:border-walnut"
            >
              {CURRENCY_OPTIONS.map((cur) => (
                <option key={cur} value={cur}>
                  {cur}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-bold text-ink-muted mb-1">
              سعر اللوح ({project.currency})
            </label>
            <input
              type="number"
              inputMode="decimal"
              min={0}
              step={10}
              value={activeMaterial.boardPrice || ''}
              placeholder="مثال 1450"
              onChange={(e) =>
                onUpdateMaterial({boardPrice: Math.max(0, parseFloat(e.target.value) || 0)})
              }
              className="w-full min-h-[44px] px-3 rounded-xl border border-border-warm bg-canvas text-center font-extrabold text-ink tabular-nums focus:outline-none focus:border-walnut"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-ink-muted mb-1">
              سعر متر الشريط ({project.currency})
            </label>
            <input
              type="number"
              inputMode="decimal"
              min={0}
              step={1}
              value={activeMaterial.edgePricePerMeter || ''}
              placeholder="مثال 18"
              onChange={(e) =>
                onUpdateMaterial({edgePricePerMeter: Math.max(0, parseFloat(e.target.value) || 0)})
              }
              className="w-full min-h-[44px] px-3 rounded-xl border border-border-warm bg-canvas text-center font-extrabold text-ink tabular-nums focus:outline-none focus:border-walnut"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-ink-muted mb-1">
              أجرة تقطيع اللوح ({project.currency})
            </label>
            <input
              type="number"
              inputMode="decimal"
              min={0}
              step={10}
              value={activeMaterial.cuttingFeePerBoard || ''}
              placeholder="مثال 120"
              onChange={(e) =>
                onUpdateMaterial({cuttingFeePerBoard: Math.max(0, parseFloat(e.target.value) || 0)})
              }
              className="w-full min-h-[44px] px-3 rounded-xl border border-border-warm bg-canvas text-center font-extrabold text-ink tabular-nums focus:outline-none focus:border-walnut"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-ink-muted mb-1">
              هالك شريط الحرف (%)
            </label>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              max={50}
              step={1}
              value={activeMaterial.edgeWastePct}
              onChange={(e) =>
                onUpdateMaterial({
                  edgeWastePct: Math.max(0, Math.min(50, parseFloat(e.target.value) || 0)),
                })
              }
              className="w-full min-h-[44px] px-3 rounded-xl border border-border-warm bg-canvas text-center font-extrabold text-ink tabular-nums focus:outline-none focus:border-walnut"
            />
          </div>
        </div>

        {/* Active Material Cost Breakdown */}
        <div className="rounded-xl bg-canvas border border-border-warm/80 p-3.5 divide-y divide-border-warm/70 text-sm">
          <div className="flex items-center justify-between py-2">
            <span className="text-ink-muted font-semibold">
              الألواح ({activePack.boardsCount} لوح × {activeMaterial.boardPrice || 0})
            </span>
            <span className="font-extrabold text-ink tabular-nums">
              {fmtMoney(activeCosts.boardsCost)}
            </span>
          </div>
          <div className="flex items-center justify-between py-2">
            <span className="text-ink-muted font-semibold">
              شريط الحرف ({activePack.grossEdgeMeters.toFixed(1)} متر ×{' '}
              {activeMaterial.edgePricePerMeter || 0})
            </span>
            <span className="font-extrabold text-ink tabular-nums">
              {fmtMoney(activeCosts.edgeCost)}
            </span>
          </div>
          <div className="flex items-center justify-between py-2">
            <span className="text-ink-muted font-semibold">
              مصنعية التقطيع ({activePack.boardsCount} لوح ×{' '}
              {activeMaterial.cuttingFeePerBoard || 0})
            </span>
            <span className="font-extrabold text-ink tabular-nums">
              {fmtMoney(activeCosts.cuttingCost)}
            </span>
          </div>
          <div className="flex items-center justify-between pt-3 text-base">
            <span className="font-extrabold text-ink">إجمالي هذه الخامة</span>
            <span className="font-extrabold text-walnut-dark tabular-nums">
              {fmtMoney(activeCosts.totalCost)}
            </span>
          </div>
        </div>
      </section>

      {/* PVC Edge Banding Details Per Piece */}
      <section className="rounded-2xl bg-surface border border-border-warm p-4 space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h3 className="text-sm font-extrabold text-ink">تفصيل أمتار شريط الحرف (PVC)</h3>
          <div className="text-xs font-bold text-ink-muted tabular-nums">
            صافي {activePack.netEdgeMeters.toFixed(2)} م · مطلوب للشراء{' '}
            <span className="text-walnut-dark font-extrabold">
              {activePack.grossEdgeMeters.toFixed(1)} متر
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="bg-surface-subtle text-ink-muted font-extrabold border-b border-border-warm">
                <th className="py-2 px-2 text-right">المقاس (سم)</th>
                <th className="py-2 px-2 text-center">العدد</th>
                <th className="py-2 px-2 text-center">الجوانب المُلزقة</th>
                <th className="py-2 px-2 text-center">الأمتار الصافية</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-warm/60">
              {activeMaterial.items
                .filter((it) => Number(it.w) > 0 && Number(it.h) > 0 && it.qty > 0)
                .map((it) => {
                  const gw = Number(it.w) + activeMaterial.allowance;
                  const gh = Number(it.h) + activeMaterial.allowance;
                  const meters = calculateEdgeMetersForItem(gw, gh, it.qty, it.edges);
                  const sideNames: string[] = [];
                  if (it.edges.top) sideNames.push('أعلى');
                  if (it.edges.bottom) sideNames.push('أسفل');
                  if (it.edges.right) sideNames.push('يمين');
                  if (it.edges.left) sideNames.push('يسار');

                  return (
                    <tr key={it.id}>
                      <td className="py-2 px-2 font-mono font-bold text-ink tabular-nums">
                        {it.w}×{it.h}
                      </td>
                      <td className="py-2 px-2 text-center font-bold tabular-nums">{it.qty}</td>
                      <td className="py-2 px-2 text-center text-ink-muted font-semibold">
                        {countActiveEdges(it.edges) === 4
                          ? '4 جوانب'
                          : sideNames.length > 0
                            ? sideNames.join('، ')
                            : 'بدون'}
                      </td>
                      <td className="py-2 px-2 text-center font-mono font-bold text-walnut-dark tabular-nums">
                        {meters.toFixed(2)} م
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Full Project Grand Total Summary */}
      <section className="rounded-2xl bg-walnut text-white p-5 space-y-4">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <div className="text-xs font-bold text-white/80">ملخص المشروع بالكامل</div>
            <h3 className="text-lg font-extrabold mt-0.5">{project.name}</h3>
            {project.clientName && (
              <div className="text-xs text-white/80 mt-0.5">العميل: {project.clientName}</div>
            )}
          </div>
          <div className="text-left">
            <div className="text-xs font-bold text-white/80">الإجمالي التقديري</div>
            <div className="text-2xl font-extrabold tabular-nums mt-0.5">
              {fmtMoney(grandTotalCost)}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-2 border-t border-white/20 text-xs">
          <div>
            <div className="text-white/75 font-semibold">إجمالي الألواح</div>
            <div className="text-base font-extrabold tabular-nums">{grandBoards} لوح</div>
          </div>
          <div>
            <div className="text-white/75 font-semibold">إجمالي الشريط</div>
            <div className="text-base font-extrabold tabular-nums">
              {grandEdgeMeters.toFixed(1)} متر
            </div>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <div className="text-white/75 font-semibold">عدد الخامات</div>
            <div className="text-base font-extrabold tabular-nums">
              {project.materials.length} خامة
            </div>
          </div>
        </div>

        {projectSummaries.length > 1 && (
          <div className="space-y-1.5 pt-2 border-t border-white/20 text-xs">
            {projectSummaries.map(({mat, pack, costs}) => (
              <div key={mat.id} className="flex items-center justify-between gap-2">
                <span className="font-bold truncate">
                  {mat.name} ({pack.boardsCount} لوح · {pack.grossEdgeMeters.toFixed(1)} م)
                </span>
                <span className="font-extrabold tabular-nums shrink-0">
                  {fmtMoney(costs.totalCost)}
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={onShareWhatsApp}
            className="flex-1 min-h-[46px] px-4 rounded-xl bg-white text-walnut-dark text-sm font-extrabold inline-flex items-center justify-center gap-2 hover:bg-canvas transition cursor-pointer whitespace-nowrap"
          >
            <Share2 className="w-4 h-4" />
            <span>مشاركة عرض السعر والكشف (واتساب)</span>
          </button>

          <button
            type="button"
            onClick={onPrintPdf}
            className="min-h-[46px] px-4 rounded-xl bg-walnut-dark text-white border border-white/25 text-sm font-bold inline-flex items-center justify-center gap-2 hover:bg-black/25 transition cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-4 h-4" />
            <span>طباعة / PDF</span>
          </button>
        </div>
      </section>
    </div>
  );
};
