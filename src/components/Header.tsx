import React, { useState } from 'react';
import {
  FileText,
  PenTool,
  Columns2,
  Download,
  Sparkles,
  Settings,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { DNoteDocument, AppMode } from '../types/document';
import { exportToDocx } from '../services/docxExporter';

interface Props {
  document: DNoteDocument;
  saveStatus: 'saving' | 'saved' | 'unavailable' | 'protected';
  onUpdateDocument: (doc: DNoteDocument) => void;
  appMode: AppMode;
  onChangeMode: (mode: AppMode) => void;
  isAgentOpen: boolean;
  onToggleAgent: () => void;
}

export const Header: React.FC<Props> = ({
  document: doc,
  saveStatus,
  onUpdateDocument,
  appMode,
  onChangeMode,
  isAgentOpen,
  onToggleAgent,
}) => {
  const [isExporting, setIsExporting] = useState(false);
  const [showLayoutMenu, setShowLayoutMenu] = useState(false);

  const handleExport = async () => {
    try {
      setIsExporting(true);
      await exportToDocx(doc);
    } catch (err) {
      console.error('Export failed:', err);
      alert('Failed to export Word document: ' + (err as Error).message);
    } finally {
      setIsExporting(false);
    }
  };

  const toggleOrientation = () => {
    onUpdateDocument({
      ...doc,
      settings: {
        ...doc.settings,
        orientation: doc.settings.orientation === 'portrait' ? 'landscape' : 'portrait',
      },
    });
  };

  const setPageSize = (size: 'A4' | 'Letter') => {
    onUpdateDocument({
      ...doc,
      settings: {
        ...doc.settings,
        pageSize: size,
      },
    });
  };

  return (
    <header className="min-h-[56px] bg-[var(--dn-sheet)] border-b border-[var(--dn-rule)] px-4 flex items-center justify-between gap-3 z-40 select-none">
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex items-center gap-2 shrink-0">
          <div className="w-8 h-8 rounded-md bg-[var(--dn-ink)] text-[var(--dn-sheet)] flex items-center justify-center font-bold text-sm tracking-tight">
            D’
          </div>
          <span className="font-semibold text-[var(--dn-ink)] tracking-tight hidden sm:inline text-sm">
            D’Note
          </span>
        </div>

        <div className="h-5 w-px bg-[var(--dn-rule)] shrink-0" aria-hidden="true" />

        <label className="sr-only" htmlFor="doc-title-input">
          Document title
        </label>
        <input
          id="doc-title-input"
          type="text"
          value={doc.title}
          onChange={(e) => onUpdateDocument({ ...doc, title: e.target.value })}
          className="font-medium text-[var(--dn-ink)] text-sm bg-transparent hover:bg-[var(--dn-well)] focus:bg-[var(--dn-sheet)] rounded-md px-2.5 py-1.5 min-h-[36px] max-w-[160px] sm:max-w-[240px] border border-transparent focus:border-[var(--dn-accent)] dn-btn"
          title="Rename document"
        />

        <div
          role="status"
          aria-live="polite"
          className={`hidden lg:inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-md border ${
            saveStatus === 'saved'
              ? 'text-[var(--dn-success)] bg-[var(--dn-success-tint)] border-[var(--dn-rule)]'
              : 'text-[var(--dn-warn)] bg-[var(--dn-warn-tint)] border-[var(--dn-warn-border)]'
          }`}
        >
          {saveStatus === 'saved' ? (
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
          )}
          <span>
            {saveStatus === 'saved' ? 'Saved on device' : saveStatus === 'saving' ? 'Saving' : 'Not saved'}
          </span>
        </div>
      </div>

      <nav
        aria-label="Workspace mode"
        className="flex items-center p-1 bg-[var(--dn-well)] rounded-lg border border-[var(--dn-rule)] text-xs font-medium text-[var(--dn-ink-secondary)]"
      >
        {(
          [
            { id: 'document', label: 'Document', Icon: FileText },
            { id: 'split', label: 'Split', Icon: Columns2 },
            { id: 'whiteboard', label: 'Whiteboard', Icon: PenTool },
          ] as const
        ).map(({ id, label, Icon }) => {
          const active = appMode === id;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={active}
              onClick={() => onChangeMode(id)}
              className={`dn-btn flex items-center gap-1.5 px-3 min-h-[34px] rounded-md ${
                active
                  ? 'bg-[var(--dn-sheet)] text-[var(--dn-ink)] border border-[var(--dn-rule-strong)] font-semibold'
                  : 'border border-transparent hover:text-[var(--dn-ink)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{label}</span>
            </button>
          );
        })}
      </nav>

      <div className="flex items-center gap-2 shrink-0">
        <div className="relative">
          <button
            type="button"
            aria-label="Page layout settings"
            aria-expanded={showLayoutMenu}
            onClick={() => setShowLayoutMenu(!showLayoutMenu)}
            className="dn-btn min-w-[40px] min-h-[40px] flex items-center justify-center rounded-md text-[var(--dn-ink-secondary)] hover:text-[var(--dn-ink)] hover:bg-[var(--dn-well)] border border-[var(--dn-rule)]"
            title="Page layout settings"
          >
            <Settings className="w-4 h-4" aria-hidden="true" />
          </button>

          {showLayoutMenu && (
            <div className="absolute right-0 mt-2 w-60 bg-[var(--dn-sheet)] rounded-lg border border-[var(--dn-rule-strong)] p-3.5 z-50 text-xs space-y-3">
              <div>
                <span className="font-semibold text-[var(--dn-ink)] block mb-1.5">Page size</span>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['A4', 'Letter'] as const).map((size) => (
                    <button
                      key={size}
                      type="button"
                      aria-pressed={doc.settings.pageSize === size}
                      onClick={() => setPageSize(size)}
                      className={`dn-btn min-h-[34px] rounded-md border text-center ${
                        doc.settings.pageSize === size
                          ? 'border-[var(--dn-accent)] bg-[var(--dn-accent-tint)] text-[var(--dn-accent)] font-semibold'
                          : 'border-[var(--dn-rule)] text-[var(--dn-ink-secondary)] hover:bg-[var(--dn-well)]'
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="font-semibold text-[var(--dn-ink)] block mb-1.5">Orientation</span>
                <button
                  type="button"
                  onClick={toggleOrientation}
                  className="dn-btn w-full min-h-[34px] rounded-md border border-[var(--dn-rule)] hover:bg-[var(--dn-well)] text-center font-medium capitalize text-[var(--dn-ink)]"
                >
                  {doc.settings.orientation} (switch)
                </button>
              </div>

              <div className="space-y-1.5">
                <span className="font-semibold text-[var(--dn-ink)] block">Header and footer</span>
                <input
                  type="text"
                  aria-label="Header text"
                  placeholder="Header text"
                  value={doc.settings.header.text}
                  onChange={(e) =>
                    onUpdateDocument({
                      ...doc,
                      settings: {
                        ...doc.settings,
                        header: { ...doc.settings.header, text: e.target.value },
                      },
                    })
                  }
                  className="w-full px-2.5 py-1.5 bg-[var(--dn-desk)] border border-[var(--dn-rule)] rounded-md text-xs text-[var(--dn-ink)]"
                />
                <input
                  type="text"
                  aria-label="Footer text"
                  placeholder="Footer text"
                  value={doc.settings.footer.text}
                  onChange={(e) =>
                    onUpdateDocument({
                      ...doc,
                      settings: {
                        ...doc.settings,
                        footer: { ...doc.settings.footer, text: e.target.value },
                      },
                    })
                  }
                  className="w-full px-2.5 py-1.5 bg-[var(--dn-desk)] border border-[var(--dn-rule)] rounded-md text-xs text-[var(--dn-ink)]"
                />
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleExport}
          disabled={isExporting}
          className="dn-btn flex items-center gap-1.5 px-3 min-h-[40px] bg-[var(--dn-ink)] hover:opacity-90 text-[var(--dn-sheet)] rounded-md text-xs font-semibold disabled:opacity-45"
          title="Export to Microsoft Word (.docx)"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">{isExporting ? 'Exporting' : 'Export .docx'}</span>
        </button>

        <button
          type="button"
          aria-pressed={isAgentOpen}
          onClick={onToggleAgent}
          className={`dn-btn flex items-center gap-1.5 px-3 min-h-[40px] rounded-md text-xs font-semibold border ${
            isAgentOpen
              ? 'bg-[var(--dn-accent)] text-[var(--dn-sheet)] border-[var(--dn-accent)]'
              : 'bg-[var(--dn-accent-tint)] text-[var(--dn-accent)] border-[var(--dn-accent-border)] hover:bg-[var(--dn-well)]'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Agent</span>
        </button>
      </div>
    </header>
  );
};
