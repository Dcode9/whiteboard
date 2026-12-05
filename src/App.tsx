import React, { useState, useEffect, useCallback } from 'react';
import { AlertTriangle } from 'lucide-react';
import { DNoteDocument, AppMode, WhiteboardDrawingElement, WhiteboardBlock } from './types/document';
import { createDefaultDocument } from './utils/defaultDoc';
import { Header } from './components/Header';
import { PaginatedDocumentView } from './components/document/PaginatedDocumentView';
import { WhiteboardView } from './components/whiteboard/WhiteboardView';
import { AgentPanel } from './components/agent/AgentPanel';

export type WorkspaceTheme = 'light' | 'dark';

// Only open the known document shape. Keep unreadable data untouched for recovery.
const isStoredDocument = (value: any): value is DNoteDocument => {
  if (!value || typeof value !== 'object' || typeof value.id !== 'string' ||
      typeof value.title !== 'string' || !value.metadata || !Array.isArray(value.blocks)) return false;
  const settings = value.settings;
  if (!settings || !['A4', 'Letter'].includes(settings.pageSize) ||
      !['portrait', 'landscape'].includes(settings.orientation) ||
      !settings.margins || !['top', 'right', 'bottom', 'left'].every(key => Number.isFinite(settings.margins[key])) ||
      typeof settings.header?.text !== 'string' || typeof settings.footer?.text !== 'string' ||
      !settings.theme || typeof settings.theme.bodyFont !== 'string' ||
      typeof settings.theme.headingFont !== 'string' || !Number.isFinite(settings.theme.fontSize)) return false;
  return value.blocks.every((block: any) => {
    if (!block || typeof block.id !== 'string') return false;
    switch (block.type) {
      case 'heading': return typeof block.text === 'string' && [1, 2, 3, 4, 5, 6].includes(block.level);
      case 'paragraph': return Array.isArray(block.runs) && block.runs.every((run: any) => run && typeof run.text === 'string');
      case 'table': return Array.isArray(block.headers) && block.headers.every((cell: any) => typeof cell === 'string') &&
        Array.isArray(block.rows) && block.rows.every((row: any) => Array.isArray(row) && row.every((cell: any) => typeof cell === 'string')) && !!block.style;
      case 'callout': return typeof block.content === 'string';
      case 'math': return typeof block.latex === 'string';
      case 'whiteboard': return Array.isArray(block.elements) && block.elements.every((element: any) => element &&
        typeof element.id === 'string' && typeof element.type === 'string' && typeof element.color === 'string' &&
        (element.points === undefined || (Array.isArray(element.points) && element.points.every((point: any) => point && Number.isFinite(point.x) && Number.isFinite(point.y)))));
      case 'toc': case 'pagebreak': return true;
      default: return false;
    }
  });
};

const loadDocument = () => {
  try {
    const saved = localStorage.getItem('d_note_current_doc');
    if (saved !== null) {
      try {
        const document = JSON.parse(saved);
        if (isStoredDocument(document)) return { document, protectedData: false, storageUnavailable: false };
      } catch {
        // Do not replace an unreadable saved document with the default.
      }
      return { document: createDefaultDocument(), protectedData: true, storageUnavailable: false };
    }
  } catch {
    // Never write over data that could not be checked at startup.
    return { document: createDefaultDocument(), protectedData: false, storageUnavailable: true };
  }
  return { document: createDefaultDocument(), protectedData: false, storageUnavailable: false };
};

const loadInitialTheme = (): WorkspaceTheme => {
  try {
    const saved = localStorage.getItem('d_note_theme');
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Ignore storage read failure
  }
  return 'light';
};

