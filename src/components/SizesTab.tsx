import React, {useRef, useState} from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  LayoutList,
  Palette,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Table2,
  Trash2,
} from 'lucide-react';
import {createBlankItem, createDefaultCarpenterItems, createEdges} from '../data/defaults';
import {countActiveEdges, formatBoardGrainLabel} from '../engine/packer';
import {
  BoardGrain,
  CutItem,
  EdgeBanding,
  GrainDirection,
  MaterialPackResult,
  MaterialSheet,
} from '../types/cutting';
import {EdgeBandingControl} from './EdgeBandingControl';
import {WoodColorCodePicker} from './WoodColorCodePicker';

interface SizesTabProps {
  material: MaterialSheet;
  pack: MaterialPackResult;
  syncThemeWithWood: boolean;
  onToggleSyncTheme: (enabled: boolean) => void;
  onUpdateMaterial: (patch: Partial<MaterialSheet>) => void;
  onGoToDiagrams: () => void;
}

export const SizesTab: React.FC<SizesTabProps> = ({
  material,
  pack,
  syncThemeWithWood,
  onToggleSyncTheme,
  onUpdateMaterial,
  onGoToDiagrams,
}) => {
  const [quickW, setQuickW] = useState('');
  const [quickH, setQuickH] = useState('');
  const [quickQty, setQuickQty] = useState('1');
  const [quickGrain, setQuickGrain] = useState<GrainDirection>('length');
  const [quickEdges, setQuickEdges] = useState<EdgeBanding>(createEdges(true));
  const [quickNote, setQuickNote] = useState('');
  const [showBulkTools, setShowBulkTools] = useState(false);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [listView, setListView] = useState<'table' | 'cards'>('table');

  const quickWRef = useRef<HTMLInputElement>(null);

  const updateItem = (index: number, patch: Partial<CutItem>) => {
    const next = material.items.map((it, idx) => (idx === index ? {...it, ...patch} : it));
    onUpdateMaterial({items: next});
  };

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const wNum = parseFloat(quickW);
    const hNum = parseFloat(quickH);
    const qtyNum = Math.max(1, parseInt(quickQty, 10) || 1);
    if (Number.isNaN(wNum) || wNum <= 0 || Number.isNaN(hNum) || hNum <= 0) return;

    const newItem: CutItem = {
      ...createBlankItem(),
      w: Math.round(wNum * 100) / 100,
      h: Math.round(hNum * 100) / 100,
      qty: qtyNum,
      grain: quickGrain,
      edges: {...quickEdges},
      note: quickNote.trim(),
    };

    // If the only existing item is a blank row, replace it cleanly
    const cleaned =
      material.items.length === 1 && material.items[0].w === '' && material.items[0].h === ''
        ? [newItem]
        : [newItem, ...material.items];

    onUpdateMaterial({items: cleaned});
    setQuickW('');
    setQuickH('');
    setQuickQty('1');
    setQuickNote('');
    quickWRef.current?.focus();
  };

  const handleAddEmptyRow = () => {
    onUpdateMaterial({items: [...material.items, createBlankItem()]});
  };

  const handleDeleteRow = (index: number) => {
    const next = material.items.filter((_, i) => i !== index);
    onUpdateMaterial({items: next.length ? next : [createBlankItem()]});
  };

  const handleClearAll = () => {
    onUpdateMaterial({items: [createBlankItem()], cutPieceKeys: []});
    setConfirmClear(false);
  };

  const handleRestoreDefaults = () => {
    onUpdateMaterial({
      boardW: 122,
      boardH: 244,
      boardGrain: 'length',
      allowance: 0,
      items: createDefaultCarpenterItems(),
      cutPieceKeys: [],
    });
  };

  const setAllGrain = (grain: GrainDirection) => {
    onUpdateMaterial({
      items: material.items.map((it) => ({...it, grain})),
    });
  };

  const setAllEdges = (edges: EdgeBanding) => {
    onUpdateMaterial({
      items: material.items.map((it) => ({...it, edges: {...edges}})),
    });
  };

  return (
    <div className="space-y-5">
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl bg-surface border border-border-warm p-3.5">
          <div className="text-xs font-bold text-ink-muted">الألواح المطلوبة</div>
          <div className="text-2xl font-extrabold text-walnut-dark tabular-nums mt-0.5">
            {pack.boardsCount} <span className="text-sm font-bold">لوح</span>
          </div>
          <div className="text-xs text-ink-muted mt-1 truncate">
            {formatBoardGrainLabel(material.boardGrain, material.boardW, material.boardH)}
          </div>
        </div>

        <div className="rounded-2xl bg-surface border border-border-warm p-3.5">
          <div className="text-xs font-bold text-ink-muted">إجمالي القطع</div>
          <div className="text-2xl font-extrabold text-ink tabular-nums mt-0.5">
            {pack.totalQty} <span className="text-sm font-bold">قطعة</span>
          </div>
          <div className="text-xs text-ink-muted mt-1 tabular-nums">
            {pack.validRowCount} مقاس نشط · {pack.totalAreaM2.toFixed(2)} م²
          </div>
        </div>

        <div className="rounded-2xl bg-surface border border-border-warm p-3.5">
          <div className="text-xs font-bold text-ink-muted">استغلال الألواح</div>
          <div className="text-2xl font-extrabold text-workshop-green tabular-nums mt-0.5">
            {pack.efficiencyPct.toFixed(1)}%
          </div>
          <div className="text-xs text-ink-muted mt-1 tabular-nums">
            هالك وفضلات: {pack.wastePct.toFixed(1)}%
          </div>
        </div>

        <div className="rounded-2xl bg-surface border border-border-warm p-3.5">
          <div className="text-xs font-bold text-ink-muted">شريط الحرف (PVC)</div>
          <div className="text-2xl font-extrabold text-ink tabular-nums mt-0.5">
            {pack.grossEdgeMeters.toFixed(1)} <span className="text-sm font-bold">متر</span>
          </div>
          <div className="text-xs text-ink-muted mt-1 tabular-nums">
            صافي {pack.netEdgeMeters.toFixed(1)} م + {material.edgeWastePct}% هالك
          </div>
        </div>
      </div>

      {/* Oversized Warning */}
      {pack.oversized.length > 0 && (
        <div className="rounded-2xl bg-danger-soft border border-danger/25 p-3.5 flex items-start gap-2.5 text-danger">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="text-sm font-bold leading-relaxed">
            مقاسات أكبر من اللوح ({material.boardW}×{material.boardH} سم) حسب اتجاه الثمرة:{' '}
            {pack.oversized.join(' ، ')}
          </div>
        </div>
      )}

      {/* Board Settings Panel */}
      <section className="rounded-2xl bg-surface border border-border-warm p-4 space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h2 className="text-sm font-extrabold text-ink">إعدادات اللوح والخامة</h2>
          <span className="text-xs text-ink-muted tabular-nums">
            مساحة اللوح الواحد: {pack.singleBoardAreaM2.toFixed(2)} م²
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-bold text-ink-muted mb-1">عرض اللوح (سم)</label>
            <input
              type="number"
              inputMode="decimal"
              min={50}
              max={300}
              step={1}
              value={material.boardW}
              onChange={(e) =>
                onUpdateMaterial({boardW: Math.max(50, parseFloat(e.target.value) || 122)})
              }
              className="w-full min-h-[44px] px-3 rounded-xl border border-border-warm bg-canvas text-center font-extrabold text-ink tabular-nums focus:outline-none focus:border-walnut"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-ink-muted mb-1">طول اللوح (سم)</label>
            <input
              type="number"
              inputMode="decimal"
              min={100}
              max={400}
              step={1}
              value={material.boardH}
              onChange={(e) =>
                onUpdateMaterial({boardH: Math.max(100, parseFloat(e.target.value) || 244)})
              }
              className="w-full min-h-[44px] px-3 rounded-xl border border-border-warm bg-canvas text-center font-extrabold text-ink tabular-nums focus:outline-none focus:border-walnut"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-ink-muted mb-1">اتجاه ثمرة اللوح</label>
            <select
              value={material.boardGrain}
              onChange={(e) => onUpdateMaterial({boardGrain: e.target.value as BoardGrain})}
              className="w-full min-h-[44px] px-2.5 rounded-xl border border-border-warm bg-canvas text-xs sm:text-sm font-bold text-ink focus:outline-none focus:border-walnut"
            >
              <option value="length">طولي (↕ مع الطول)</option>
              <option value="width">عرضي (↔ مع العرض)</option>
              <option value="none">سادة / بدون ثمرة</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-ink-muted mb-1">رفة التصفية (+سم)</label>
            <input
              type="number"
              inputMode="decimal"
              min={0}
              max={5}
              step={0.1}
              value={material.allowance}
              onChange={(e) =>
                onUpdateMaterial({allowance: Math.max(0, parseFloat(e.target.value) || 0)})
              }
              className="w-full min-h-[44px] px-3 rounded-xl border border-border-warm bg-canvas text-center font-extrabold text-ink tabular-nums focus:outline-none focus:border-walnut"
            />
          </div>
        </div>

        {/* Wood Color & Catalog Code Quick Row */}
        <div className="pt-3 border-t border-border-warm/80 space-y-3">
          <div className="flex items-center justify-between gap-2.5 flex-wrap">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span
                className="w-8 h-8 rounded-xl border border-black/20 shrink-0"
                style={{backgroundColor: material.swatchColor}}
                title={material.swatchColor}
              />
              <div>
                <div className="text-xs font-extrabold text-ink">لون وكود الخشب</div>
                <div className="text-[11px] font-semibold text-ink-muted">
                  {material.woodCode ? (
                    <>
                      الكود: <span className="font-mono font-bold text-walnut-dark" dir="ltr">{material.woodCode}</span>
                    </>
                  ) : (
                    'لم يُحدد كود بعد'
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-1 sm:flex-initial justify-end">
              <input
                type="text"
                dir="ltr"
                placeholder="كود الخشب (H3303)"
                value={material.woodCode || ''}
                onChange={(e) => onUpdateMaterial({woodCode: e.target.value})}
                className="w-36 sm:w-40 min-h-[40px] px-3 rounded-xl border border-border-warm bg-canvas font-mono text-xs font-bold text-ink text-left focus:outline-none focus:border-walnut"
              />
              <button
                type="button"
                onClick={() => setShowColorPicker((v) => !v)}
                className="min-h-[40px] px-3 rounded-xl border border-walnut/35 bg-walnut-soft text-walnut-dark text-xs font-bold inline-flex items-center gap-1.5 hover:bg-walnut/15 transition cursor-pointer whitespace-nowrap shrink-0"
              >
                <Palette className="w-4 h-4 shrink-0" />
                <span>{showColorPicker ? 'إخفاء الألوان' : 'اختيار اللون والكود'}</span>
              </button>
            </div>
          </div>

          {showColorPicker && (
            <div className="pt-2 border-t border-border-warm/60">
              <WoodColorCodePicker
                swatchColor={material.swatchColor}
                woodCode={material.woodCode || ''}
                onChangeColor={(color) => onUpdateMaterial({swatchColor: color})}
                onChangeCode={(code) => onUpdateMaterial({woodCode: code})}
                syncTheme={syncThemeWithWood}
                onToggleSyncTheme={onToggleSyncTheme}
              />
            </div>
          )}

          {!showColorPicker && (
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-ink-muted">
                تلوين الموقع بالكامل وفقاً للون الخشب المختار
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={syncThemeWithWood}
                onClick={() => onToggleSyncTheme(!syncThemeWithWood)}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                  syncThemeWithWood ? 'bg-walnut' : 'bg-border-warm'
                }`}
                title="تفعيل أو إيقاف تلوين الموقع بلون الخشب"
              >
                <span
                  className={`inline-block h-4 w-4 rounded-full bg-white shadow-xs transition-transform ${
                    syncThemeWithWood ? '-translate-x-1' : '-translate-x-6'
                  }`}
                />
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Quick Add Form (Optimized for one-handed Android entry) */}
      <form
        onSubmit={handleQuickAdd}
        className="rounded-2xl bg-surface border border-border-warm p-4 space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold text-ink">إضافة مقاس سريع</h2>
          <button
            type="button"
            onClick={onGoToDiagrams}
            className="inline-flex items-center gap-1 text-xs font-bold text-walnut hover:text-walnut-dark cursor-pointer whitespace-nowrap"
          >
            <span>عرض مخطط الألواح ({pack.boardsCount})</span>
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
          <div>
            <label className="block text-[11px] font-bold text-ink-muted mb-1">العرض (سم)</label>
            <input
              ref={quickWRef}
              type="number"
              inputMode="decimal"
              step="0.1"
              min="1"
              max="300"
              placeholder="مثال 40"
              value={quickW}
              onChange={(e) => setQuickW(e.target.value)}
              className="w-full min-h-[44px] px-2.5 rounded-xl border border-border-warm bg-canvas text-center font-extrabold text-ink tabular-nums focus:outline-none focus:border-walnut"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-ink-muted mb-1">الطول (سم)</label>
            <input
              type="number"
              inputMode="decimal"
              step="0.1"
              min="1"
              max="400"
              placeholder="مثال 70"
              value={quickH}
              onChange={(e) => setQuickH(e.target.value)}
              className="w-full min-h-[44px] px-2.5 rounded-xl border border-border-warm bg-canvas text-center font-extrabold text-ink tabular-nums focus:outline-none focus:border-walnut"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-ink-muted mb-1">العدد</label>
            <input
              type="number"
              inputMode="numeric"
              min="1"
              max="200"
              value={quickQty}
              onChange={(e) => setQuickQty(e.target.value)}
              className="w-full min-h-[44px] px-2.5 rounded-xl border border-border-warm bg-canvas text-center font-extrabold text-ink tabular-nums focus:outline-none focus:border-walnut"
            />
          </div>

          <div className="col-span-2 sm:col-span-1">
            <label className="block text-[11px] font-bold text-ink-muted mb-1">ثمرة القطعة</label>
            <select
              value={quickGrain}
              onChange={(e) => setQuickGrain(e.target.value as GrainDirection)}
              className="w-full min-h-[44px] px-2 rounded-xl border border-border-warm bg-canvas text-xs font-bold text-ink focus:outline-none focus:border-walnut"
            >
              <option value="length">طولي ↕</option>
              <option value="width">عرضي ↔</option>
              <option value="free">حر ↻</option>
            </select>
          </div>

          <div className="col-span-3 sm:col-span-2 flex gap-2 items-end">
            <div className="flex-1">
              <label className="block text-[11px] font-bold text-ink-muted mb-1">ملاحظة</label>
              <input
                type="text"
                placeholder="مثال: ضلفة مطبخ..."
                value={quickNote}
                onChange={(e) => setQuickNote(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl border border-border-warm bg-canvas text-sm font-semibold text-ink focus:outline-none focus:border-walnut"
              />
            </div>
            <button
              type="submit"
              className="min-h-[44px] px-4 rounded-xl bg-walnut text-white text-sm font-bold inline-flex items-center gap-1.5 hover:bg-walnut-dark active:scale-[0.98] transition whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة</span>
            </button>
          </div>
        </div>

        <EdgeBandingControl edges={quickEdges} onChange={setQuickEdges} />
      </form>

      {/* Bulk Tools & List Header */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-extrabold text-ink">قائمة المقاسات</h2>
          <span className="text-xs font-bold text-ink-muted tabular-nums">
            · {material.items.length} سطر
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Mobile view mode switcher (Table default) */}
          <div className="inline-flex lg:hidden items-center p-0.5 rounded-xl bg-surface-subtle border border-border-warm">
            <button
              type="button"
              onClick={() => setListView('table')}
              className={`min-h-[36px] px-2.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 transition cursor-pointer whitespace-nowrap ${
                listView === 'table'
                  ? 'bg-surface text-walnut-dark shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              <Table2 className="w-3.5 h-3.5" />
              <span>جدول</span>
            </button>
            <button
              type="button"
              onClick={() => setListView('cards')}
              className={`min-h-[36px] px-2.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 transition cursor-pointer whitespace-nowrap ${
                listView === 'cards'
                  ? 'bg-surface text-walnut-dark shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              <LayoutList className="w-3.5 h-3.5" />
              <span>كروت</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowBulkTools((v) => !v)}
            className="min-h-[40px] px-3 rounded-xl border border-border-warm bg-surface text-xs font-bold text-ink inline-flex items-center gap-1.5 hover:bg-surface-subtle transition cursor-pointer whitespace-nowrap"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-walnut" />
            <span>أدوات جماعية</span>
            {showBulkTools ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={handleAddEmptyRow}
            className="min-h-[40px] px-3 rounded-xl border border-workshop-green/30 bg-workshop-green-soft text-workshop-green text-xs font-bold inline-flex items-center gap-1 hover:bg-emerald-100 transition cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>سطر فارغ</span>
          </button>
        </div>
      </div>

      {showBulkTools && (
        <div className="rounded-2xl bg-surface border border-border-warm p-3.5 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-ink-muted ml-1">تعيين ثمرة الكل:</span>
            <button
              type="button"
              onClick={() => setAllGrain('length')}
              className="min-h-[38px] px-3 rounded-xl bg-surface-subtle hover:bg-border-warm/60 text-xs font-bold text-ink cursor-pointer"
            >
              طولي ↕
            </button>
            <button
              type="button"
              onClick={() => setAllGrain('width')}
              className="min-h-[38px] px-3 rounded-xl bg-cross-blue-soft text-cross-blue text-xs font-bold cursor-pointer"
            >
              عرضي ↔
            </button>
            <button
              type="button"
              onClick={() => setAllGrain('free')}
              className="min-h-[38px] px-3 rounded-xl bg-workshop-green-soft text-workshop-green text-xs font-bold cursor-pointer"
            >
              حر (سادة) ↻
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-ink-muted ml-1">تعيين شريط الكل:</span>
            <button
              type="button"
              onClick={() => setAllEdges(createEdges(true))}
              className="min-h-[38px] px-3 rounded-xl bg-walnut-soft text-walnut-dark text-xs font-bold cursor-pointer"
            >
              4 جوانب للكل
            </button>
            <button
              type="button"
              onClick={() => setAllEdges({top: false, bottom: false, left: true, right: true})}
              className="min-h-[38px] px-3 rounded-xl bg-surface-subtle text-ink text-xs font-bold cursor-pointer"
            >
              طولي فقط (2)
            </button>
            <button
              type="button"
              onClick={() => setAllEdges(createEdges(false))}
              className="min-h-[38px] px-3 rounded-xl bg-surface-subtle text-ink-muted text-xs font-bold cursor-pointer"
            >
              إلغاء الشريط عن الكل
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border-warm">
            <button
              type="button"
              onClick={handleRestoreDefaults}
              className="min-h-[40px] px-3.5 rounded-xl border border-border-warm bg-surface text-xs font-bold text-ink inline-flex items-center gap-1.5 hover:bg-surface-subtle cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>استرجاع قائمة الـ 29 قطعة الأصلية</span>
            </button>

            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="min-h-[40px] px-3.5 rounded-xl border border-danger/25 bg-danger-soft text-danger text-xs font-bold inline-flex items-center gap-1.5 hover:bg-red-100 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>مسح كل المقاسات والبدء من الصفر</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="min-h-[40px] px-3.5 rounded-xl bg-danger text-white text-xs font-bold cursor-pointer"
                >
                  تأكيد المسح النهائي
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="min-h-[40px] px-3 rounded-xl bg-surface-subtle text-ink text-xs font-bold cursor-pointer"
                >
                  إلغاء
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mobile Touch Cards (only when user switches to Cards on < lg) */}
      <div className={`space-y-3 lg:hidden ${listView === 'cards' ? 'block' : 'hidden'}`}>
        {material.items.map((item, idx) => {
          const wNum = Number(item.w) || 0;
          const hNum = Number(item.h) || 0;
          const hasDims = wNum > 0 && hNum > 0;
          const area = hasDims
            ? (((wNum + material.allowance) * (hNum + material.allowance) * item.qty) / 10000).toFixed(2)
            : '0.00';
          const bNums = pack.rowBoardsMap[item.id] || [];
          const edgeCount = countActiveEdges(item.edges);

          return (
            <div
              key={item.id}
              className="rounded-2xl bg-surface border border-border-warm p-3.5 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-ink-muted tabular-nums">
                  <span className="text-ink font-extrabold">#{idx + 1}</span>
                  <span>·</span>
                  <span>{area} م²</span>
                  {bNums.length > 0 && (
                    <>
                      <span>·</span>
                      <span className="text-walnut-dark font-extrabold">
                        لوح {bNums.join(' و ')}
                      </span>
                    </>
                  )}
                  {edgeCount > 0 && (
                    <>
                      <span>·</span>
                      <span>شريط {edgeCount}ج</span>
                    </>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleDeleteRow(idx)}
                  className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-ink-muted hover:text-danger hover:bg-danger-soft transition cursor-pointer"
                  aria-label="حذف السطر"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-ink-muted mb-0.5">العرض</label>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.1"
                    value={item.w}
                    placeholder="سم"
                    onChange={(e) =>
                      updateItem(idx, {
                        w: e.target.value === '' ? '' : Math.max(0, parseFloat(e.target.value) || 0),
                      })
                    }
                    className="w-full min-h-[44px] px-2 rounded-xl border border-border-warm bg-canvas text-center font-extrabold text-ink tabular-nums focus:outline-none focus:border-walnut"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-ink-muted mb-0.5">الطول</label>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.1"
                    value={item.h}
                    placeholder="سم"
                    onChange={(e) =>
                      updateItem(idx, {
                        h: e.target.value === '' ? '' : Math.max(0, parseFloat(e.target.value) || 0),
                      })
                    }
                    className="w-full min-h-[44px] px-2 rounded-xl border border-border-warm bg-canvas text-center font-extrabold text-ink tabular-nums focus:outline-none focus:border-walnut"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-ink-muted mb-0.5">العدد</label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    value={item.qty}
                    onChange={(e) =>
                      updateItem(idx, {qty: Math.max(1, parseInt(e.target.value, 10) || 1)})
                    }
                    className="w-full min-h-[44px] px-2 rounded-xl border border-border-warm bg-canvas text-center font-extrabold text-ink tabular-nums focus:outline-none focus:border-walnut"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <select
                  value={item.grain}
                  onChange={(e) => updateItem(idx, {grain: e.target.value as GrainDirection})}
                  className={`min-h-[42px] px-2.5 rounded-xl border text-xs font-bold focus:outline-none ${
                    item.grain === 'width'
                      ? 'bg-cross-blue-soft border-cross-blue/30 text-cross-blue'
                      : item.grain === 'free'
                        ? 'bg-workshop-green-soft border-workshop-green/30 text-workshop-green'
                        : 'bg-canvas border-border-warm text-ink'
                  }`}
                >
                  <option value="length">طولي ↕ (مع الطول)</option>
                  <option value="width">عرضي ↔ (مع العرض)</option>
                  <option value="free">حر (سادة) ↻</option>
                </select>

                <input
                  type="text"
                  placeholder="ملاحظة..."
                  value={item.note}
                  onChange={(e) => updateItem(idx, {note: e.target.value})}
                  className="min-h-[42px] px-3 rounded-xl border border-border-warm bg-canvas text-xs font-semibold text-ink focus:outline-none focus:border-walnut"
                />
              </div>

              <EdgeBandingControl
                edges={item.edges}
                onChange={(edges) => updateItem(idx, {edges})}
              />
            </div>
          );
        })}
      </div>

      {/* Responsive Full Table (Default on Mobile & Desktop) */}
      <div
        className={`${
          listView === 'table' ? 'block' : 'hidden lg:block'
        } rounded-2xl bg-surface border border-border-warm overflow-hidden`}
      >
        <div className="lg:hidden px-3 py-1.5 bg-surface-subtle/60 border-b border-border-warm/70 text-[11px] font-semibold text-ink-muted text-center">
          اسحب الجدول أفقياً لعرض الشريط والمساحة واللوح والملاحظات
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-surface-subtle text-ink-muted text-[11px] sm:text-xs font-extrabold border-b border-border-warm whitespace-nowrap">
                <th className="py-2.5 px-1.5 sm:px-2.5 text-center w-8">م</th>
                <th className="py-2.5 px-1.5 sm:px-2.5 text-center">العرض</th>
                <th className="py-2.5 px-1.5 sm:px-2.5 text-center">الطول</th>
                <th className="py-2.5 px-1.5 sm:px-2.5 text-center">العدد</th>
                <th className="py-2.5 px-1.5 sm:px-2.5 text-center">الثمرة</th>
                <th className="py-2.5 px-1.5 sm:px-2.5 text-center">الشريط</th>
                <th className="py-2.5 px-1.5 sm:px-2.5 text-center">اللوح</th>
                <th className="py-2.5 px-1.5 sm:px-2.5 text-center">م²</th>
                <th className="py-2.5 px-2 text-right">ملاحظة</th>
                <th className="py-2.5 px-1.5 text-center w-10">حذف</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-warm/70">
              {material.items.map((item, idx) => {
                const wNum = Number(item.w) || 0;
                const hNum = Number(item.h) || 0;
                const hasDims = wNum > 0 && hNum > 0;
                const area = hasDims
                  ? (((wNum + material.allowance) * (hNum + material.allowance) * item.qty) / 10000).toFixed(3)
                  : '0.000';
                const bNums = pack.rowBoardsMap[item.id] || [];

                return (
                  <tr key={item.id} className="hover:bg-canvas/60 transition-colors">
                    <td className="py-1.5 px-1 sm:px-2 text-center text-xs font-bold text-ink-muted tabular-nums">
                      {idx + 1}
                    </td>
                    <td className="py-1.5 px-1 sm:px-2 text-center">
                      <input
                        type="number"
                        inputMode="decimal"
                        step="0.1"
                        min={1}
                        max={300}
                        value={item.w}
                        placeholder="عرض"
                        onChange={(e) =>
                          updateItem(idx, {
                            w:
                              e.target.value === ''
                                ? ''
                                : Math.max(0, parseFloat(e.target.value) || 0),
                          })
                        }
                        className="w-16 sm:w-20 h-10 sm:h-9 px-1.5 sm:px-2 rounded-lg border border-border-warm bg-canvas text-center font-bold tabular-nums focus:outline-none focus:border-walnut"
                      />
                    </td>
                    <td className="py-1.5 px-1 sm:px-2 text-center">
                      <input
                        type="number"
                        inputMode="decimal"
                        step="0.1"
                        min={1}
                        max={400}
                        value={item.h}
                        placeholder="طول"
                        onChange={(e) =>
                          updateItem(idx, {
                            h:
                              e.target.value === ''
                                ? ''
                                : Math.max(0, parseFloat(e.target.value) || 0),
                          })
                        }
                        className="w-16 sm:w-20 h-10 sm:h-9 px-1.5 sm:px-2 rounded-lg border border-border-warm bg-canvas text-center font-bold tabular-nums focus:outline-none focus:border-walnut"
                      />
                    </td>
                    <td className="py-1.5 px-1 sm:px-2 text-center">
                      <input
                        type="number"
                        inputMode="numeric"
                        min={1}
                        max={200}
                        value={item.qty}
                        onChange={(e) =>
                          updateItem(idx, {qty: Math.max(1, parseInt(e.target.value, 10) || 1)})
                        }
                        className="w-13 sm:w-16 h-10 sm:h-9 px-1 sm:px-2 rounded-lg border border-border-warm bg-canvas text-center font-bold tabular-nums focus:outline-none focus:border-walnut"
                      />
                    </td>
                    <td className="py-1.5 px-1 sm:px-2 text-center">
                      <select
                        value={item.grain}
                        onChange={(e) => updateItem(idx, {grain: e.target.value as GrainDirection})}
                        className={`h-10 sm:h-9 px-1.5 sm:px-2 rounded-lg border text-[11px] sm:text-xs font-bold focus:outline-none ${
                          item.grain === 'width'
                            ? 'bg-cross-blue-soft border-cross-blue/30 text-cross-blue'
                            : item.grain === 'free'
                              ? 'bg-workshop-green-soft border-workshop-green/30 text-workshop-green'
                              : 'bg-canvas border-border-warm text-ink'
                        }`}
                      >
                        <option value="length">طولي ↕</option>
                        <option value="width">عرضي ↔</option>
                        <option value="free">حر ↻</option>
                      </select>
                    </td>
                    <td className="py-1.5 px-1 sm:px-2 text-center">
                      <EdgeBandingControl
                        compact
                        edges={item.edges}
                        onChange={(edges) => updateItem(idx, {edges})}
                      />
                    </td>
                    <td className="py-1.5 px-1.5 sm:px-2 text-center text-xs font-extrabold text-walnut-dark whitespace-nowrap">
                      {bNums.length > 0 ? `لوح ${bNums.join(' و ')}` : '-'}
                    </td>
                    <td className="py-1.5 px-1.5 sm:px-2 text-center font-mono text-xs font-semibold text-ink tabular-nums">
                      {area}
                    </td>
                    <td className="py-1.5 px-1.5 sm:px-2">
                      <input
                        type="text"
                        placeholder="ملاحظة..."
                        value={item.note}
                        onChange={(e) => updateItem(idx, {note: e.target.value})}
                        className="w-full min-w-[125px] h-10 sm:h-9 px-2.5 rounded-lg border border-border-warm bg-canvas text-xs font-semibold text-ink focus:outline-none focus:border-walnut"
                      />
                    </td>
                    <td className="py-1.5 px-1 sm:px-2 text-center">
                      <button
                        type="button"
                        onClick={() => handleDeleteRow(idx)}
                        className="h-10 w-10 sm:h-9 sm:w-9 inline-flex items-center justify-center rounded-lg text-ink-muted hover:text-danger hover:bg-danger-soft transition cursor-pointer"
                        title="حذف السطر"
                        aria-label="حذف السطر"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-surface-subtle font-extrabold text-xs text-ink border-t border-border-warm whitespace-nowrap">
                <td colSpan={3} className="py-2.5 px-2.5 text-right">
                  الإجمالي الكلي
                </td>
                <td className="py-2.5 px-1.5 text-center tabular-nums">{pack.totalQty}</td>
                <td className="py-2.5 px-1.5 text-center text-ink-muted">-</td>
                <td className="py-2.5 px-1.5 text-center tabular-nums">
                  {pack.grossEdgeMeters.toFixed(1)} م
                </td>
                <td className="py-2.5 px-1.5 text-center tabular-nums">{pack.boardsCount} لوح</td>
                <td className="py-2.5 px-1.5 text-center tabular-nums">
                  {pack.totalAreaM2.toFixed(2)} م²
                </td>
                <td colSpan={2} />
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
};
