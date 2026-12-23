import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Bot,
  CheckCircle2,
  Database,
  Download,
  Edit3,
  Loader2,
  Mail,
  MessageSquareText,
  Plus,
  RotateCcw,
  Search,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useOsa } from '../context/OsaContext';
import { triggerTextDownload } from '../data/initialData';
import { apiRequest } from '../lib/api';
import type { KnowledgeCategory, KnowledgeEntry, PageId } from '../types/osa';

type ChatbotTab = 'chat' | 'knowledge';

interface AssistantAction {
  label: string;
  page: PageId;
  anchor?: string;
}

interface ChatMessageItem {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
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

const KB_CATEGORIES: KnowledgeCategory[] = [
  'Admissions & Enrollment',
  'Academic Programs',
  'Campus Policies',
  'Student Services',
  'Scholarships & Aid',
  'Campus Life & Directions',
];

function renderInlineTokens(line: string): React.ReactNode {
  const tokens = line.split(/(\*\*`[^`]+`\*\*|\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
  return tokens.map((tok, i) => {
    if (tok.startsWith('**`') && tok.endsWith('`**')) {
      return (
        <code
          key={i}
          className="px-1.5 py-0.5 rounded bg-[#E8F2EC] text-[#0B2E21] font-mono font-semibold text-[12px]"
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
          className="px-1.5 py-0.5 rounded bg-slate-200/75 text-[#0B2E21] font-mono text-[12px]"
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

function RichReply({ content }: { content: string }) {
  const lines = content.split('\n');
  return (
    <div className="flex flex-col gap-1.5 text-[13.5px] leading-relaxed text-slate-700">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={idx} className="h-1" />;
        if (trimmed.startsWith('- ') || trimmed.startsWith('• ')) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="text-[#0B2E21] font-bold mt-0.5">•</span>
              <span className="flex-1">{renderInlineTokens(trimmed.slice(2))}</span>
            </div>
          );
        }
        return <p key={idx}>{renderInlineTokens(trimmed)}</p>;
      })}
    </div>
  );
}

export function SchoolChatbotPage() {
  const {
    currentUser,
    backend,
    settings,
    enrollments,
    resources,
    scholarshipPrograms,
    knowledgeBase,
    navigateTo,
    createKnowledgeEntry,
    updateKnowledgeEntry,
    deleteKnowledgeEntry,
  } = useOsa();

  const canManageKb = Boolean(
    currentUser &&
      currentUser.status === 'active' &&
      (currentUser.role === 'admin' || currentUser.role === 'faculty'),
  );

  const [activeTab, setActiveTab] = useState<ChatbotTab>('chat');

  // Chat state
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [activeEngine, setActiveEngine] = useState<'gemini' | 'live-db'>('live-db');
  const chatScrollRef = useRef<HTMLDivElement | null>(null);

  // Knowledge Base Manager state
  const [kbSearch, setKbSearch] = useState('');
  const [kbCategoryFilter, setKbCategoryFilter] = useState<'All' | KnowledgeCategory>('All');
  const [kbTitle, setKbTitle] = useState('');
  const [kbCategory, setKbCategory] = useState<KnowledgeCategory>('Admissions & Enrollment');
  const [kbKeywords, setKbKeywords] = useState('');
  const [kbAnswer, setKbAnswer] = useState('');
  const [editingKb, setEditingKb] = useState<KnowledgeEntry | null>(null);
  const [kbSaving, setKbSaving] = useState(false);
  const [kbNotice, setKbNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Privacy safeguard: clear chat whenever signed-in account changes
  useEffect(() => {
    setMessages([]);
    setInput('');
  }, [currentUser?.id]);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [messages, sending]);

  const scopeBadge = useMemo(() => {
    if (!currentUser) return 'Public Campus Scope';
    if (currentUser.role === 'admin') return 'Full Admin Database Scope';
    if (currentUser.role === 'faculty') return 'Faculty & Adviser Scope';
    return 'Personal Student Scope';
  }, [currentUser]);

  const starterCards = useMemo(() => {
    const base = [
      {
        category: 'Academic Programs',
        prompt: 'What undergraduate degree programs does WVSU-CAF offer?',
      },
      {
        category: 'Admissions & Enrollment',
        prompt: 'What are the freshman admission and enrollment requirements?',
      },
      {
        category: 'Campus Policies',
        prompt: 'What is the prescribed campus uniform and Student ID policy?',
      },
      {
        category: 'Campus Info',
        prompt: 'Where is WVSU-CAF located and what are the OSA office hours?',
      },
    ];
    if (currentUser?.role === 'admin') {
      return [
        { category: 'Live Enrollment DB', prompt: 'How many students are enrolled right now?' },
        { category: 'Live Resources DB', prompt: 'What is the most downloaded resource?' },
        ...base.slice(0, 2),
      ];
    }
    if (currentUser?.role === 'student') {
      return [
        { category: 'My Enrollment', prompt: 'Show my enrollment record' },
        { category: 'My Scholarship', prompt: 'What is my scholarship status?' },
        ...base.slice(0, 2),
      ];
    }
    if (currentUser?.role === 'faculty') {
      return [
        { category: 'Adviser Queue', prompt: 'Which activity proposals need endorsement?' },
        { category: 'Live Resources DB', prompt: 'Show top downloaded campus resources' },
        ...base.slice(0, 2),
      ];
    }
    return base;
  }, [currentUser]);

  const filteredKb = useMemo(() => {
    const q = kbSearch.trim().toLowerCase();
    return knowledgeBase.filter((item) => {
      if (kbCategoryFilter !== 'All' && item.category !== kbCategoryFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.keywords.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [knowledgeBase, kbSearch, kbCategoryFilter]);

  const formatTime = () =>
    new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

  const sendPrompt = async (questionText: string) => {
    const clean = questionText.trim();
    if (!clean || sending) return;

    const userMsg: ChatMessageItem = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: clean,
      timestamp: formatTime(),
    };
    const nextList = [...messages, userMsg];
    setMessages(nextList);
    setInput('');
    setSending(true);
    setActiveTab('chat');

    try {
      const res = await apiRequest<AssistantApiResponse>('/api/assistant/chat', {
        method: 'POST',
        body: {
          message: clean,
          history: nextList.slice(-8).map((m) => ({ role: m.role, content: m.content })),
        },
      });
      setActiveEngine(res.engine);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: res.reply,
          timestamp: formatTime(),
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
          content: err?.message || 'Unable to process your question right now.',
          timestamp: formatTime(),
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleExportTranscript = () => {
    if (messages.length === 0) return;
    const lines = [
      'WVSU-CAF SCHOOL AI CHATBOT — CONVERSATION TRANSCRIPT',
      `User: ${currentUser ? `${currentUser.fullName} (${currentUser.role})` : 'Campus Visitor'}`,
      `Date: ${new Date().toLocaleString()}`,
      '====================================================================',
      '',
      ...messages.map(
        (m) => `[${m.timestamp}] ${m.role === 'user' ? 'YOU' : 'WVSU-CAF AI'}:\n${m.content}\n`,
      ),
    ].join('\n');
    triggerTextDownload('WVSU_CAF_AI_Chatbot_Transcript.txt', lines);
  };

  const handleSaveKbArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    setKbSaving(true);
    setKbNotice(null);
    try {
      if (editingKb) {
        await updateKnowledgeEntry(editingKb.id, {
          title: kbTitle,
          category: kbCategory,
          keywords: kbKeywords,
          answer: kbAnswer,
        });
        setKbNotice({
          type: 'success',
          text: `Updated Knowledge Base article "${kbTitle.trim()}". The School AI Chatbot now uses this answer immediately.`,
        });
        setEditingKb(null);
      } else {
        await createKnowledgeEntry({
          title: kbTitle,
          category: kbCategory,
          keywords: kbKeywords,
          answer: kbAnswer,
        });
        setKbNotice({
          type: 'success',
          text: `Added "${kbTitle.trim()}" to the School Knowledge Base. Students & visitors can ask the AI Chatbot about it right away.`,
        });
      }
      setKbTitle('');
      setKbKeywords('');
      setKbAnswer('');
    } catch (err: any) {
      setKbNotice({ type: 'error', text: err?.message || 'Unable to save Knowledge Base article.' });
    } finally {
      setKbSaving(false);
    }
  };

  const handleStartEditKb = (entry: KnowledgeEntry) => {
    setEditingKb(entry);
    setKbTitle(entry.title);
    setKbCategory(entry.category);
    setKbKeywords(entry.keywords);
    setKbAnswer(entry.answer);
    setKbNotice(null);
  };

  const handleDeleteKb = async (entry: KnowledgeEntry) => {
    const ok = window.confirm(`Remove "${entry.title}" from the School AI Knowledge Base?`);
    if (!ok) return;
    setKbNotice(null);
    try {
      await deleteKnowledgeEntry(entry.id);
      setKbNotice({ type: 'success', text: `Deleted "${entry.title}".` });
    } catch (err: any) {
      setKbNotice({ type: 'error', text: err?.message || 'Unable to delete entry.' });
    }
  };

  return (
    <div className="flex flex-col">
      {/* Enterprise Header Bar */}
      <div className="bg-white border-b border-slate-200 px-4 lg:px-6 pt-5">
        <div className="max-w-7xl mx-auto flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-[22px] font-bold text-slate-900 tracking-tight">
                  WVSU-CAF School AI Chatbot
                </h1>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#E8F2EC] text-[#0B2E21] text-[11px] font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  {activeEngine === 'gemini' ? 'Gemini AI + Live DB' : 'Live DB + Knowledge Base'}
                </span>
                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[11px] font-semibold">
                  English • {scopeBadge}
                </span>
              </div>
              <p className="text-[13px] text-slate-500 mt-0.5">
                Instant 24/7 campus support for admissions, degree programs, policies, scholarships, enrollments, and downloadable resources.
              </p>
            </div>

            {activeTab === 'chat' && messages.length > 0 && (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleExportTranscript}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[12px] font-semibold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-[#0B2E21]" />
                  <span>Export Chat</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMessages([])}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[12px] font-semibold cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>New Chat</span>
                </button>
              </div>
            )}
          </div>

          {/* Crisp Tabs */}
          <div className="flex items-center gap-1 -mb-px" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'chat'}
              onClick={() => setActiveTab('chat')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-[13px] font-semibold border-b-2 transition-colors cursor-pointer ${
                activeTab === 'chat'
                  ? 'border-[#0B2E21] text-[#0B2E21]'
                  : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
              }`}
            >
              <MessageSquareText className="w-4 h-4" />
              <span>School AI Chat</span>
            </button>

            {canManageKb && (
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'knowledge'}
                onClick={() => setActiveTab('knowledge')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-[13px] font-semibold border-b-2 transition-colors cursor-pointer ${
                  activeTab === 'knowledge'
                    ? 'border-[#0B2E21] text-[#0B2E21]'
                    : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
                }`}
              >
                <BookOpen className="w-4 h-4" />
                <span>Teach AI — Knowledge Base ({knowledgeBase.length})</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* TAB 1: FULL-PAGE SCHOOL AI CHATBOT */}
      {activeTab === 'chat' && (
        <div className="max-w-7xl w-full mx-auto px-4 lg:px-6 py-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left 8 Cols: Full Conversational Workspace */}
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-lg shadow-xs flex flex-col h-[640px] max-h-[75vh] overflow-hidden">
            {/* Messages Feed */}
            <div ref={chatScrollRef} className="flex-1 overflow-y-auto p-5 flex flex-col gap-4 bg-[#F8FAFC]">
              {messages.length === 0 ? (
                <div className="my-auto max-w-2xl mx-auto flex flex-col items-center text-center gap-5 py-4">
                  <div className="w-12 h-12 rounded-xl bg-[#0B2E21] text-[#E8B93C] flex items-center justify-center shadow-xs">
                    <Bot className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-[18px] font-bold text-slate-900">
                      Ask Anything About WVSU-CAF
                    </h2>
                    <p className="text-[13px] text-slate-500 mt-1 max-w-lg">
                      Powered by your live school database and {knowledgeBase.length} verified institutional Knowledge Base articles. Ask about degree programs, admissions, policies, scholarships, or live records.
                    </p>
                  </div>

                  <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left">
                    {starterCards.map((card) => (
                      <button
                        key={card.prompt}
                        type="button"
                        onClick={() => void sendPrompt(card.prompt)}
                        className="group bg-white hover:bg-[#E8F2EC]/50 border border-slate-200 hover:border-[#0B2E21]/40 rounded-lg p-3.5 flex flex-col gap-1 transition-colors cursor-pointer"
                      >
                        <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#9A6B06]">
                          {card.category}
                        </span>
                        <span className="text-[13px] font-semibold text-slate-800 group-hover:text-[#0B2E21] flex items-center justify-between gap-2">
                          <span>{card.prompt}</span>
                          <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        </span>
                      </button>
                    ))}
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
                    <div className="flex items-center gap-1.5 px-1 text-[11px] text-slate-400">
                      <span className="font-semibold text-slate-600">
                        {msg.role === 'user' ? currentUser?.fullName || 'You' : 'WVSU-CAF School AI'}
                      </span>
                      <span>•</span>
                      <span className="font-mono">{msg.timestamp}</span>
                    </div>

                    <div
                      className={`max-w-[88%] rounded-lg px-4 py-3 ${
                        msg.role === 'user'
                          ? 'bg-[#0B2E21] text-white text-[13.5px] leading-relaxed'
                          : 'bg-white border border-slate-200 shadow-2xs'
                      }`}
                    >
                      {msg.role === 'user' ? (
                        <span>{msg.content}</span>
                      ) : (
                        <RichReply content={msg.content} />
                      )}
                    </div>

                    {msg.role === 'assistant' && (
                      <div className="flex flex-col gap-1.5 max-w-[88%]">
                        {msg.sourcesQueried && msg.sourcesQueried.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1 px-0.5">
                            <span className="text-[10px] font-semibold uppercase text-slate-400">
                              Sources:
                            </span>
                            {msg.sourcesQueried.map((s) => (
                              <span
                                key={s}
                                className="px-1.5 py-0.5 rounded bg-slate-200/80 text-slate-600 font-mono text-[10.5px]"
                              >
                                {s}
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
                                onClick={() => navigateTo(act.page, act.anchor)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#E8F2EC] hover:bg-[#DCECE2] text-[#0B2E21] text-[12px] font-semibold cursor-pointer"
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

              {sending && (
                <div className="self-start inline-flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-4 py-2.5 text-[12.5px] text-slate-500">
                  <Loader2 className="w-4 h-4 animate-spin text-[#0B2E21]" />
                  <span>Searching live school database &amp; knowledge base...</span>
                </div>
              )}
            </div>

            {/* Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendPrompt(input);
              }}
              className="p-3.5 bg-white border-t border-slate-200 flex items-center gap-2.5"
            >
              <input
                id="school-chatbot-input"
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={sending}
                placeholder="Ask about degree programs, admissions, campus rules, scholarships, student records..."
                className="flex-1 rounded-md border border-slate-300 bg-white text-slate-900 text-[13.5px] px-3.5 py-2.5"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-md bg-[#0B2E21] hover:bg-[#144432] disabled:opacity-50 text-white text-[13px] font-semibold cursor-pointer shrink-0"
              >
                <Send className="w-4 h-4 text-[#E8B93C]" />
                <span>Send</span>
              </button>
            </form>
          </div>

          {/* Right 4 Cols: Live Knowledge Context Sidebar */}
          <div className="lg:col-span-4 flex flex-col gap-4">
            {/* Live Sync Status Card */}
            <div className="bg-white border border-slate-200 rounded-lg shadow-xs p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <h2 className="text-[13.5px] font-bold text-slate-900 flex items-center gap-1.5">
                  <Database className="w-4 h-4 text-[#0B2E21]" />
                  <span>Connected Live Data</span>
                </h2>
                <span className="font-mono text-[10.5px] px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 font-semibold">
                  {backend.mode === 'mssql'
                    ? 'Somee SQL'
                    : backend.mode === 'supabase'
                      ? 'Supabase'
                      : 'Local DB'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2.5 text-[12px]">
                <div className="rounded-md bg-slate-50 border border-slate-200 p-2.5">
                  <div className="text-slate-500">KB Articles</div>
                  <div className="font-mono text-[16px] font-bold text-slate-900">{knowledgeBase.length}</div>
                </div>
                <div className="rounded-md bg-slate-50 border border-slate-200 p-2.5">
                  <div className="text-slate-500">Resources</div>
                  <div className="font-mono text-[16px] font-bold text-slate-900">{resources.length}</div>
                </div>
                <div className="rounded-md bg-slate-50 border border-slate-200 p-2.5">
                  <div className="text-slate-500">Scholarships</div>
                  <div className="font-mono text-[16px] font-bold text-slate-900">{scholarshipPrograms.length}</div>
                </div>
                <div className="rounded-md bg-slate-50 border border-slate-200 p-2.5">
                  <div className="text-slate-500">Enrollments</div>
                  <div className="font-mono text-[16px] font-bold text-slate-900">
                    {currentUser ? enrollments.length : 'Sign in'}
                  </div>
                </div>
              </div>
              <div className="text-[11.5px] text-slate-500">
                Active Term: <strong className="text-slate-700">{settings.currentAcademicYear}</strong> ({settings.currentSemester})
              </div>
            </div>

            {/* Clickable School FAQ Topics */}
            <div className="bg-white border border-slate-200 rounded-lg shadow-xs overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
                <h2 className="text-[13.5px] font-bold text-slate-900 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#9A6B06]" />
                  <span>School FAQ Topics</span>
                </h2>
                {canManageKb && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('knowledge')}
                    className="text-[11.5px] font-semibold text-[#0B2E21] hover:underline cursor-pointer"
                  >
                    + Teach AI
                  </button>
                )}
              </div>
              <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                {knowledgeBase.map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => void sendPrompt(entry.title)}
                    className="w-full text-left px-4 py-2.5 hover:bg-slate-50 flex items-center justify-between gap-2 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-[12.5px] font-semibold text-slate-800 truncate">{entry.title}</div>
                      <div className="text-[11px] text-slate-400">{entry.category}</div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  </button>
                ))}
              </div>
            </div>

            {/* Human Escalation Card */}
            <div className="bg-white border border-slate-200 rounded-lg shadow-xs p-4 flex flex-col gap-2">
              <div className="text-[13px] font-bold text-slate-900 flex items-center gap-1.5">
                <Mail className="w-4 h-4 text-[#0B2E21]" />
                <span>Need Human OSA Support?</span>
              </div>
              <p className="text-[12px] text-slate-500">
                Visit OSA Window 1 (Mon–Fri, 8:00 AM – 5:00 PM) at WVSU-CAF Lambunao or send an official inquiry.
              </p>
              <button
                type="button"
                onClick={() => navigateTo('contact')}
                className="self-start text-[12px] font-semibold text-[#0B2E21] hover:underline cursor-pointer"
              >
                Contact OSA Office →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: TEACH AI — ADMIN & FACULTY KNOWLEDGE BASE MANAGER */}
      {activeTab === 'knowledge' && canManageKb && (
        <div className="max-w-7xl w-full mx-auto px-4 lg:px-6 py-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left 5 Cols: Add / Edit Knowledge Entry Form */}
          <form
            onSubmit={handleSaveKbArticle}
            className="lg:col-span-5 bg-white border border-slate-200 rounded-lg shadow-xs p-5 flex flex-col gap-4"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-[15px] font-bold text-slate-900">
                  {editingKb ? 'Edit School FAQ Article' : 'Teach the AI Chatbot New Info'}
                </h2>
                <p className="text-[12px] text-slate-500">
                  Saved entries immediately update both the School AI Chatbot and floating Help Desk AI.
                </p>
              </div>
              {editingKb && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingKb(null);
                    setKbTitle('');
                    setKbKeywords('');
                    setKbAnswer('');
                  }}
                  className="p-1 rounded hover:bg-slate-100 text-slate-500 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {kbNotice && (
              <div
                className={`rounded-md px-3.5 py-2.5 border text-[12.5px] flex items-start gap-2 ${
                  kbNotice.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-rose-50 border-rose-200 text-rose-900'
                }`}
              >
                {kbNotice.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                )}
                <span>{kbNotice.text}</span>
              </div>
            )}

            <div className="flex flex-col gap-1">
              <label htmlFor="kb-title" className="text-[12px] font-semibold text-slate-700">
                Topic / Question Title *
              </label>
              <input
                id="kb-title"
                type="text"
                required
                value={kbTitle}
                onChange={(e) => setKbTitle(e.target.value)}
                placeholder="e.g., Library Borrowing Hours & Wi-Fi Access"
                className="rounded-md border border-slate-300 bg-white text-[13px] px-3 py-2"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="kb-cat" className="text-[12px] font-semibold text-slate-700">
                Category
              </label>
              <select
                id="kb-cat"
                value={kbCategory}
                onChange={(e) => setKbCategory(e.target.value as KnowledgeCategory)}
                className="rounded-md border border-slate-300 bg-white text-[13px] px-3 py-2"
              >
                {KB_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="kb-keywords" className="text-[12px] font-semibold text-slate-700">
                Trigger Keywords (comma-separated)
              </label>
              <input
                id="kb-keywords"
                type="text"
                value={kbKeywords}
                onChange={(e) => setKbKeywords(e.target.value)}
                placeholder="e.g., library, wifi, internet, borrow books, hours"
                className="rounded-md border border-slate-300 bg-white text-[13px] px-3 py-2"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label htmlFor="kb-answer" className="text-[12px] font-semibold text-slate-700">
                Official School Answer *
              </label>
              <textarea
                id="kb-answer"
                rows={5}
                required
                value={kbAnswer}
                onChange={(e) => setKbAnswer(e.target.value)}
                placeholder="Write the verified institutional answer the AI should give students and visitors..."
                className="rounded-md border border-slate-300 bg-white text-[13px] px-3 py-2"
              />
            </div>

            <button
              type="submit"
              disabled={kbSaving}
              className="inline-flex items-center justify-center gap-1.5 bg-[#0B2E21] hover:bg-[#144432] disabled:opacity-60 text-white text-[13px] font-semibold py-2.5 px-4 rounded-md cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#E8B93C]" />
              <span>{kbSaving ? 'Saving...' : editingKb ? 'Save Changes' : 'Add to AI Knowledge Base'}</span>
            </button>
          </form>

          {/* Right 7 Cols: Managed Knowledge Base Directory */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            <div className="bg-white border border-slate-200 rounded-lg p-3.5 flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1 flex items-center">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
                <input
                  type="search"
                  value={kbSearch}
                  onChange={(e) => setKbSearch(e.target.value)}
                  placeholder="Search knowledge articles or keywords..."
                  className="w-full rounded-md border border-slate-300 bg-white text-[13px] pl-9 pr-3 py-1.5"
                />
              </div>
              <select
                aria-label="Filter Knowledge Base category"
                value={kbCategoryFilter}
                onChange={(e) => setKbCategoryFilter(e.target.value as 'All' | KnowledgeCategory)}
                className="rounded-md border border-slate-300 bg-white text-[13px] px-3 py-1.5"
              >
                <option value="All">All Categories</option>
                {KB_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-3">
              {filteredKb.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-lg p-8 text-center text-[13px] text-slate-500">
                  No Knowledge Base articles matched your filter.
                </div>
              ) : (
                filteredKb.map((entry) => (
                  <article
                    key={entry.id}
                    className="bg-white border border-slate-200 rounded-lg shadow-xs p-4 flex flex-col gap-2"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="inline-block px-2 py-0.5 rounded bg-[#E8F2EC] text-[#0B2E21] text-[10.5px] font-semibold">
                          {entry.category}
                        </span>
                        <h3 className="text-[14.5px] font-bold text-slate-900 mt-1">{entry.title}</h3>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleStartEditKb(entry)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 hover:border-[#0B2E21] text-slate-700 hover:text-[#0B2E21] text-[11.5px] font-semibold cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteKb(entry)}
                          aria-label={`Delete ${entry.title}`}
                          className="p-1.5 rounded border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <p className="text-[12.5px] text-slate-600 whitespace-pre-line leading-relaxed">
                      {entry.answer}
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px] text-slate-400">
                      <span>Keywords: {entry.keywords || '—'}</span>
                      <span>Updated by {entry.updatedBy}</span>
                    </div>
                  </article>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
