import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Database,
  Headphones,
  Loader2,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { useOsa } from '../context/OsaContext';
import { apiRequest } from '../lib/api';
import type { PageId } from '../types/osa';

interface AssistantAction {
  label: string;
  page: PageId;
  anchor?: string;
}

interface ChatItem {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  engine?: 'gemini' | 'live-db';
  sourcesQueried?: string[];
  actions?: AssistantAction[];
}

interface AssistantApiResponse {
  reply: string;
  engine: 'gemini' | 'live-db';
  sourcesQueried: string[];
  actions: AssistantAction[];
}

function renderInlineFormatting(line: string): React.ReactNode {
  // Safely render **`code`**, **bold**, `code`, and *italic* without dangerouslySetInnerHTML
  const tokens = line.split(/(\*\*`[^`]+`\*\*|\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
  return tokens.map((tok, i) => {
    if (tok.startsWith('**`') && tok.endsWith('`**')) {
      return (
        <code
          key={i}
          className="px-1.5 py-0.5 rounded bg-[#E8F2EC] text-[#0B2E21] font-mono font-semibold text-[11.5px]"
        >
          {tok.slice(3, -3)}
        </code>
      );
    }
    if (tok.startsWith('**') && tok.endsWith('**')) {
      return (
        <strong key={i} className="font-semibold text-slate-900">
          {tok.slice(2, -2)}
        </strong>
      );
    }
    if (tok.startsWith('`') && tok.endsWith('`')) {
      return (
        <code
          key={i}
          className="px-1 py-0.5 rounded bg-slate-200/70 text-[#0B2E21] font-mono text-[11.5px]"
        >
          {tok.slice(1, -1)}
        </code>
      );
    }
    if (tok.startsWith('*') && tok.endsWith('*') && tok.length > 2) {
      return (
        <em key={i} className="italic text-slate-500">
          {tok.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={i}>{tok}</React.Fragment>;
  });
}

function FormattedMessage({ content }: { content: string }) {
  const lines = content.split('\n');
  return (
    <div className="flex flex-col gap-1 text-[12.5px] leading-relaxed text-slate-700">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={idx} className="h-1" />;
        if (trimmed.startsWith('- ') || trimmed.startsWith('• ')) {
          return (
            <div key={idx} className="flex items-start gap-1.5 pl-1">
              <span className="text-[#0B2E21] font-bold mt-0.5">•</span>
              <span className="flex-1">{renderInlineFormatting(trimmed.slice(2))}</span>
            </div>
          );
        }
        return <p key={idx}>{renderInlineFormatting(trimmed)}</p>;
      })}
    </div>
  );
}

interface OsaAssistantWidgetProps {
  open: boolean;
  onToggle: (next: boolean) => void;
}

export function OsaAssistantWidget({ open, onToggle }: OsaAssistantWidgetProps) {
  const { currentUser, backend, navigateTo } = useOsa();
  const [messages, setMessages] = useState<ChatItem[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [activeEngine, setActiveEngine] = useState<'gemini' | 'live-db'>('live-db');
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const scopeLabel = useMemo(() => {
    if (!currentUser) return 'Public Desk';
    if (currentUser.role === 'admin') return 'Full Admin DB';
    if (currentUser.role === 'faculty') return 'Faculty DB';
    return 'Personal Student DB';
  }, [currentUser]);

  const suggestedPrompts = useMemo(() => {
    if (!currentUser) {
      return [
        'What scholarship programs are open?',
        'How many dormitory beds are available?',
        'Show top downloadable forms & resources',
        'Who is the Head of OSA & office hours?',
      ];
    }
    if (currentUser.role === 'admin') {
      return [
        'How many students are enrolled right now?',
        'Search student Maria Clara',
        'Show pending scholarship applications',
        'What is the most downloaded resource?',
      ];
    }
    if (currentUser.role === 'faculty') {
      return [
        'Which activity proposals need endorsement?',
        'Show top downloaded campus resources',
        'Who is the Guidance Facilitator?',
        'Latest official OSA announcements',
      ];
    }
    return [
      'Show my enrollment record',
      'What is my scholarship status?',
      'Find forms & syllabi I can download',
      'How do I request a Student ID or clearance?',
    ];
  }, [currentUser]);

  // Clear conversation history immediately whenever the signed-in account changes (RA 10173 privacy)
  useEffect(() => {
    setMessages([]);
    setInput('');
  }, [currentUser?.id]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading, open]);

  const sendQuestion = async (questionText: string) => {
    const clean = questionText.trim();
    if (!clean || loading) return;

    const userItem: ChatItem = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: clean,
    };

    const nextHistory = [...messages, userItem];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    try {
      const res = await apiRequest<AssistantApiResponse>('/api/assistant/chat', {
        method: 'POST',
        body: {
          message: clean,
          history: nextHistory.slice(-8).map((m) => ({ role: m.role, content: m.content })),
        },
      });
      setActiveEngine(res.engine);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: res.reply,
          engine: res.engine,
          sourcesQueried: res.sourcesQueried,
          actions: res.actions,
        },
      ]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          content: err?.message || 'Unable to reach the OSA Help Desk service right now.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendQuestion(input);
  };

  return (
    <>
      {/* Floating Help Desk Trigger Pill */}
      {!open && (
        <button
          type="button"
          onClick={() => onToggle(true)}
          aria-label="Open WVSU-CAF OSA AI Help Desk"
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 bg-[#0B2E21] hover:bg-[#144432] text-white pl-3.5 pr-4 py-2.5 rounded-full shadow-lg border border-[#E8B93C]/40 transition-all cursor-pointer"
        >
          <span className="relative flex items-center justify-center w-6 h-6 rounded-full bg-[#E8B93C] text-[#1C1400]">
            <Headphones className="w-3.5 h-3.5" />
            <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400 ring-2 ring-[#0B2E21]" />
          </span>
          <span className="text-[13px] font-semibold tracking-tight">OSA Help Desk AI</span>
        </button>
      )}

      {/* Floating Help Desk Drawer */}
      {open && (
        <div
          className="fixed bottom-4 right-4 z-50 w-[410px] max-w-[calc(100vw-24px)] h-[580px] max-h-[84vh] bg-white border border-slate-200 rounded-xl shadow-2xl flex flex-col overflow-hidden"
          role="dialog"
          aria-label="WVSU-CAF OSA AI Help Desk"
        >
          {/* Header */}
          <div className="bg-[#0B2E21] text-white px-4 py-3 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-[#164231] border border-[#E8B93C]/40 text-[#E8B93C] flex items-center justify-center shrink-0">
                <Headphones className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h2 className="text-[13.5px] font-bold leading-tight truncate">
                    WVSU-CAF OSA Help Desk AI
                  </h2>
                </div>
                <div className="flex items-center gap-1.5 text-[10.5px] text-[#9CC0B0] mt-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  <span>
                    {activeEngine === 'gemini' ? 'Gemini AI + Live DB' : 'Real-Time Live DB'} • {scopeLabel}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => setMessages([])}
                  title="Reset conversation"
                  aria-label="Reset conversation"
                  className="p-1.5 rounded-md text-[#9CC0B0] hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => onToggle(false)}
                aria-label="Close Help Desk"
                className="p-1.5 rounded-md text-[#9CC0B0] hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Live Data Status Strip */}
          <div className="px-4 py-1.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-[11px] text-slate-500 shrink-0">
            <span className="inline-flex items-center gap-1 font-medium">
              <Database className="w-3 h-3 text-[#0B2E21]" />
              <span>
                Connected to{' '}
                {backend.mode === 'mssql'
                  ? 'Somee Live SQL Server'
                  : backend.mode === 'supabase'
                    ? 'Supabase Live Postgres'
                    : 'Live Local School DB'}
              </span>
            </span>
            <span className="font-mono text-[10.5px] text-slate-400">RA 10173 Scoped</span>
          </div>

          {/* Messages Scroll Area */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 flex flex-col gap-3.5 bg-[#F8FAFC]">
            {messages.length === 0 ? (
              <div className="flex flex-col gap-3.5">
                <div className="bg-white border border-slate-200 rounded-lg p-3.5 shadow-2xs flex flex-col gap-1.5">
                  <div className="flex items-center gap-1.5 text-[12px] font-bold text-[#0B2E21]">
                    <Sparkles className="w-3.5 h-3.5 text-[#9A6B06]" />
                    <span>
                      Hello{currentUser ? `, ${currentUser.fullName.split(' ')[0]}` : ''}! How can OSA Help Desk assist you?
                    </span>
                  </div>
                  <p className="text-[12.5px] text-slate-600 leading-relaxed">
                    I search your live school database in real time — ask me about enrollments, student records, scholarship statuses, reference numbers, downloadable files, dormitory slots, or OSA office procedures.
                  </p>
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400 px-0.5">
                    Quick Live Database Queries
                  </div>
                  <div className="flex flex-col gap-1.5">
                    {suggestedPrompts.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => void sendQuestion(prompt)}
                        className="w-full text-left px-3 py-2 rounded-md bg-white hover:bg-[#E8F2EC]/60 border border-slate-200 hover:border-[#0B2E21]/40 text-[12.5px] text-slate-700 hover:text-[#0B2E21] font-medium flex items-center justify-between gap-2 transition-colors cursor-pointer"
                      >
                        <span>{prompt}</span>
                        <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col gap-1.5 ${
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[90%] rounded-lg px-3.5 py-2.5 ${
                      msg.role === 'user'
                        ? 'bg-[#0B2E21] text-white text-[12.5px] leading-relaxed'
                        : 'bg-white border border-slate-200 shadow-2xs'
                    }`}
                  >
                    {msg.role === 'user' ? (
                      <span>{msg.content}</span>
                    ) : (
                      <FormattedMessage content={msg.content} />
                    )}
                  </div>

                  {/* Live DB Source Citations & Direct Action Links */}
                  {msg.role === 'assistant' && (
                    <div className="flex flex-col gap-1.5 max-w-[92%]">
                      {msg.sourcesQueried && msg.sourcesQueried.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1 px-0.5">
                          <span className="text-[10px] font-semibold uppercase text-slate-400">
                            Live DB:
                          </span>
                          {msg.sourcesQueried.map((src) => (
                            <span
                              key={src}
                              className="px-1.5 py-0.5 rounded bg-slate-200/70 text-slate-600 font-mono text-[10px]"
                            >
                              {src}
                            </span>
                          ))}
                        </div>
                      )}

                      {msg.actions && msg.actions.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {msg.actions.map((act) => (
                            <button
                              key={`${act.page}-${act.label}`}
                              type="button"
                              onClick={() => {
                                navigateTo(act.page, act.anchor);
                                onToggle(false);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#E8F2EC] hover:bg-[#DCECE2] text-[#0B2E21] text-[11.5px] font-semibold cursor-pointer"
                            >
                              <span>{act.label}</span>
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))
            )}

            {loading && (
              <div className="flex items-center gap-2 text-[12px] text-slate-500 bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 self-start">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0B2E21]" />
                <span>Searching live school database...</span>
              </div>
            )}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={handleSubmit}
            className="p-3 bg-white border-t border-slate-200 flex items-center gap-2 shrink-0"
          >
            <input
              id="osa-ai-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about students, refs, scholarships, forms..."
              disabled={loading}
              className="flex-1 rounded-md border border-slate-300 bg-white text-slate-900 text-[13px] px-3 py-2"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send message"
              className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-[#0B2E21] hover:bg-[#144432] disabled:opacity-50 text-white shrink-0 cursor-pointer"
            >
              <Send className="w-4 h-4 text-[#E8B93C]" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
