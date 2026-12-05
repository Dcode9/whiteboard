import React from 'react';
import { Trash2 } from 'lucide-react';
import { ParagraphBlock } from '../../../types/document';

interface ParagraphBlockViewProps {
  block: ParagraphBlock;
  onChange: (updated: ParagraphBlock) => void;
  onDelete: () => void;
}

export const ParagraphBlockView: React.FC<ParagraphBlockViewProps> = ({ block, onChange, onDelete }) => {
  const textContent = block.runs.map((r) => r.text).join('');

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newText = e.target.value;
    if (block.runs.length === 1) {
      onChange({
        ...block,
        runs: [{ ...block.runs[0], text: newText }],
      });
    } else {
      onChange({
        ...block,
        runs: [{ text: newText }],
      });
    }
  };

  return (
    <div className="group relative my-1.5 flex items-start gap-1">
      {block.runs.length > 1 ? (
        <div
          contentEditable
          suppressContentEditableWarning
          role="textbox"
          aria-multiline="true"
          aria-label="Rich text paragraph"
          onBlur={(e) => {
            onChange({
              ...block,
              runs: [{ text: e.currentTarget.innerText }],
            });
          }}
          className="flex-1 min-w-0 text-zinc-800 text-[11pt] leading-[1.6] [text-wrap:pretty] rounded-[6px] px-1 py-0.5"
          style={{ textAlign: block.align || 'left' }}
        >
          {block.runs.map((run, idx) => (
            <span
              key={idx}
              style={{
                fontWeight: run.bold ? 600 : 400,
                fontStyle: run.italic ? 'italic' : 'normal',
                textDecoration:
                  [
                    run.underline ? 'underline' : '',
                    run.strikethrough ? 'line-through' : '',
                  ]
                    .filter(Boolean)
                    .join(' ') || 'none',
                color: run.color || 'inherit',
                backgroundColor: run.highlight || 'transparent',
                fontFamily: run.fontFamily || 'inherit',
                fontSize: run.fontSize ? `${run.fontSize}pt` : 'inherit',
              }}
            >
              {run.text}
            </span>
          ))}
        </div>
      ) : (
        <textarea
          aria-label="Paragraph text"
          rows={Math.max(1, Math.ceil(textContent.length / 85))}
          value={textContent}
          onChange={handleTextChange}
          placeholder="Write a paragraph…"
          className="flex-1 min-w-0 resize-none bg-transparent text-zinc-800 text-[11pt] leading-[1.6] rounded-[6px] px-1 py-0.5 transition-colors duration-150"
          style={{
            textAlign: block.align || 'left',
            fontWeight: block.runs[0]?.bold ? 600 : 400,
            fontStyle: block.runs[0]?.italic ? 'italic' : 'normal',
            color: block.runs[0]?.color || 'inherit',
          }}
        />
      )}
      <button
        type="button"
        onClick={onDelete}
        aria-label="Delete paragraph"
        title="Delete paragraph"
        className="pressable opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 p-1 mt-0.5 rounded-[6px] text-slate-400 hover:text-red-600 hover:bg-red-50 shrink-0 cursor-pointer transition-opacity duration-150"
      >
        <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
      </button>
    </div>
  );
};
