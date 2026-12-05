import React from 'react';
import { CalloutBlock } from '../../../types/document';
import { Info, Lightbulb, AlertTriangle, Bookmark, Quote, Trash2 } from 'lucide-react';

interface CalloutBlockViewProps {
  block: CalloutBlock;
  onChange: (updated: CalloutBlock) => void;
  onDelete: () => void;
}

export const CalloutBlockView: React.FC<CalloutBlockViewProps> = ({ block, onChange, onDelete }) => {
  const variantStyles: Record<
    string,
    { label: string; border: string; bg: string; iconColor: string; icon: React.ComponentType<any> }
  > = {
    info: {
      label: 'Info',
      border: 'border-[#286482]',
      bg: 'bg-[#edf5f9]/75',
      iconColor: 'text-[#286482]',
      icon: Info,
    },
    tip: {
      label: 'Tip',
      border: 'border-emerald-600',
      bg: 'bg-emerald-50/75',
      iconColor: 'text-emerald-700',
      icon: Lightbulb,
    },
    warning: {
      label: 'Warning',
      border: 'border-amber-600',
      bg: 'bg-amber-50/80',
      iconColor: 'text-amber-700',
      icon: AlertTriangle,
    },
    note: {
      label: 'Note',
      border: 'border-slate-400',
      bg: 'bg-slate-50',
      iconColor: 'text-slate-600',
      icon: Bookmark,
    },
    quote: {
      label: 'Quote',
      border: 'border-[#bf4520]',
      bg: 'bg-orange-50/60',
      iconColor: 'text-[#bf4520]',
      icon: Quote,
    },
  };

  const current = variantStyles[block.variant] || variantStyles.info;
  const IconComponent = current.icon;

  const cycleVariant = () => {
    const variants: CalloutBlock['variant'][] = ['info', 'tip', 'warning', 'note', 'quote'];
    const nextIdx = (variants.indexOf(block.variant) + 1) % variants.length;
    onChange({ ...block, variant: variants[nextIdx] });
  };

  return (
    <div
      className={`group relative my-3 p-3.5 rounded-r-[8px] border-l-[3px] ${current.border} ${current.bg} transition-colors duration-150`}
    >
      <div className="flex items-start gap-2.5">
        <button
          type="button"
          onClick={cycleVariant}
          aria-label={`Change callout style, currently ${current.label}`}
          title={`Style: ${current.label} (click to cycle)`}
          className={`pressable mt-0.5 p-1 rounded-[6px] cursor-pointer shrink-0 ${current.iconColor}`}
        >
          <IconComponent className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
        </button>

        <div className="flex-1 min-w-0 space-y-1">
          <input
            type="text"
            aria-label="Callout title"
            value={block.title || ''}
            onChange={(e) => onChange({ ...block, title: e.target.value })}
            placeholder="Callout title…"
            className="w-full font-semibold text-sm bg-transparent rounded-[4px] px-1 text-zinc-900"
          />
          <textarea
            aria-label="Callout content"
            rows={Math.max(1, Math.ceil((block.content || '').length / 90))}
            value={block.content}
            onChange={(e) => onChange({ ...block, content: e.target.value })}
            placeholder="Callout content…"
            className="w-full resize-none bg-transparent text-sm leading-[1.55] rounded-[4px] px-1 text-zinc-800"
          />
        </div>

        <button
          type="button"
          onClick={onDelete}
          aria-label="Delete callout"
          title="Delete callout"
          className="pressable opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 p-1 rounded-[6px] text-slate-400 hover:text-red-600 hover:bg-red-50 shrink-0 cursor-pointer transition-opacity duration-150"
        >
          <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
