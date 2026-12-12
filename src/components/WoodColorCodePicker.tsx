import React, {useState} from 'react';
import {Check, Palette} from 'lucide-react';
import {isDarkColor, WOOD_CATALOG_SWATCHES, WoodSwatchPreset} from '../utils/colorUtils';

interface WoodColorCodePickerProps {
  swatchColor: string;
  woodCode: string;
  onChangeColor: (color: string) => void;
  onChangeCode: (code: string) => void;
  onSelectPreset?: (preset: WoodSwatchPreset) => void;
  syncTheme?: boolean;
  onToggleSyncTheme?: (enabled: boolean) => void;
}

export const WoodColorCodePicker: React.FC<WoodColorCodePickerProps> = ({
  swatchColor,
  woodCode,
  onChangeColor,
  onChangeCode,
  onSelectPreset,
  syncTheme,
  onToggleSyncTheme,
}) => {
  const [category, setCategory] = useState<'wood' | 'solid'>('wood');

  const filtered = WOOD_CATALOG_SWATCHES.filter((s) => s.category === category);

  const handlePresetClick = (preset: WoodSwatchPreset) => {
    onChangeColor(preset.color);
    onChangeCode(preset.code);
    onSelectPreset?.(preset);
  };

  return (
    <div className="space-y-3">
      {/* Code + Custom Color Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div>
          <label className="block text-xs font-bold text-ink-muted mb-1">
            كود الخشب / الكتالوج
          </label>
          <input
            type="text"
            dir="ltr"
            placeholder="مثال: H3303 / W1000 / 1024"
            value={woodCode}
            onChange={(e) => onChangeCode(e.target.value)}
            className="w-full min-h-[44px] px-3 rounded-xl border border-border-warm bg-canvas text-left font-mono text-sm font-bold text-ink focus:outline-none focus:border-walnut"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-ink-muted mb-1">
            اللون المختار (أو اختيار لون مخصص)
          </label>
          <label className="w-full min-h-[44px] px-3 rounded-xl border border-border-warm bg-canvas flex items-center justify-between gap-2 cursor-pointer hover:border-walnut transition">
            <span className="flex items-center gap-2 min-w-0">
              <span
                className="w-6 h-6 rounded-lg border border-black/20 shrink-0"
                style={{backgroundColor: swatchColor}}
              />
              <span className="font-mono text-xs font-bold text-ink uppercase truncate" dir="ltr">
                {swatchColor}
              </span>
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-bold text-walnut whitespace-nowrap shrink-0">
              <Palette className="w-4 h-4" />
              <span>تغيير</span>
            </span>
            <input
              type="color"
              value={swatchColor}
              onChange={(e) => onChangeColor(e.target.value)}
              className="sr-only"
            />
          </label>
        </div>
      </div>

      {/* Category Switcher */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="text-xs font-bold text-ink-muted">ألوان وأكواد جاهزة للورش:</span>
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-surface-subtle">
          <button
            type="button"
            onClick={() => setCategory('wood')}
            className={`min-h-[34px] px-3 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap ${
              category === 'wood'
                ? 'bg-surface text-walnut-dark shadow-xs'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            أخشاب وثمرة
          </button>
          <button
            type="button"
            onClick={() => setCategory('solid')}
            className={`min-h-[34px] px-3 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap ${
              category === 'solid'
                ? 'bg-surface text-walnut-dark shadow-xs'
                : 'text-ink-muted hover:text-ink'
            }`}
          >
            ألوان سادة ومط
          </button>
        </div>
      </div>

      {/* Swatch Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {filtered.map((preset) => {
          const isSelected =
            swatchColor.toLowerCase() === preset.color.toLowerCase() &&
            (!woodCode || woodCode.toUpperCase() === preset.code.toUpperCase());
          const dark = isDarkColor(preset.color);

          return (
            <button
              key={preset.code}
              type="button"
              onClick={() => handlePresetClick(preset)}
              className={`min-h-[46px] px-2.5 py-2 rounded-xl border text-right flex items-center gap-2 transition cursor-pointer ${
                isSelected
                  ? 'border-walnut bg-walnut-soft/70 ring-1 ring-walnut'
                  : 'border-border-warm bg-surface hover:bg-surface-subtle'
              }`}
            >
              <span
                className="w-7 h-7 rounded-lg border border-black/15 shrink-0 flex items-center justify-center"
                style={{backgroundColor: preset.color}}
              >
                {isSelected && (
                  <Check className={`w-4 h-4 stroke-[3] ${dark ? 'text-white' : 'text-ink'}`} />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-bold text-ink truncate">{preset.name}</span>
                <span className="block font-mono text-[11px] font-semibold text-ink-muted" dir="ltr">
                  {preset.code}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {typeof syncTheme === 'boolean' && onToggleSyncTheme && (
        <label className="flex items-center justify-between gap-3 pt-2.5 border-t border-border-warm/80 cursor-pointer">
          <div>
            <div className="text-xs font-extrabold text-ink">تلوين الموقع بالكامل بلون الخشب</div>
            <div className="text-[11px] font-semibold text-ink-muted">
              يغيّر ألوان الواجهة والأزرار والخلفية تلقائياً حسب اللون المختار
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={syncTheme}
            onClick={() => onToggleSyncTheme(!syncTheme)}
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
              syncTheme ? 'bg-walnut' : 'bg-border-warm'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
                syncTheme ? '-translate-x-1' : '-translate-x-6'
              }`}
            />
          </button>
        </label>
      )}
    </div>
  );
};
