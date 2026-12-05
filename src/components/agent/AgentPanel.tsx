import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Send,
  Check,
  X,
  Bot,
  User,
  PenTool,
  FileSpreadsheet,
  Layers,
  ChevronRight,
  KeyRound,
  AlertCircle,
} from 'lucide-react';
import { DNoteDocument } from '../../types/document';
import {
  AgentChatMessage,
  ProposedChange,
  sendAgentPrompt,
  applyProposedChange,
} from '../../services/agentService';

interface AgentPanelProps {
  document: DNoteDocument;
  onUpdateDocument: (updated: DNoteDocument) => void;
  onClose: () => void;
}

interface PanelMessage extends AgentChatMessage {
  isError?: boolean;
}

export const AgentPanel: React.FC<AgentPanelProps> = ({
  document: doc,
  onUpdateDocument,
  onClose,
}) => {
  const [messages, setMessages] = useState<PanelMessage[]>([
    {
      role: 'assistant',
      content:
        'I can build styled tables, callouts, whiteboard diagrams, and page layouts directly in your document. What would you like to add or edit?',
    },
  ]);
  const [inputPrompt, setInputPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [proposedChanges, setProposedChanges] = useState<ProposedChange[]>([]);

  const [showKeyModal, setShowKeyModal] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState(() => {
    try {
      return typeof window !== 'undefined' ? localStorage.getItem('d_ai_api_key') || '' : '';
    } catch {
      return '';
    }
  });

  useEffect(() => {
    if (!showKeyModal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowKeyModal(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showKeyModal]);

  const handleSend = async (customPrompt?: string) => {
    const textToSend = (customPrompt || inputPrompt).trim();
    if (!textToSend || isLoading) return;

    const newMessages: PanelMessage[] = [
      ...messages,
      { role: 'user', content: textToSend },
    ];
    setMessages(newMessages);
    setInputPrompt('');
    setIsLoading(true);

    try {
      const { replyText, toolCalls } = await sendAgentPrompt(
        newMessages,
        doc,
        (partialText) => {
          const cleanText = partialText.replace(
            /```json:tool_call[\s\S]*?```/g,
            '\n(Preparing document elements…)\n'
          );
          setMessages([
            ...newMessages,
            { role: 'assistant', content: cleanText },
          ]);
        }
      );

      const finalCleanText = replyText.replace(/```json:tool_call[\s\S]*?```/g, '').trim();
      setMessages([
        ...newMessages,
        {
          role: 'assistant',
          content:
            finalCleanText ||
            'Your document updates are ready below. Select Accept to insert them.',
        },
      ]);

      if (toolCalls.length > 0) {
        setProposedChanges((prev) => [...prev, ...toolCalls]);
      }
    } catch (err: any) {
      setMessages([
        ...newMessages,
        {
          role: 'assistant',
          isError: true,
          content: `Unable to reach the D-Ai backend (${err.message || 'connection failed'}). Check your API key in the key settings above or try again.`,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAcceptChange = (change: ProposedChange) => {
    const updatedDoc = applyProposedChange(doc, change);
    onUpdateDocument(updatedDoc);
    setProposedChanges((prev) => prev.filter((c) => c.id !== change.id));
  };

  const handleRejectChange = (changeId: string) => {
    setProposedChanges((prev) => prev.filter((c) => c.id !== changeId));
  };

  const handleAcceptAll = () => {
    let current = doc;
    for (const change of proposedChanges) {
      current = applyProposedChange(current, change);
    }
    onUpdateDocument(current);
    setProposedChanges([]);
  };

  const quickPrompts = [
    {
      title: 'Formal project proposal',
      prompt:
        'Draft a formal project proposal with executive summary, an architecture table with zebra striping, a whiteboard diagram, and callouts.',
      icon: Layers,
    },
    {
      title: 'Financial model table',
      prompt:
        'Create a styled financial projections table with Q1–Q4 revenue, margins, and a key insights callout.',
      icon: FileSpreadsheet,
    },
    {
      title: 'System architecture diagram',
      prompt:
        'Generate an architecture diagram on the whiteboard block connecting Web Client, D-Note AST Engine, and Word OpenXML Exporter.',
      icon: PenTool,
    },
  ];

  const saveApiKey = () => {
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('d_ai_api_key', apiKeyInput.trim());
      }
    } catch {
      // Ignore storage error
    }
    setShowKeyModal(false);
  };

  return (
    <aside
      aria-label="D'Note Agent"
      className="flex flex-col h-full border-l w-80 sm:w-96 max-w-full shrink-0 z-30"
      style={{
        backgroundColor: 'var(--surface-chrome)',
        borderColor: 'var(--border-subtle)',
        boxShadow: 'var(--shadow-floating)',
        color: 'var(--ink-primary)',
      }}
    >
      {/* Header */}
      <div
        className="flex items-center justify-between px-4 py-3 border-b shrink-0"
        style={{
          backgroundColor: 'var(--surface-subtle)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="w-7 h-7 rounded-[8px] flex items-center justify-center shrink-0"
            style={{
              backgroundColor: 'var(--accent-solid)',
              color: 'var(--ink-on-accent)',
            }}
            aria-hidden="true"
          >
            <Sparkles className="w-4 h-4" strokeWidth={1.75} />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold flex items-center gap-1.5 truncate" style={{ color: 'var(--ink-primary)' }}>
              <span>D&apos;Note Agent</span>
              <span
                className="text-[11px] font-medium px-1.5 py-0.5 rounded-[4px] border shrink-0"
                style={{
                  backgroundColor: 'var(--accent-tint)',
                  color: 'var(--accent-ink)',
                  borderColor: 'var(--accent-border)',
                }}
              >
                D-Ai
              </span>
            </h2>
            <p className="text-xs truncate" style={{ color: 'var(--ink-muted)' }}>
              Direct Word AST tool calling
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setShowKeyModal((prev) => !prev)}
            aria-label="Configure AI API key"
            aria-expanded={showKeyModal}
            title="Configure AI API key (Gemini / Groq)"
            className="pressable hover-surface p-1.5 rounded-[6px] cursor-pointer"
            style={{
              color: showKeyModal ? 'var(--accent-ink)' : 'var(--ink-muted)',
              backgroundColor: showKeyModal ? 'var(--accent-tint)' : 'transparent',
            }}
          >
            <KeyRound className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close agent panel"
            title="Close agent panel"
            className="pressable hover-surface p-1.5 rounded-[6px] cursor-pointer"
            style={{ color: 'var(--ink-muted)' }}
          >
            <X className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </div>

      {showKeyModal && (
        <div
          className="p-3.5 border-b text-xs space-y-2 shrink-0"
          style={{
            backgroundColor: 'var(--accent-tint)',
            borderColor: 'var(--accent-border)',
          }}
        >
          <label
            htmlFor="d-ai-api-key"
            className="font-semibold block"
            style={{ color: 'var(--accent-ink)' }}
          >
            Custom model API key (optional)
          </label>
          <p className="leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
            Enter a Google Gemini (AIza…) or Groq (gsk_…) key. Leave blank to use the default server key.
          </p>
          <input
            id="d-ai-api-key"
            type="password"
            placeholder="AIzaSy… or gsk_…"
            value={apiKeyInput}
            onChange={(e) => setApiKeyInput(e.target.value)}
            className="w-full px-2.5 py-1.5 border rounded-[6px] text-base sm:text-xs font-mono"
            style={{
              backgroundColor: 'var(--surface-chrome)',
              borderColor: 'var(--border-strong)',
              color: 'var(--ink-primary)',
            }}
          />
          <div className="flex justify-end gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => setShowKeyModal(false)}
              className="pressable hover-surface px-2.5 py-1 rounded-[6px] text-xs font-medium cursor-pointer"
              style={{ color: 'var(--ink-secondary)' }}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={saveApiKey}
              className="pressable hover-accent px-3 py-1 font-semibold rounded-[6px] text-xs cursor-pointer"
              style={{
                backgroundColor: 'var(--accent-solid)',
                color: 'var(--ink-on-accent)',
              }}
            >
              Save key
            </button>
          </div>
        </div>
      )}

      {/* Messages Scroll Area — overscroll-behavior: contain, text selectable */}
      <div className="flex-1 min-h-0 overflow-y-auto scroll-contain p-4 space-y-3.5 text-xs">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`flex gap-2.5 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {m.role === 'assistant' && (
              <div
                className="w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5"
                style={
                  m.isError
                    ? {
                        backgroundColor: 'var(--status-danger-bg)',
                        color: 'var(--status-danger-ink)',
                      }
                    : {
                        backgroundColor: 'var(--accent-tint)',
                        color: 'var(--accent-ink)',
                      }
                }
                aria-hidden="true"
              >
                {m.isError ? (
                  <AlertCircle className="w-3.5 h-3.5" strokeWidth={1.75} />
                ) : (
                  <Bot className="w-3.5 h-3.5" strokeWidth={1.75} />
                )}
              </div>
            )}
            <div
              role={m.isError ? 'alert' : undefined}
              className={`rounded-[12px] p-3 max-w-[85%] leading-[1.55] break-words ${
                m.role === 'user' ? 'rounded-tr-[4px]' : 'rounded-tl-[4px] border'
              }`}
              style={
                m.role === 'user'
                  ? {
                      backgroundColor: 'var(--accent-solid)',
                      color: 'var(--ink-on-accent)',
                    }
                  : m.isError
                  ? {
                      backgroundColor: 'var(--status-danger-bg)',
                      borderColor: 'var(--status-danger-border)',
                      color: 'var(--status-danger-ink)',
                    }
                  : {
                      backgroundColor: 'var(--surface-subtle)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--ink-primary)',
                    }
              }
            >
              <div className="whitespace-pre-wrap">{m.content}</div>
            </div>
            {m.role === 'user' && (
              <div
                className="w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5"
                style={{
                  backgroundColor: 'var(--surface-hover)',
                  color: 'var(--ink-secondary)',
                }}
                aria-hidden="true"
              >
                <User className="w-3.5 h-3.5" strokeWidth={1.75} />
              </div>
            )}
          </div>
        ))}

        {isLoading && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center gap-2 text-xs py-2"
            style={{ color: 'var(--ink-muted)' }}
          >
            <div
              className="w-4 h-4 border-2 border-t-transparent rounded-full animate-spin shrink-0"
              style={{ borderColor: 'var(--accent-solid)', borderTopColor: 'transparent' }}
              aria-hidden="true"
            />
            <span>Designing document elements…</span>
          </div>
        )}

        {/* Proposed Changes Review Box */}
        {proposedChanges.length > 0 && (
          <div
            className="mt-4 p-3 rounded-[12px] border space-y-2"
            style={{
              backgroundColor: 'var(--accent-tint)',
              borderColor: 'var(--accent-border)',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className="font-semibold text-xs flex items-center gap-1.5 tabular-nums"
                style={{ color: 'var(--accent-ink)' }}
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>Proposed elements ({proposedChanges.length})</span>
              </span>
              <button
                type="button"
                onClick={handleAcceptAll}
                className="text-xs font-semibold hover:underline cursor-pointer"
                style={{ color: 'var(--accent-ink)' }}
              >
                Accept all
              </button>
            </div>

            <div className="space-y-1.5">
              {proposedChanges.map((change) => (
                <div
                  key={change.id}
                  className="flex items-center justify-between gap-2 p-2 rounded-[8px] border text-xs"
                  style={{
                    backgroundColor: 'var(--surface-chrome)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <span
                    className="font-medium truncate min-w-0"
                    style={{ color: 'var(--ink-primary)' }}
                    title={change.description}
                  >
                    {change.description}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleAcceptChange(change)}
                      aria-label={`Accept change: ${change.description}`}
                      title="Accept and insert"
                      className="pressable p-1.5 rounded-[6px] cursor-pointer"
                      style={{
                        backgroundColor: 'var(--status-success-bg)',
                        color: 'var(--status-success-ink)',
                      }}
                    >
                      <Check className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRejectChange(change.id)}
                      aria-label={`Reject change: ${change.description}`}
                      title="Reject"
                      className="pressable hover-danger p-1.5 rounded-[6px] cursor-pointer"
                      style={{
                        backgroundColor: 'var(--surface-subtle)',
                        color: 'var(--ink-muted)',
                      }}
                    >
                      <X className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Quick Prompts */}
        {messages.length <= 2 && (
          <div className="pt-2">
            <p className="text-xs font-medium mb-2" style={{ color: 'var(--ink-muted)' }}>
              Starter prompts
            </p>
            <div className="space-y-1.5">
              {quickPrompts.map((qp, i) => {
                const Icon = qp.icon;
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleSend(qp.prompt)}
                    className="pressable hover-surface w-full text-left p-2.5 rounded-[10px] border flex items-start gap-2.5 cursor-pointer group"
                    style={{
                      backgroundColor: 'var(--surface-chrome)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--ink-primary)',
                    }}
                  >
                    <Icon
                      className="w-4 h-4 shrink-0 mt-0.5"
                      strokeWidth={1.75}
                      style={{ color: 'var(--accent-solid)' }}
                      aria-hidden="true"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-xs" style={{ color: 'var(--ink-primary)' }}>
                        {qp.title}
                      </div>
                      <div className="text-[11px] truncate mt-0.5" style={{ color: 'var(--ink-muted)' }}>
                        {qp.prompt}
                      </div>
                    </div>
                    <ChevronRight
                      className="w-3.5 h-3.5 shrink-0 mt-1"
                      strokeWidth={1.75}
                      style={{ color: 'var(--ink-muted)' }}
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Input Form */}
      <div
        className="p-3 border-t shrink-0"
        style={{
          backgroundColor: 'var(--surface-subtle)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="relative flex items-center"
        >
          <input
            type="text"
            aria-label="Prompt D'Note Agent"
            value={inputPrompt}
            onChange={(e) => setInputPrompt(e.target.value)}
            placeholder="Ask AI to build tables, diagrams, layouts…"
            className="w-full pl-3.5 pr-10 py-2 border rounded-full text-base sm:text-xs transition-colors duration-150"
            style={{
              backgroundColor: 'var(--surface-chrome)',
              borderColor: 'var(--border-strong)',
              color: 'var(--ink-primary)',
            }}
          />
          <button
            type="submit"
            disabled={!inputPrompt.trim() || isLoading}
            aria-label="Send prompt"
            title="Send prompt"
            className="pressable hover-accent absolute right-1.5 p-1.5 rounded-full disabled:opacity-40 cursor-pointer"
            style={{
              backgroundColor: 'var(--accent-solid)',
              color: 'var(--ink-on-accent)',
            }}
          >
            <Send className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </form>
      </div>
    </aside>
  );
};
