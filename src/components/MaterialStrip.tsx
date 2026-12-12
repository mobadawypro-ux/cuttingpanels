import React, {useState} from 'react';
import {Pencil, Plus, Trash2, X} from 'lucide-react';
import {BoardGrain, MaterialSheet} from '../types/cutting';
import {WOOD_CATALOG_SWATCHES} from '../utils/colorUtils';
import {WoodColorCodePicker} from './WoodColorCodePicker';

interface MaterialStripProps {
  materials: MaterialSheet[];
  activeMaterialId: string;
  onSelectMaterial: (id: string) => void;
  onAddMaterial: (
    name: string,
    woodCode: string,
    swatchColor: string,
    boardW: number,
    boardH: number,
    boardGrain: BoardGrain
  ) => void;
  onRenameMaterial: (id: string, name: string, woodCode: string, swatchColor: string) => void;
  onDeleteMaterial: (id: string) => void;
  syncThemeWithWood: boolean;
  onToggleSyncTheme: (enabled: boolean) => void;
}

export const MaterialStrip: React.FC<MaterialStripProps> = ({
  materials,
  activeMaterialId,
  onSelectMaterial,
  onAddMaterial,
  onRenameMaterial,
  onDeleteMaterial,
  syncThemeWithWood,
  onToggleSyncTheme,
}) => {
  const [modalMode, setModalMode] = useState<'add' | 'edit' | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [nameInput, setNameInput] = useState('');
  const [woodCodeInput, setWoodCodeInput] = useState('');
  const [swatchInput, setSwatchInput] = useState(WOOD_CATALOG_SWATCHES[1].color);
  const [boardWInput, setBoardWInput] = useState('122');
  const [boardHInput, setBoardHInput] = useState('244');
  const [grainInput, setGrainInput] = useState<BoardGrain>('length');

  const openAdd = () => {
    const preset = WOOD_CATALOG_SWATCHES[(materials.length + 1) % WOOD_CATALOG_SWATCHES.length];
    setModalMode('add');
    setEditingId(null);
    setNameInput('');
    setWoodCodeInput(preset.code);
    setSwatchInput(preset.color);
    setBoardWInput('122');
    setBoardHInput('244');
    setGrainInput(preset.category === 'solid' ? 'none' : 'length');
  };

  const openEdit = (mat: MaterialSheet) => {
    setModalMode('edit');
    setEditingId(mat.id);
    setNameInput(mat.name);
    setWoodCodeInput(mat.woodCode || '');
    setSwatchInput(mat.swatchColor);
    setBoardWInput(String(mat.boardW));
    setBoardHInput(String(mat.boardH));
    setGrainInput(mat.boardGrain);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed) return;

    if (modalMode === 'add') {
      onAddMaterial(
        trimmed,
        woodCodeInput.trim(),
        swatchInput,
        Math.max(50, parseFloat(boardWInput) || 122),
        Math.max(100, parseFloat(boardHInput) || 244),
        grainInput
      );
    } else if (modalMode === 'edit' && editingId) {
      onRenameMaterial(editingId, trimmed, woodCodeInput.trim(), swatchInput);
    }
    setModalMode(null);
  };

  const activeMat = materials.find((m) => m.id === activeMaterialId);

  return (
    <>
      <div className="no-print flex items-center gap-2 overflow-x-auto pb-1">
        {materials.map((mat) => {
          const isActive = mat.id === activeMaterialId;
          return (
            <button
              key={mat.id}
              type="button"
              onClick={() => onSelectMaterial(mat.id)}
              className={`min-h-[44px] inline-flex items-center gap-2 px-3.5 rounded-xl border text-sm font-bold transition whitespace-nowrap shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-walnut text-white border-walnut shadow-xs'
                  : 'bg-surface text-ink border-border-warm hover:bg-surface-subtle'
              }`}
            >
              <span
                className="w-4 h-4 rounded-md border border-black/20 shrink-0"
                style={{backgroundColor: mat.swatchColor}}
              />
              <span>{mat.name}</span>
              {mat.woodCode && (
                <span
                  dir="ltr"
                  className={`font-mono text-xs font-bold ${
                    isActive ? 'text-white/90' : 'text-walnut-dark'
                  }`}
                >
                  {mat.woodCode}
                </span>
              )}
              <span
                className={`text-xs font-normal tabular-nums ${
                  isActive ? 'text-white/75' : 'text-ink-muted'
                }`}
              >
                ({mat.boardW}×{mat.boardH})
              </span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={openAdd}
          className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 rounded-xl border border-dashed border-walnut/50 bg-walnut-soft/60 text-walnut text-sm font-bold hover:bg-walnut-soft transition whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>خامة جديدة</span>
        </button>

        {activeMat && (
          <button
            type="button"
            onClick={() => openEdit(activeMat)}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-border-warm bg-surface text-ink-muted hover:text-ink hover:bg-surface-subtle transition shrink-0 cursor-pointer"
            title="تعديل اسم ولون وكود الخامة الحالية"
            aria-label="تعديل الخامة"
          >
            <Pencil className="w-4 h-4" />
          </button>
        )}
      </div>

      {modalMode && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
          onClick={() => setModalMode(null)}
        >
          <form
            onSubmit={handleSubmit}
            className="w-full sm:max-w-lg max-h-[92dvh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-surface border border-border-warm shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 pt-4 pb-3 border-b border-border-warm shrink-0">
              <div className="w-10 h-1.5 bg-border-warm rounded-full mx-auto mb-3 sm:hidden" />
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold text-ink">
                  {modalMode === 'add'
                    ? 'إضافة خامة جديدة (لون وكود الخشب)'
                    : 'تعديل اسم ولون وكود الخامة'}
                </h3>
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-ink-muted hover:bg-surface-subtle cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              <div>
                <label className="block text-xs font-bold text-ink-muted mb-1.5">
                  اسم الخامة أو اللون
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  placeholder="مثال: بلوط طبيعي، أبيض جلوسي، كونتر ميلامين..."
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl border border-border-warm bg-canvas text-ink text-sm font-semibold focus:outline-none focus:border-walnut"
                />
              </div>

              <WoodColorCodePicker
                swatchColor={swatchInput}
                woodCode={woodCodeInput}
                onChangeColor={setSwatchInput}
                onChangeCode={setWoodCodeInput}
                syncTheme={syncThemeWithWood}
                onToggleSyncTheme={onToggleSyncTheme}
                onSelectPreset={(preset) => {
                  if (!nameInput.trim() && modalMode === 'add') {
                    setNameInput(preset.name);
                  }
                  if (modalMode === 'add') {
                    setGrainInput(preset.category === 'solid' ? 'none' : 'length');
                  }
                }}
              />

              {modalMode === 'add' && (
                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-border-warm/80">
                  <div>
                    <label className="block text-xs font-bold text-ink-muted mb-1.5">
                      عرض اللوح (سم)
                    </label>
                    <input
                      type="number"
                      inputMode="decimal"
                      min={50}
                      max={300}
                      value={boardWInput}
                      onChange={(e) => setBoardWInput(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-xl border border-border-warm bg-canvas text-center font-bold tabular-nums focus:outline-none focus:border-walnut"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-ink-muted mb-1.5">
                      طول اللوح (سم)
                    </label>
                    <input
                      type="number"
                      inputMode="decimal"
                      min={100}
                      max={400}
                      value={boardHInput}
                      onChange={(e) => setBoardHInput(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-xl border border-border-warm bg-canvas text-center font-bold tabular-nums focus:outline-none focus:border-walnut"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs font-bold text-ink-muted mb-1.5">
                      ثمرة اللوح
                    </label>
                    <select
                      value={grainInput}
                      onChange={(e) => setGrainInput(e.target.value as BoardGrain)}
                      className="w-full min-h-[44px] px-3 rounded-xl border border-border-warm bg-canvas text-sm font-bold text-ink focus:outline-none focus:border-walnut"
                    >
                      <option value="length">طولي (↕ مع الطول)</option>
                      <option value="width">عرضي (↔ مع العرض)</option>
                      <option value="none">سادة / بدون ثمرة (تدوير حر)</option>
                    </select>
                  </div>
                </div>
              )}
            </div>

            <div className="px-5 py-3.5 border-t border-border-warm bg-surface flex items-center gap-2 shrink-0">
              <button
                type="submit"
                className="flex-1 min-h-[48px] rounded-xl bg-walnut text-white text-sm font-bold hover:bg-walnut-dark transition cursor-pointer"
              >
                {modalMode === 'add' ? 'إضافة الخامة' : 'حفظ التعديل'}
              </button>

              {modalMode === 'edit' && editingId && materials.length > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    onDeleteMaterial(editingId);
                    setModalMode(null);
                  }}
                  className="min-h-[48px] px-4 rounded-xl bg-danger-soft text-danger border border-danger/20 text-sm font-bold inline-flex items-center gap-1.5 hover:bg-red-100 transition cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>حذف</span>
                </button>
              )}
            </div>
          </form>
        </div>
      )}
    </>
  );
};
