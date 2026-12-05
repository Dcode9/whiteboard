import React from 'react';
import { Trash2 } from 'lucide-react';
import { HeadingBlock } from '../../../types/document';

interface HeadingBlockViewProps {
  block: HeadingBlock;
  onChange: (updated: HeadingBlock) => void;
  onDelete: () => void;
}

export const HeadingBlockView: React.FC<HeadingBlockViewProps> = ({ block, onChange, onDelete }) => {
  const levelClasses: Record<number, string> = {
    1: 'text-2xl sm:text-3xl font-bold leading-[1.2] tracking-[-0.02em] text-zinc-900 border-b border-slate-200 pb-2 mb-3 mt-4',
    2: 'text-xl sm:text-2xl font-semibold leading-[1.25] tracking-[-0.015em] text-zinc-900 mt-5 mb-2',
    3: 'text-lg sm:text-xl font-semibold leading-[1.3] tracking-[-0.01em] text-zinc-800 mt-4 mb-1.5',
    4: 'text-base sm:text-lg font-semibold leading-[1.35] text-zinc-800 mt-3 mb-1',
    5: 'text-sm sm:text-base font-semibold leading-[1.4] text-slate-700 mt-2.5 mb-1',
    6: 'text-sm font-semibold leading-[1.4] text-slate-600 mt-2 mb-1',
  };

  return (
    <div className="group relative my-1 flex items-center gap-1">
      <input
        type="text"
        aria-label={`Heading level ${block.level}`}
        value={block.text}
        onChange={(e) => onChange({ ...block, text: e.target.value })}
        placeholder={`Heading ${block.level}…`}
        className={`w-full min-w-0 bg-transparent rounded-[6px] px-1 transition-colors duration-150 ${levelClasses[block.level] || levelClasses[1]}`}
        style={{ textAlign: block.align || 'left' }}
      />
      <button
        type="button"
        onClick={onDelete}
        aria-label="Delete heading"
        title="Delete heading"
        className="pressable opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 p-1 rounded-[6px] text-slate-400 hover:text-red-600 hover:bg-red-50 shrink-0 cursor-pointer transition-opacity duration-150"
      >
        <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
      </button>
    </div>
  );
};
