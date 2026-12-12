import React from 'react';
import {EdgeBanding} from '../types/cutting';

interface EdgeBandingControlProps {
  edges: EdgeBanding;
  onChange: (edges: EdgeBanding) => void;
  compact?: boolean;
}

export const EdgeBandingControl: React.FC<EdgeBandingControlProps> = ({
  edges,
  onChange,
  compact = false,
}) => {
  const toggleSide = (side: keyof EdgeBanding) => {
    onChange({...edges, [side]: !edges[side]});
  };

  if (compact) {
    return (
      <div className="inline-flex items-center gap-2">
        <div
          className="relative w-12 h-11 flex items-center justify-center select-none"
          title="اضغط على أي جانب لتفعيل أو إلغاء شريط الحرف"
        >
          {/* Top edge */}
          <button
            type="button"
            onClick={() => toggleSide('top')}
            aria-label="شريط أعلى"
            className={`absolute top-0 left-2 right-2 h-2.5 rounded-full transition cursor-pointer ${
              edges.top ? 'bg-walnut' : 'bg-border-warm hover:bg-ink-muted/40'
            }`}
          />
          {/* Bottom edge */}
          <button
            type="button"
            onClick={() => toggleSide('bottom')}
            aria-label="شريط أسفل"
            className={`absolute bottom-0 left-2 right-2 h-2.5 rounded-full transition cursor-pointer ${
              edges.bottom ? 'bg-walnut' : 'bg-border-warm hover:bg-ink-muted/40'
            }`}
          />
          {/* Left edge */}
          <button
            type="button"
            onClick={() => toggleSide('left')}
            aria-label="شريط يسار"
            className={`absolute left-0 top-2 bottom-2 w-2.5 rounded-full transition cursor-pointer ${
              edges.left ? 'bg-walnut' : 'bg-border-warm hover:bg-ink-muted/40'
            }`}
          />
          {/* Right edge */}
          <button
            type="button"
            onClick={() => toggleSide('right')}
            aria-label="شريط يمين"
            className={`absolute right-0 top-2 bottom-2 w-2.5 rounded-full transition cursor-pointer ${
              edges.right ? 'bg-walnut' : 'bg-border-warm hover:bg-ink-muted/40'
            }`}
          />
          {/* Center box */}
          <div className="w-6 h-5 rounded-sm bg-surface-subtle border border-border-warm" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-border-warm/70">
      <div className="flex items-center gap-2">
        <span className="text-xs font-bold text-ink-muted whitespace-nowrap">شريط الحرف:</span>
        <div className="flex items-center gap-1">
          {(
            [
              {key: 'top', label: 'أعلى'},
              {key: 'bottom', label: 'أسفل'},
              {key: 'right', label: 'يمين'},
              {key: 'left', label: 'يسار'},
            ] as const
          ).map((s) => {
            const active = edges[s.key];
            return (
              <button
                key={s.key}
                type="button"
                onClick={() => toggleSide(s.key)}
                className={`min-h-[36px] px-2.5 rounded-lg text-xs font-bold border transition cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-walnut text-white border-walnut'
                    : 'bg-surface text-ink-muted border-border-warm hover:bg-surface-subtle'
                }`}
              >
                {s.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onChange({top: true, bottom: true, left: true, right: true})}
          className="min-h-[34px] px-2 rounded-lg text-[11px] font-bold text-walnut bg-walnut-soft hover:bg-walnut/15 transition cursor-pointer whitespace-nowrap"
        >
          4 جوانب
        </button>
        <button
          type="button"
          onClick={() => onChange({top: false, bottom: false, left: true, right: true})}
          className="min-h-[34px] px-2 rounded-lg text-[11px] font-bold text-ink-muted bg-surface-subtle hover:bg-border-warm/60 transition cursor-pointer whitespace-nowrap"
        >
          طولي 2
        </button>
        <button
          type="button"
          onClick={() => onChange({top: false, bottom: false, left: false, right: false})}
          className="min-h-[34px] px-2 rounded-lg text-[11px] font-bold text-ink-muted bg-surface-subtle hover:bg-border-warm/60 transition cursor-pointer whitespace-nowrap"
        >
          بدون
        </button>
      </div>
    </div>
  );
};
