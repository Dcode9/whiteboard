import React from 'react';
import { DNoteDocument, DNoteBlock } from '../../types/document';
import { HeadingBlockView } from './blocks/HeadingBlockView';
import { ParagraphBlockView } from './blocks/ParagraphBlockView';
import { TableBlockView } from './blocks/TableBlockView';
import { CalloutBlockView } from './blocks/CalloutBlockView';
import { MathBlockView } from './blocks/MathBlockView';
import { WhiteboardBlockView } from './blocks/WhiteboardBlockView';
import { Type, Heading, Table, Lightbulb, PenTool, Hash, FilePlus } from 'lucide-react';

interface PaginatedDocumentViewProps {
  document: DNoteDocument;
  onUpdateDocument: (updated: DNoteDocument) => void;
  onExpandWhiteboard?: (blockId: string) => void;
}

export const PaginatedDocumentView: React.FC<PaginatedDocumentViewProps> = ({
  document: doc,
  onUpdateDocument,
  onExpandWhiteboard,
}) => {
  const { settings, blocks } = doc;

  // Split blocks into pages based on page breaks or virtual chunking
  const pages: DNoteBlock[][] = [];
  let currentPage: DNoteBlock[] = [];

  blocks.forEach((block) => {
    if (block.type === 'pagebreak') {
      pages.push(currentPage);
      currentPage = [];
    } else {
      currentPage.push(block);
    }
  });
  if (currentPage.length > 0 || pages.length === 0) {
    pages.push(currentPage);
  }

  const handleBlockChange = (index: number, updatedBlock: DNoteBlock) => {
    const nextBlocks = [...blocks];
    nextBlocks[index] = updatedBlock;
    onUpdateDocument({ ...doc, blocks: nextBlocks });
  };

  const handleBlockDelete = (index: number) => {
    const nextBlocks = blocks.filter((_, idx) => idx !== index);
    onUpdateDocument({ ...doc, blocks: nextBlocks });
  };

  const addBlock = (type: DNoteBlock['type']) => {
    let newBlock: DNoteBlock;
    const id = 'blk-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);

    if (type === 'heading') {
      newBlock = { id, type: 'heading', level: 2, text: 'New Section' };
    } else if (type === 'paragraph') {
      newBlock = { id, type: 'paragraph', runs: [{ text: '' }] };
    } else if (type === 'table') {
      newBlock = {
        id,
        type: 'table',
        headers: ['Feature', 'Description', 'Status'],
        rows: [
          ['Architecture', 'Word AST + WebBoard Canvas', 'Active'],
          ['Export', 'Native Office Open XML (.docx)', 'Ready'],
        ],
        style: {
          zebra: true,
          headerBg: '#286482',
          headerTextColor: '#ffffff',
          borderColor: '#cbd5e1',
          borderWidth: 1,
        },
      };
    } else if (type === 'callout') {
      newBlock = {
        id,
        type: 'callout',
        variant: 'tip',
        title: 'Document Callout',
        content: 'Add actionable notes or insights here.',
      };
    } else if (type === 'whiteboard') {
      newBlock = {
        id,
        type: 'whiteboard',
        title: 'Drawing Canvas',
        width: 650,
        height: 240,
        elements: [],
      };
    } else if (type === 'math') {
      newBlock = {
        id,
        type: 'math',
        latex: '\\sum_{n=1}^{\\infty} \\frac{1}{n^2} = \\frac{\\pi^2}{6}',
        displayMode: 'block',
      };
    } else if (type === 'pagebreak') {
      newBlock = { id, type: 'pagebreak' };
    } else {
      return;
    }

    onUpdateDocument({ ...doc, blocks: [...blocks, newBlock] });
  };

  const isLandscape = settings.orientation === 'landscape';

  // Paper Dimensions:
  // A4 Portrait: 210mm x 297mm -> approx 794px x 1123px (at 96 DPI)
  // A4 Landscape: 297mm x 210mm -> approx 1123px x 794px
  const pageDimensions = isLandscape
    ? { width: '1123px', minHeight: '794px' }
    : { width: '794px', minHeight: '1123px' };

  // Margins in px (1mm ≈ 3.78px)
  const padTop = `${Math.round(settings.margins.top * 3.78)}px`;
  const padRight = `${Math.round(settings.margins.right * 3.78)}px`;
  const padBottom = `${Math.round(settings.margins.bottom * 3.78)}px`;
  const padLeft = `${Math.round(settings.margins.left * 3.78)}px`;

  const insertActions: { type: DNoteBlock['type']; label: string; icon: React.ComponentType<any> }[] = [
    { type: 'paragraph', label: 'Paragraph', icon: Type },
    { type: 'heading', label: 'Heading', icon: Heading },
    { type: 'table', label: 'Table', icon: Table },
    { type: 'callout', label: 'Callout', icon: Lightbulb },
    { type: 'whiteboard', label: 'Whiteboard', icon: PenTool },
    { type: 'math', label: 'Math', icon: Hash },
    { type: 'pagebreak', label: 'Page break', icon: FilePlus },
  ];

  return (
    <div
      className="flex flex-col items-center py-8 px-4 min-h-full"
      style={{ backgroundColor: 'var(--surface-canvas)' }}
    >
      {/* Top Document Ruler — tabular-nums, sentence case */}
      <div
        className="hidden md:flex items-center justify-between text-xs border rounded-[8px] px-4 py-1.5 mb-3 select-none tabular-nums"
        style={{
          width: pageDimensions.width,
          maxWidth: '100%',
          backgroundColor: 'var(--surface-chrome)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--ink-muted)',
          boxShadow: 'var(--shadow-chrome)',
        }}
      >
        <span className="font-medium font-mono" style={{ color: 'var(--ink-secondary)' }}>
          Ruler · 0–{isLandscape ? '297' : '210'} mm
        </span>
        <div className="flex items-center gap-4 font-mono">
          <span>
            Margins {settings.margins.top}/{settings.margins.right}/{settings.margins.bottom}/{settings.margins.left} mm
          </span>
          <span className="capitalize">{settings.orientation}</span>
          <span>{settings.pageSize}</span>
        </div>
      </div>

      {/* Pages Container */}
      <div className="space-y-8 flex flex-col items-center max-w-full">
        {pages.map((pageBlocks, pageIndex) => (
          <article
            key={pageIndex}
            aria-label={`Page ${pageIndex + 1} of ${pages.length}`}
            className="relative flex flex-col border max-w-full"
            style={{
              width: pageDimensions.width,
              minHeight: pageDimensions.minHeight,
              paddingTop: padTop,
              paddingRight: padRight,
              paddingBottom: padBottom,
              paddingLeft: padLeft,
              backgroundColor: 'var(--surface-paper)',
              borderColor: 'var(--border-subtle)',
              boxShadow: 'var(--shadow-paper)',
              color: '#18181b',
            }}
          >
            {/* Header Band */}
            <div
              className="absolute top-0 left-0 right-0 px-8 py-3 border-b border-slate-100 flex items-center text-xs text-slate-500 select-none"
              style={{
                justifyContent:
                  settings.header.alignment === 'center'
                    ? 'center'
                    : settings.header.alignment === 'left'
                    ? 'flex-start'
                    : 'flex-end',
              }}
            >
              <span>{settings.header.text || doc.title}</span>
            </div>

            {/* Main Content Flow */}
            <div className="flex-1 w-full min-w-0">
              {blocks.length === 0 && pageIndex === 0 ? (
                <div className="my-16 mx-auto max-w-sm text-center p-6 rounded-[12px] border border-dashed border-slate-300 bg-slate-50/70">
                  <p className="text-sm font-semibold text-slate-900 mb-1">Empty document</p>
                  <p className="text-xs text-slate-600 leading-relaxed mb-4">
                    Add a heading, paragraph, table, or whiteboard diagram below, or ask the Agent to draft a page.
                  </p>
                  <div className="flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => addBlock('heading')}
                      className="pressable px-3 py-1.5 rounded-[8px] text-xs font-semibold text-white cursor-pointer"
                      style={{ backgroundColor: 'var(--accent-solid)' }}
                    >
                      Add heading
                    </button>
                    <button
                      type="button"
                      onClick={() => addBlock('paragraph')}
                      className="pressable px-3 py-1.5 rounded-[8px] text-xs font-medium border border-slate-300 bg-white text-slate-800 cursor-pointer"
                    >
                      Add paragraph
                    </button>
                  </div>
                </div>
              ) : (
                pageBlocks.map((block) => {
                  const globalIndex = blocks.findIndex((b) => b.id === block.id);
                  if (block.type === 'heading') {
                    return (
                      <HeadingBlockView
                        key={block.id}
                        block={block}
                        onChange={(u) => handleBlockChange(globalIndex, u)}
                        onDelete={() => handleBlockDelete(globalIndex)}
                      />
                    );
                  } else if (block.type === 'paragraph') {
                    return (
                      <ParagraphBlockView
                        key={block.id}
                        block={block}
                        onChange={(u) => handleBlockChange(globalIndex, u)}
                        onDelete={() => handleBlockDelete(globalIndex)}
                      />
                    );
                  } else if (block.type === 'table') {
                    return (
                      <TableBlockView
                        key={block.id}
                        block={block}
                        onChange={(u) => handleBlockChange(globalIndex, u)}
                        onDelete={() => handleBlockDelete(globalIndex)}
                      />
                    );
                  } else if (block.type === 'callout') {
                    return (
                      <CalloutBlockView
                        key={block.id}
                        block={block}
                        onChange={(u) => handleBlockChange(globalIndex, u)}
                        onDelete={() => handleBlockDelete(globalIndex)}
                      />
                    );
                  } else if (block.type === 'math') {
                    return (
                      <MathBlockView
                        key={block.id}
                        block={block}
                        onChange={(u) => handleBlockChange(globalIndex, u)}
                        onDelete={() => handleBlockDelete(globalIndex)}
                      />
                    );
                  } else if (block.type === 'whiteboard') {
                    return (
                      <WhiteboardBlockView
                        key={block.id}
                        block={block}
                        onChange={(u) => handleBlockChange(globalIndex, u)}
                        onDelete={() => handleBlockDelete(globalIndex)}
                        onExpandToBoard={() => onExpandWhiteboard?.(block.id)}
                      />
                    );
                  }
                  return null;
                })
              )}
            </div>

            {/* Footer Band */}
            <div
              className="absolute bottom-0 left-0 right-0 px-8 py-3 border-t border-slate-100 flex items-center text-xs text-slate-500 select-none tabular-nums"
              style={{
                justifyContent:
                  settings.footer.alignment === 'center'
                    ? 'center'
                    : settings.footer.alignment === 'left'
                    ? 'flex-start'
                    : 'flex-end',
              }}
            >
              <span>
                {settings.footer.text ? `${settings.footer.text}  |  ` : ''}
                {settings.footer.showPageNumber && `Page ${pageIndex + 1} of ${pages.length}`}
              </span>
            </div>
          </article>
        ))}
      </div>

      {/* In-Page Quick Insert Action Bar — concentric radii: outer 14px = inner 8px + 6px padding */}
      <div
        role="toolbar"
        aria-label="Insert document block"
        className="sticky bottom-5 mt-6 z-20 flex items-center gap-1 p-1.5 border rounded-[14px] max-w-full overflow-x-auto scroll-contain"
        style={{
          backgroundColor: 'var(--surface-elevated)',
          borderColor: 'var(--border-subtle)',
          boxShadow: 'var(--shadow-floating)',
        }}
      >
        {insertActions.map(({ type, label, icon: Icon }) => (
          <button
            key={type}
            type="button"
            onClick={() => addBlock(type)}
            className="pressable hover-surface flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] text-xs font-medium shrink-0 cursor-pointer"
            style={{ color: 'var(--ink-secondary)' }}
          >
            <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </div>
    </div>
  );
};
