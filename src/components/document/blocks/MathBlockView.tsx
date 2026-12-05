import React, { useEffect, useRef, useState } from 'react';
import { MathBlock } from '../../../types/document';
import katex from 'katex';
import { Trash2, Edit3, Check, AlertCircle } from 'lucide-react';

interface MathBlockViewProps {
  block: MathBlock;
  onChange: (updated: MathBlock) => void;
  onDelete: () => void;
}

export const MathBlockView: React.FC<MathBlockViewProps> = ({ block, onChange, onDelete }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [latexInput, setLatexInput] = useState(block.latex);
  const [parseError, setParseError] = useState<string | null>(null);

  useEffect(() => {
    setLatexInput(block.latex);
  }, [block.latex]);

  useEffect(() => {
    if (!isEditing && containerRef.current) {
      try {
        katex.render(block.latex || 'f(x) = 0', containerRef.current, {
          displayMode: block.displayMode === 'block',
          throwOnError: true,
        });
        setParseError(null);
      } catch (err: any) {
        setParseError(err?.message || 'Check your LaTeX syntax and try again.');
        katex.render(block.latex || 'f(x) = 0', containerRef.current, {
          displayMode: block.displayMode === 'block',
          throwOnError: false,
        });
      }
    }
  }, [block.latex, block.displayMode, isEditing]);

  const handleSave = () => {
    onChange({ ...block, latex: latexInput });
    setIsEditing(false);
  };

  return (
    <div className="group relative my-3 p-3 bg-slate-50/70 border border-slate-200 rounded-[10px] transition-colors duration-150">
      <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-slate-200 text-xs text-slate-600">
        <span className="font-semibold text-zinc-800">LaTeX formula</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() =>
              onChange({
                ...block,
                displayMode: block.displayMode === 'block' ? 'inline' : 'block',
              })
            }
            aria-label={`Switch equation display mode, currently ${block.displayMode}`}
            className="pressable px-2 py-1 rounded-[6px] bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-medium cursor-pointer"
          >
            {block.displayMode === 'block' ? 'Block mode' : 'Inline mode'}
          </button>
          <button
            type="button"
            onClick={() => {
              if (isEditing) handleSave();
              else setIsEditing(true);
            }}
            aria-label={isEditing ? 'Apply LaTeX equation' : 'Edit LaTeX equation'}
            title={isEditing ? 'Apply equation' : 'Edit LaTeX'}
            className="pressable p-1.5 rounded-[6px] text-slate-500 hover:text-[#286482] hover:bg-slate-200/70 cursor-pointer"
          >
            {isEditing ? (
              <Check className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Edit3 className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={onDelete}
            aria-label="Delete equation"
            title="Delete equation"
            className="pressable p-1.5 rounded-[6px] text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </div>

      {isEditing ? (
        <div className="space-y-2">
          <label htmlFor={`math-input-${block.id}`} className="sr-only">
            LaTeX equation source
          </label>
          <textarea
            id={`math-input-${block.id}`}
            value={latexInput}
            onChange={(e) => setLatexInput(e.target.value)}
            className="w-full font-mono text-base sm:text-xs p-2.5 bg-white border border-slate-300 rounded-[6px] text-zinc-900"
            rows={2}
            placeholder="e.g. \int_{0}^{1} x^2 dx"
          />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSave}
              className="pressable px-3 py-1.5 text-white rounded-[6px] text-xs font-semibold cursor-pointer"
              style={{ backgroundColor: 'var(--accent-solid)' }}
            >
              Apply equation
            </button>
            <button
              type="button"
              onClick={() => {
                setLatexInput(block.latex);
                setIsEditing(false);
              }}
              className="pressable px-2.5 py-1.5 rounded-[6px] text-xs font-medium text-slate-600 hover:bg-slate-200/70 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div>
          <button
            type="button"
            onClick={() => setIsEditing(true)}
            aria-label="Edit LaTeX equation"
            className={`w-full cursor-pointer overflow-x-auto py-2 rounded-[6px] hover:bg-white/80 transition-colors duration-150 ${
              block.displayMode === 'block' ? 'text-center' : 'text-left'
            } text-zinc-900`}
          >
            <div ref={containerRef} />
          </button>
          {parseError && (
            <div
              role="alert"
              className="mt-2 flex items-start gap-1.5 text-xs text-red-700 bg-red-50 border border-red-200 rounded-[6px] px-2.5 py-1.5"
            >
              <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" strokeWidth={1.75} aria-hidden="true" />
              <span>LaTeX syntax issue: {parseError} Select the formula to edit.</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
