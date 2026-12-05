import React, { useState, useRef, useEffect } from 'react';
import {
  FileText,
  PenTool,
  Columns2,
  Download,
  Sparkles,
  Settings,
  CheckCircle2,
  AlertCircle,
  Sun,
  Moon,
  X,
} from 'lucide-react';
import { DNoteDocument, AppMode } from '../types/document';
import { exportToDocx } from '../services/docxExporter';
import type { WorkspaceTheme } from '../App';

interface HeaderProps {
  document: DNoteDocument;
  saveStatus: 'saving' | 'saved' | 'unavailable' | 'protected';
  onUpdateDocument: (doc: DNoteDocument) => void;
  appMode: AppMode;
  onChangeMode: (mode: AppMode) => void;
  isAgentOpen: boolean;
  onToggleAgent: () => void;
  theme: WorkspaceTheme;
  onToggleTheme: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  document: doc,
  saveStatus,
  onUpdateDocument,
  appMode,
  onChangeMode,
  isAgentOpen,
  onToggleAgent,
  theme,
  onToggleTheme,
}) => {
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [showLayoutMenu, setShowLayoutMenu] = useState(false);
  const layoutMenuRef = useRef<HTMLDivElement>(null);

  // Close layout settings popover on Escape or outside click
  useEffect(() => {
    if (!showLayoutMenu) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowLayoutMenu(false);
    };
    const handlePointerDown = (e: MouseEvent) => {
      if (layoutMenuRef.current && !layoutMenuRef.current.contains(e.target as Node)) {
        setShowLayoutMenu(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('mousedown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('mousedown', handlePointerDown);
    };
  }, [showLayoutMenu]);

  const handleExport = async () => {
    try {
      setExportError(null);
      setIsExporting(true);
      await exportToDocx(doc);
    } catch (err: any) {
      console.error('Export failed:', err);
      setExportError(
        err?.message
          ? `Unable to export .docx (${err.message}). Try again or check your document blocks.`
          : 'Unable to export .docx. Check your document content and try again.'
      );
    } finally {
      setIsExporting(false);
    }
  };

  const setOrientation = (orientation: 'portrait' | 'landscape') => {
    onUpdateDocument({
      ...doc,
      settings: {
        ...doc.settings,
        orientation,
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

  const modeItems: { id: AppMode; label: string; icon: React.ComponentType<any> }[] = [
    { id: 'document', label: 'Document', icon: FileText },
    { id: 'split', label: 'Split', icon: Columns2 },
    { id: 'whiteboard', label: 'Whiteboard', icon: PenTool },
  ];

  return (
    <header
      className="relative h-14 shrink-0 border-b px-3 sm:px-4 flex items-center justify-between gap-2 z-40"
      style={{
        backgroundColor: 'var(--surface-chrome)',
        borderColor: 'var(--border-subtle)',
        boxShadow: 'var(--shadow-chrome)',
      }}
    >
      {/* Brand & Document Title */}
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="flex items-center gap-2 shrink-0">
          <div
            className="w-8 h-8 rounded-[8px] flex items-center justify-center font-bold text-sm tracking-tight"
            style={{
              backgroundColor: 'var(--accent-solid)',
              color: 'var(--ink-on-accent)',
            }}
            aria-hidden="true"
          >
            D&apos;
          </div>
          <span
            className="font-semibold tracking-tight hidden sm:inline text-sm"
            style={{ color: 'var(--ink-primary)' }}
          >
            D&apos;Note
          </span>
        </div>

        <div
          className="h-5 w-px shrink-0"
          style={{ backgroundColor: 'var(--border-subtle)' }}
          aria-hidden="true"
        />

        <input
          type="text"
          aria-label="Document title"
          value={doc.title}
          onChange={(e) => onUpdateDocument({ ...doc, title: e.target.value })}
          placeholder="Untitled document"
          className="font-medium text-base sm:text-sm bg-transparent rounded-[6px] px-2 py-1 min-w-0 max-w-[160px] sm:max-w-[260px] truncate transition-colors duration-150 hover-surface"
          style={{ color: 'var(--ink-primary)' }}
          title="Rename document"
        />

        <div
          role="status"
          aria-live="polite"
          className="hidden lg:inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-0.5 rounded-full shrink-0 border"
          style={
            saveStatus === 'saved'
              ? {
                  backgroundColor: 'var(--status-success-bg)',
                  color: 'var(--status-success-ink)',
                  borderColor: 'var(--status-success-border)',
                }
              : {
                  backgroundColor: 'var(--status-warn-bg)',
                  color: 'var(--status-warn-ink)',
                  borderColor: 'var(--status-warn-border)',
                }
          }
        >
          {saveStatus === 'saved' ? (
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <AlertCircle className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          )}
          <span>
            {saveStatus === 'saved'
              ? 'Saved locally'
              : saveStatus === 'saving'
              ? 'Saving…'
              : 'Not saved'}
          </span>
        </div>
      </div>

      {/* Mode Switcher — concentric radii: outer 10px = inner 6px + 4px padding */}
      <div
        role="group"
        aria-label="Workspace mode"
        className="flex items-center p-1 rounded-[10px] border text-xs font-medium shrink-0"
        style={{
          backgroundColor: 'var(--surface-subtle)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        {modeItems.map(({ id, label, icon: Icon }) => {
          const isActive = appMode === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChangeMode(id)}
              aria-pressed={isActive}
              aria-label={`${label} view`}
              className="pressable flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-[6px] cursor-pointer"
              style={
                isActive
                  ? {
                      backgroundColor: 'var(--surface-elevated)',
                      color: 'var(--accent-ink)',
                      boxShadow: 'var(--shadow-chrome)',
                      fontWeight: 600,
                    }
                  : {
                      color: 'var(--ink-secondary)',
                    }
              }
            >
              <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span className="hidden sm:inline">{label}</span>
            </button>
          );
        })}
      </div>

      {/* Action Buttons: Theme, Layout, Export, Agent */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {/* Workspace Theme Toggle */}
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light workspace theme' : 'Switch to dark workspace theme'}
          aria-pressed={theme === 'dark'}
          title={theme === 'dark' ? 'Light theme' : 'Dark theme'}
          className="pressable hover-surface p-2 rounded-[8px] border cursor-pointer"
          style={{
            color: 'var(--ink-secondary)',
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--surface-chrome)',
          }}
        >
          {theme === 'dark' ? (
            <Sun className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <Moon className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          )}
        </button>

        {/* Layout Settings Menu */}
        <div className="relative" ref={layoutMenuRef}>
          <button
            type="button"
            onClick={() => setShowLayoutMenu((prev) => !prev)}
            aria-label="Page layout settings"
            aria-expanded={showLayoutMenu}
            aria-haspopup="dialog"
            title="Page layout settings"
            className="pressable hover-surface p-2 rounded-[8px] border cursor-pointer"
            style={{
              color: showLayoutMenu ? 'var(--accent-ink)' : 'var(--ink-secondary)',
              borderColor: showLayoutMenu ? 'var(--accent-border)' : 'var(--border-subtle)',
              backgroundColor: showLayoutMenu ? 'var(--accent-tint)' : 'var(--surface-chrome)',
            }}
          >
            <Settings className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          </button>

          {showLayoutMenu && (
            <div
              role="dialog"
              aria-label="Page layout settings"
              className="absolute right-0 mt-2 w-64 rounded-[14px] border p-3 z-50 text-xs space-y-3.5 scroll-contain max-h-[80dvh] overflow-y-auto"
              style={{
                backgroundColor: 'var(--surface-elevated)',
                borderColor: 'var(--border-subtle)',
                boxShadow: 'var(--shadow-popover)',
                color: 'var(--ink-primary)',
              }}
            >
              <div>
                <span className="font-semibold block mb-1.5" style={{ color: 'var(--ink-primary)' }}>
                  Page size
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['A4', 'Letter'] as const).map((size) => {
                    const selected = doc.settings.pageSize === size;
                    return (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setPageSize(size)}
                        aria-pressed={selected}
                        className="pressable py-1.5 rounded-[6px] border text-center cursor-pointer font-medium"
                        style={
                          selected
                            ? {
                                borderColor: 'var(--accent-solid)',
                                backgroundColor: 'var(--accent-tint)',
                                color: 'var(--accent-ink)',
                              }
                            : {
                                borderColor: 'var(--border-subtle)',
                                color: 'var(--ink-secondary)',
                              }
                        }
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="font-semibold block mb-1.5" style={{ color: 'var(--ink-primary)' }}>
                  Orientation
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['portrait', 'landscape'] as const).map((orient) => {
                    const selected = doc.settings.orientation === orient;
                    return (
                      <button
                        key={orient}
                        type="button"
                        onClick={() => setOrientation(orient)}
                        aria-pressed={selected}
                        className="pressable py-1.5 rounded-[6px] border text-center cursor-pointer font-medium capitalize"
                        style={
                          selected
                            ? {
                                borderColor: 'var(--accent-solid)',
                                backgroundColor: 'var(--accent-tint)',
                                color: 'var(--accent-ink)',
                              }
                            : {
                                borderColor: 'var(--border-subtle)',
                                color: 'var(--ink-secondary)',
                              }
                        }
                      >
                        {orient}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <div>
                  <label
                    htmlFor="doc-header-text"
                    className="font-semibold block mb-1"
                    style={{ color: 'var(--ink-primary)' }}
                  >
                    Page header
                  </label>
                  <input
                    id="doc-header-text"
                    type="text"
                    placeholder="e.g. Technical Specification"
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
                    className="w-full px-2.5 py-1.5 border rounded-[6px] text-base sm:text-xs"
                    style={{
                      backgroundColor: 'var(--surface-chrome)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--ink-primary)',
                    }}
                  />
                </div>
                <div>
                  <label
                    htmlFor="doc-footer-text"
                    className="font-semibold block mb-1"
                    style={{ color: 'var(--ink-primary)' }}
                  >
                    Page footer
                  </label>
                  <input
                    id="doc-footer-text"
                    type="text"
                    placeholder="e.g. Confidential"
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
                    className="w-full px-2.5 py-1.5 border rounded-[6px] text-base sm:text-xs"
                    style={{
                      backgroundColor: 'var(--surface-chrome)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--ink-primary)',
                    }}
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Word .docx Export Button */}
        <button
          type="button"
          onClick={handleExport}
          disabled={isExporting}
          aria-label="Export document to Microsoft Word (.docx)"
          title="Export to Microsoft Word (.docx)"
          className="pressable hover-surface flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] border text-xs font-semibold cursor-pointer disabled:opacity-50"
          style={{
            backgroundColor: 'var(--surface-chrome)',
            borderColor: 'var(--border-strong)',
            color: 'var(--ink-primary)',
          }}
        >
          <Download className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span className="hidden sm:inline">{isExporting ? 'Exporting…' : 'Export .docx'}</span>
        </button>

        {/* AI Agent Toggle — single primary accent fill in top bar */}
        <button
          type="button"
          onClick={onToggleAgent}
          aria-pressed={isAgentOpen}
          aria-label={isAgentOpen ? "Close D'Note Agent panel" : "Open D'Note Agent panel"}
          className="pressable hover-accent flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] text-xs font-semibold cursor-pointer border"
          style={
            isAgentOpen
              ? {
                  backgroundColor: 'var(--accent-solid)',
                  borderColor: 'var(--accent-solid)',
                  color: 'var(--ink-on-accent)',
                }
              : {
                  backgroundColor: 'var(--accent-tint)',
                  borderColor: 'var(--accent-border)',
                  color: 'var(--accent-ink)',
                }
          }
        >
          <Sparkles className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span>Agent</span>
        </button>
      </div>

      {/* Inline export error toast (replaces browser alert) */}
      {exportError && (
        <div
          role="alert"
          className="absolute right-4 top-16 z-50 max-w-sm flex items-start gap-2 rounded-[10px] border px-3 py-2.5 text-xs"
          style={{
            backgroundColor: 'var(--status-danger-bg)',
            borderColor: 'var(--status-danger-border)',
            color: 'var(--status-danger-ink)',
            boxShadow: 'var(--shadow-floating)',
          }}
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.75} aria-hidden="true" />
          <span className="flex-1 leading-relaxed">{exportError}</span>
          <button
            type="button"
            onClick={() => setExportError(null)}
            aria-label="Dismiss export error"
            className="p-0.5 rounded-[4px] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      )}
    </header>
  );
};