export const App: React.FC = () => {
  const [loaded] = useState(loadDocument);
  const [document, setDocument] = useState<DNoteDocument>(loaded.document);
  const [saveStatus, setSaveStatus] = useState<'saving' | 'saved' | 'unavailable' | 'protected'>('saving');
  const [appMode, setAppMode] = useState<AppMode>('document');
  const [isAgentOpen, setIsAgentOpen] = useState(true);
  const [theme, setTheme] = useState<WorkspaceTheme>(loadInitialTheme);

  // Apply theme attribute to root and update meta theme-color
  useEffect(() => {
    const root = window.document.documentElement;
    root.setAttribute('data-theme', theme);
    const metaTheme = window.document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#14161a' : '#f4f5f7');
    }
    try {
      localStorage.setItem('d_note_theme', theme);
    } catch {
      // Ignore storage write failure
    }
  }, [theme]);

  // Suppress CSS transitions for a single frame during theme swap so colors never smear
  const handleToggleTheme = useCallback(() => {
    const root = window.document.documentElement;
    root.classList.add('theme-switching');
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
    // Force style flush, then restore transitions on the next animation frame
    void window.getComputedStyle(root).opacity;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        root.classList.remove('theme-switching');
      });
    });
  }, []);

  // Document auto-save is local to this device, not a backend/cloud save.
  useEffect(() => {
    if (loaded.storageUnavailable) {
      setSaveStatus('unavailable');
      return;
    }
    if (loaded.protectedData) {
      setSaveStatus('protected');
      return;
    }
    try {
      localStorage.setItem('d_note_current_doc', JSON.stringify(document));
      setSaveStatus('saved');
    } catch {
      setSaveStatus('unavailable');
    }
  }, [document, loaded.protectedData, loaded.storageUnavailable]);

  const handleInsertDrawingToDoc = (elements: WhiteboardDrawingElement[], title: string) => {
    const newBlock: WhiteboardBlock = {
      id: 'wb-' + Date.now(),
      type: 'whiteboard',
      title: title || 'Drawing Snapshot',
      width: 650,
      height: 240,
      elements,
    };
    setDocument((prev) => ({
      ...prev,
      blocks: [...prev.blocks, newBlock],
    }));
    // Switch back to document mode to see the insertion
    setAppMode('document');
  };

  return (
    <div
      className="flex flex-col h-[100dvh] w-full overflow-hidden"
      style={{ backgroundColor: 'var(--surface-canvas)', color: 'var(--ink-primary)' }}
    >
      <a href="#workspace-main" className="skip-link">
        Skip to workspace
      </a>

      {/* Top Navbar */}
      <Header
        document={document}
        saveStatus={saveStatus}
        onUpdateDocument={setDocument}
        appMode={appMode}
        onChangeMode={setAppMode}
        isAgentOpen={isAgentOpen}
        onToggleAgent={() => setIsAgentOpen((prev) => !prev)}
        theme={theme}
        onToggleTheme={handleToggleTheme}
      />

      {(saveStatus === 'unavailable' || saveStatus === 'protected') && (
        <div
          role="status"
          aria-live="polite"
          className="shrink-0 flex items-center gap-2 px-4 py-2 text-xs font-medium border-b"
          style={{
            backgroundColor: 'var(--status-warn-bg)',
            color: 'var(--status-warn-ink)',
            borderColor: 'var(--status-warn-border)',
          }}
        >
          <AlertTriangle className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span>
            {saveStatus === 'protected'
              ? 'Existing saved data could not be opened and has been preserved untouched. Export .docx to keep your current edits.'
              : 'Local device storage is unavailable in this browser. You can keep editing, and export .docx before closing.'}
          </span>
        </div>
      )}

      {/* Main Workspace Area */}
      <main id="workspace-main" className="flex-1 flex min-h-0 min-w-0 overflow-hidden relative">
        {/* Workspace Center Viewports */}
        <div className="flex-1 flex min-w-0 min-h-0 overflow-hidden">
          {/* Keep each workspace mounted so mode changes do not discard drawings. */}
          <div
            className={
              appMode === 'whiteboard'
                ? 'hidden'
                : appMode === 'split'
                ? 'w-[55%] min-w-0 h-full overflow-y-auto scroll-contain border-r'
                : 'flex-1 min-w-0 h-full overflow-y-auto scroll-contain'
            }
            style={appMode === 'split' ? { borderColor: 'var(--border-subtle)' } : undefined}
          >
            <PaginatedDocumentView
              document={document}
              onUpdateDocument={setDocument}
              onExpandWhiteboard={() => setAppMode('whiteboard')}
            />
          </div>
          <div
            className={
              appMode === 'document'
                ? 'hidden'
                : appMode === 'split'
                ? 'w-[45%] min-w-0 h-full'
                : 'flex-1 min-w-0 h-full'
            }
          >
            <WhiteboardView onInsertToDocument={handleInsertDrawingToDoc} theme={theme} />
          </div>
        </div>

        {/* AI Agent Sidecar */}
        {isAgentOpen && (
          <AgentPanel
            document={document}
            onUpdateDocument={setDocument}
            onClose={() => setIsAgentOpen(false)}
          />
        )}
      </main>
    </div>
  );
};

export default App;
