import React, { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import {
  Activity,
  ArrowUp,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  FileCheck2,
  History,
  Loader2,
  MessageSquare,
  Mic,
  MicOff,
  Paperclip,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import ContourHero from './ContourHero';
import AuraLogo from './AuraLogo';

const TONE_PILLS = [
  { id: 'tailored', label: 'Tailored' },
  { id: 'concise', label: 'Concise' },
  { id: 'detailed', label: 'Detailed' },
  { id: 'bullets', label: 'Bullets' },
  { id: 'technical', label: 'Technical' },
];

const STARTER_PROMPTS = [
  'Summarize my uploaded documents',
  'What are the key takeaways?',
  'Explain how RAG retrieves answers',
];

export default function ChatPanel({
  messages,
  isThinking,
  onSendMessage,
  onUploadFiles,
  isUploading,
  selectedModelInfo,
  selectedModel,
  hasApiKey,
  onOpenSettings,
  responseStyle = 'tailored',
  onChangeResponseStyle,
  developerMode = true,
  onToggleDeveloperMode,
  isInspectorOpen,
  onToggleInspector,
  onInspectMessage,
  chatSessions = [],
  activeSessionId,
  onNewChat,
  onSelectSession,
  onDeleteSession,
}) {
  const [input, setInput] = useState('');
  const [mobileSubTab, setMobileSubTab] = useState('chat'); // 'chat' | 'history'
  const [expandedSourcesMap, setExpandedSourcesMap] = useState({});
  const [copiedIndex, setCopiedIndex] = useState(null);
  const [isListening, setIsListening] = useState(false);
  const [speechError, setSpeechError] = useState('');
  const recognitionRef = useRef(null);
  const attachInputRef = useRef(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isThinking]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const handleCopyMessage = async (idx, content) => {
    if (!content) return;
    try {
      await navigator.clipboard.writeText(content);
      setCopiedIndex(idx);
      setTimeout(() => {
        setCopiedIndex((prev) => (prev === idx ? null : prev));
      }, 1800);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  };

  const toggleListening = () => {
    setSpeechError('');
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSpeechError('Voice input is not supported in this browser.');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = true;
    recognition.continuous = false;

    const baseText = input.trim();
    recognition.onstart = () => setIsListening(true);
    recognition.onresult = (event) => {
      let transcript = '';
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      setInput(baseText ? `${baseText} ${transcript}` : transcript);
    };
    recognition.onerror = (event) => {
      setSpeechError(
        event.error === 'not-allowed'
          ? 'Microphone permission denied.'
          : `Voice error: ${event.error}`
      );
      setIsListening(false);
    };
    recognition.onend = () => setIsListening(false);

    recognitionRef.current = recognition;
    recognition.start();
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isThinking) return;
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    }
    onSendMessage(trimmed);
    setInput('');
  };

  const handleAttachChange = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      onUploadFiles?.(files);
      e.target.value = '';
    }
  };

  return (
    <main className="relative flex-1 flex flex-col rounded-2xl bg-[#14141B]/90 backdrop-blur-xl border border-[#2B2B36] shadow-2xl h-full overflow-hidden">
      {/* Subtle watermark when messages exist */}
      {messages.length > 0 && mobileSubTab === 'chat' && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden">
          <ContourHero compact />
        </div>
      )}

      {/* Application Header */}
      <header className="relative z-10 flex items-center justify-between gap-2 px-3 sm:px-5 py-2.5 sm:py-3 border-b border-[#2B2B36]">
        <div className="flex items-center gap-2.5 min-w-0">
          <AuraLogo className="w-6 h-6 shrink-0" />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-xs sm:text-sm font-semibold tracking-wider text-[#F5F5F7] whitespace-nowrap">
                AURA RAG
              </span>
            </div>
            <p className="text-[9px] sm:text-[10px] tracking-[0.14em] text-[#92929F] whitespace-nowrap hidden sm:block">
              RAG &bull; Observe &bull; Understand
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
          {/* Active Model Pill */}
          <button
            type="button"
            onClick={onOpenSettings}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#1C1C25] hover:bg-[#1C1C25]/80 border border-[#2B2B36] hover:border-[#F5B82E]/50 text-xs transition-colors cursor-pointer min-w-0 max-w-[140px] sm:max-w-[200px]"
            title="Model & API Settings"
          >
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${hasApiKey ? 'bg-[#00D6A0]' : 'bg-[#F5B82E]'
                }`}
            />
            <span className="truncate text-[#F5F5F7] font-medium">
              {selectedModelInfo?.name || selectedModel}
            </span>
            {selectedModelInfo?.is_free && (
              <span className="hidden sm:inline-block px-1.5 py-0.5 rounded text-[9px] font-bold bg-[#00D6A0]/15 text-[#00D6A0] shrink-0">
                FREE
              </span>
            )}
            <SlidersHorizontal className="w-3 h-3 text-[#92929F] shrink-0" />
          </button>

          {/* Normal / Developer Mode Toggle */}
          <button
            type="button"
            onClick={onToggleDeveloperMode}
            className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-medium transition-colors cursor-pointer shrink-0 ${developerMode
              ? 'bg-[#00D6A0]/10 border-[#00D6A0]/40 text-[#00D6A0]'
              : 'bg-[#1C1C25] border-[#2B2B36] text-[#92929F] hover:text-[#F5F5F7]'
              }`}
            title="Switch between Normal Mode and Developer Mode"
          >
            <span>{developerMode ? 'Dev Mode' : 'Normal'}</span>
          </button>

          {/* Desktop X-Ray Panel Toggle */}
          {developerMode && (
            <button
              type="button"
              onClick={onToggleInspector}
              className={`hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer shrink-0 ${isInspectorOpen
                ? 'bg-[#F5B82E]/15 border-[#F5B82E] text-[#F5B82E]'
                : 'bg-[#1C1C25] hover:border-[#F5B82E]/40 border-[#2B2B36] text-[#92929F] hover:text-[#F5F5F7]'
                }`}
            >
              <Activity className="w-3.5 h-3.5 text-[#F5B82E]" />
              <span>X-Ray</span>
            </button>
          )}
        </div>
      </header>

      {/* Mobile Chat / History Switcher (matches Reference Image 1) */}
      <div className="md:hidden px-3 pt-2.5 pb-1 flex items-center gap-2">
        <div className="flex-1 flex items-center gap-1 p-1 rounded-xl bg-[#09090D] border border-[#2B2B36]">
          <button
            type="button"
            onClick={() => setMobileSubTab('chat')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${mobileSubTab === 'chat'
              ? 'bg-[#1C1C25] text-[#F5B82E] border border-[#F5B82E]/40'
              : 'text-[#92929F]'
              }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Chat</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileSubTab('history')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${mobileSubTab === 'history'
              ? 'bg-[#1C1C25] text-[#F5B82E] border border-[#F5B82E]/40'
              : 'text-[#92929F]'
              }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>History ({chatSessions.length})</span>
          </button>
        </div>
        <button
          type="button"
          onClick={() => {
            onNewChat?.();
            setMobileSubTab('chat');
          }}
          className="p-2 rounded-xl bg-[#F5B82E]/15 border border-[#F5B82E]/40 text-[#F5B82E] cursor-pointer"
          aria-label="New chat"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {/* Mobile Inline History View */}
      {mobileSubTab === 'history' ? (
        <div className="md:hidden flex-1 min-h-0 overflow-y-auto p-3 space-y-2">
          {chatSessions.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center text-[#92929F] py-12">
              <History className="w-6 h-6 mb-2 opacity-40" />
              <p className="text-xs font-medium text-[#F5F5F7]">No saved conversations</p>
              <p className="text-[11px] mt-1">Start a chat and it will appear here.</p>
            </div>
          ) : (
            chatSessions.map((session) => (
              <div
                key={session.id}
                onClick={() => {
                  onSelectSession?.(session.id);
                  setMobileSubTab('chat');
                }}
                className={`p-3 rounded-xl border flex items-center justify-between gap-2 cursor-pointer ${session.id === activeSessionId
                  ? 'bg-[#F5B82E]/12 border-[#F5B82E]/60'
                  : 'bg-[#1C1C25] border-[#2B2B36]'
                  }`}
              >
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#F5F5F7] truncate">
                    {session.title || 'New Conversation'}
                  </p>
                  <p className="text-[10px] text-[#92929F]">
                    {session.messages.length} messages
                  </p>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteSession?.(session.id);
                  }}
                  className="p-1.5 text-[#92929F] hover:text-rose-300 cursor-pointer"
                  aria-label="Delete conversation"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      ) : (
        <>
          {/* Message History */}
          <div className="relative z-10 flex-1 min-h-0 overflow-y-auto px-3 sm:px-6 py-4 space-y-5">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-6">
                <ContourHero />
                <h1 className="mt-4 text-sm md:text-base font-light tracking-[0.25em] uppercase text-[#F5F5F7]">
                  Multi-Format AI Knowledge Assistant
                </h1>
                <p className="mt-2 max-w-md text-xs md:text-sm text-[#92929F] leading-relaxed">
                  Upload PDFs, Word docs, spreadsheets, or URLs in Sources, then ask anything.
                </p>
                <div className="mt-5 flex flex-wrap items-center justify-center gap-2 max-w-lg px-2">
                  {STARTER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => onSendMessage(prompt)}
                      className="px-3 py-1.5 rounded-full text-xs bg-[#1C1C25] hover:bg-[#1C1C25]/80 border border-[#2B2B36] hover:border-[#F5B82E]/50 text-[#F5F5F7] transition-all cursor-pointer"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg, idx) => {
                const isUser = msg.role === 'user';
                const sources = msg.sources || [];
                const visibleSources = expandedSourcesMap[idx] ? sources : sources.slice(0, 2);
                const overflowCount = Math.max(0, sources.length - 2);
                const isGrounded = msg.telemetry?.answer_mode === 'RAG_GROUNDED' || sources.length > 0;
                const isLatestAssistant =
                  !isUser && idx === messages.length - 1;

                return (
                  <div
                    key={idx}
                    className={`flex gap-2.5 sm:gap-3.5 ${isUser ? 'justify-end' : 'justify-start'
                      }`}
                  >
                    {!isUser && (
                      <div className="w-8 h-8 rounded-xl bg-[#1C1C25] border border-[#F5B82E]/35 flex items-center justify-center shrink-0 mt-0.5">
                        <AuraLogo className="w-4 h-4" />
                      </div>
                    )}

                    <div
                      className={`max-w-[86%] sm:max-w-[80%] rounded-2xl px-3.5 sm:px-4 py-3 text-sm leading-relaxed ${isUser
                        ? 'bg-[#1C1C25] border border-[#F5B82E]/30 text-[#F5F5F7]'
                        : 'bg-[#1C1C25]/80 border border-[#2B2B36] text-[#F5F5F7]'
                        }`}
                    >
                      {isUser ? (
                        <p className="whitespace-pre-wrap">{msg.content}</p>
                      ) : (
                        <div className="space-y-2.5 text-sm text-[#F5F5F7] [&_p]:leading-relaxed [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_code]:bg-[#09090D] [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_code]:text-[#F5B82E] [&_pre]:bg-[#09090D] [&_pre]:p-3 [&_pre]:rounded-xl [&_pre]:overflow-x-auto [&_a]:text-[#F5B82E] [&_a]:underline">
                          <ReactMarkdown>{msg.content}</ReactMarkdown>
                        </div>
                      )}

                      {/* Grounded Indicator & Timestamp */}
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                        {!isUser && msg.telemetry && (
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${isGrounded
                              ? 'bg-[#00D6A0]/15 text-[#00D6A0] border border-[#00D6A0]/35'
                              : 'bg-[#F5B82E]/15 text-[#F5B82E] border border-[#F5B82E]/35'
                              }`}
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            {isGrounded
                              ? `Grounded in ${sources.length} source${sources.length === 1 ? '' : 's'}`
                              : 'Base LLM Knowledge'}
                          </span>
                        )}
                        <div className="flex items-center gap-2 ml-auto">
                          {!isUser && (
                            <button
                              type="button"
                              onClick={() => handleCopyMessage(idx, msg.content)}
                              title="Copy response"
                              aria-label="Copy response"
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] text-[#92929F] hover:text-[#F5B82E] hover:bg-[#14141B] transition-colors cursor-pointer"
                            >
                              {copiedIndex === idx ? (
                                <>
                                  <Check className="w-3 h-3 text-[#00D6A0]" />
                                  <span className="text-[#00D6A0]">Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>
                          )}
                          {msg.timestamp && (
                            <span className="text-[10px] text-[#92929F]">
                              {msg.timestamp}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Source Citation Pills */}
                      {!isUser && sources.length > 0 && (
                        <div className="mt-2 pt-2 border-t border-[#2B2B36] flex flex-wrap items-center gap-1.5">
                          {visibleSources.map((src, sIdx) => (
                            <span
                              key={sIdx}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] bg-[#14141B] border border-[#2B2B36] text-[#F5F5F7] max-w-[180px] truncate"
                              title={src}
                            >
                              <FileCheck2 className="w-3 h-3 text-[#00D6A0] shrink-0" />
                              <span className="truncate">{src}</span>
                            </span>
                          ))}
                          {overflowCount > 0 && (
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedSourcesMap((prev) => ({
                                  ...prev,
                                  [idx]: !prev[idx],
                                }))
                              }
                              className="px-2 py-0.5 rounded-full text-[10px] bg-[#14141B] border border-[#2B2B36] text-[#F5B82E] cursor-pointer inline-flex items-center gap-0.5"
                            >
                              {expandedSourcesMap[idx] ? (
                                <>
                                  Less <ChevronUp className="w-3 h-3" />
                                </>
                              ) : (
                                <>
                                  +{overflowCount} <ChevronDown className="w-3 h-3" />
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      )}

                      {/* Developer Mode Inline X-Ray Mini Pipeline + Inspect Button */}
                      {developerMode && !isUser && msg.telemetry && (
                        <div className="mt-2.5 pt-2.5 border-t border-[#2B2B36] space-y-2">
                          {isLatestAssistant && (
                            <div className="p-2 rounded-xl bg-[#09090D]/80 border border-[#2B2B36] flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
                              <div className="flex items-center gap-1.5 text-[10px] text-[#00D6A0] whitespace-nowrap">
                                <Sparkles className="w-3 h-3 text-[#F5B82E]" />
                                <span>Query</span>
                                <span className="text-[#92929F]">&rarr;</span>
                                <span>Embed</span>
                                <span className="text-[#92929F]">&rarr;</span>
                                <span>Retrieve ({msg.telemetry.retrieved_chunks?.length || 0})</span>
                                <span className="text-[#92929F]">&rarr;</span>
                                <span>Context</span>
                                <span className="text-[#92929F]">&rarr;</span>
                                <span>Generate ({msg.telemetry.llm_duration_ms}ms)</span>
                              </div>
                            </div>
                          )}

                          <button
                            type="button"
                            onClick={() => onInspectMessage?.(msg.telemetry)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-medium bg-[#14141B] hover:border-[#F5B82E]/50 border border-[#2B2B36] text-[#F5B82E] transition-colors cursor-pointer"
                          >
                            <Activity className="w-3 h-3" />
                            Inspect in X-Ray
                          </button>
                        </div>
                      )}
                    </div>

                    {isUser && (
                      <div className="w-8 h-8 rounded-xl bg-[#1C1C25] border border-[#2B2B36] text-[#F5F5F7] flex items-center justify-center shrink-0 mt-0.5">
                        <User className="w-4 h-4" />
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {/* Thinking State */}
            {isThinking && (
              <div className="flex gap-3 justify-start">
                <div className="w-8 h-8 rounded-xl bg-[#1C1C25] border border-[#F5B82E]/40 flex items-center justify-center shrink-0">
                  <Loader2 className="w-4 h-4 text-[#F5B82E] animate-spin" />
                </div>
                <div className="rounded-2xl px-4 py-3 bg-[#1C1C25] border border-[#2B2B36] space-y-1.5">
                  <div className="text-xs text-[#F5F5F7] font-medium flex items-center gap-2">
                    <span>Executing RAG pipeline...</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] text-[#92929F]">
                    <span className="text-[#00D6A0]">Question</span>
                    <span>&rarr;</span>
                    <span className="text-[#00D6A0]">Embed</span>
                    <span>&rarr;</span>
                    <span className="text-[#F5B82E] animate-pulse">Retrieve</span>
                    <span>&rarr;</span>
                    <span>Context</span>
                    <span>&rarr;</span>
                    <span>Generate</span>
                  </div>
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          {/* Composer */}
          <form
            onSubmit={handleSubmit}
            className="relative z-10 p-3 sm:p-4 border-t border-[#2B2B36] bg-[#09090D]/60"
          >
            {/* Horizontally Scrollable Tone Pills */}
            <div className="mb-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              <span className="text-[10px] uppercase tracking-wider text-[#92929F] mr-0.5 shrink-0">
                Tone:
              </span>
              {TONE_PILLS.map((style) => (
                <button
                  key={style.id}
                  type="button"
                  onClick={() => onChangeResponseStyle?.(style.id)}
                  className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors cursor-pointer ${responseStyle === style.id
                    ? 'bg-[#F5B82E]/15 border-[#F5B82E] text-[#F5B82E]'
                    : 'bg-[#1C1C25] border-[#2B2B36] text-[#92929F] hover:text-[#F5F5F7]'
                    }`}
                >
                  {style.label}
                </button>
              ))}
            </div>

            {speechError && (
              <p className="mb-2 text-[11px] text-rose-300 px-1">{speechError}</p>
            )}

            <div className="flex items-center gap-1.5 sm:gap-2 rounded-2xl bg-[#1C1C25] border border-[#2B2B36] px-2.5 sm:px-3.5 py-1.5 focus-within:border-[#F5B82E] transition-colors">
              {/* Attach File Button */}
              <label
                htmlFor="chat-attach-file"
                className={`p-2 rounded-xl text-[#92929F] hover:text-[#F5B82E] hover:bg-[#14141B] transition-colors cursor-pointer shrink-0 ${isUploading ? 'pointer-events-none opacity-40' : ''
                  }`}
                title="Attach document (PDF, DOCX, TXT, CSV, XLSX)"
              >
                <input
                  id="chat-attach-file"
                  ref={attachInputRef}
                  type="file"
                  multiple
                  disabled={isUploading}
                  accept=".pdf,application/pdf,.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document,.txt,text/plain,.csv,text/csv,.xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
                  onChange={handleAttachChange}
                  className="sr-only"
                />
                {isUploading ? (
                  <Loader2 className="w-4 h-4 animate-spin text-[#F5B82E]" />
                ) : (
                  <Paperclip className="w-4 h-4" />
                )}
              </label>

              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  isListening
                    ? 'Listening... speak your question'
                    : 'Ask anything about your documents...'
                }
                disabled={isThinking}
                className="flex-1 min-w-0 bg-transparent text-base sm:text-sm text-[#F5F5F7] placeholder:text-[#92929F]/70 focus:outline-none"
              />

              <button
                type="button"
                onClick={toggleListening}
                disabled={isThinking}
                className={`p-2 rounded-xl border transition-all cursor-pointer disabled:opacity-35 shrink-0 ${isListening
                  ? 'bg-rose-500/20 border-rose-500/50 text-rose-300 animate-pulse'
                  : 'bg-[#14141B] hover:border-[#F5B82E]/50 border-[#2B2B36] text-[#92929F] hover:text-[#F5B82E]'
                  }`}
                title={isListening ? 'Stop voice input' : 'Speak your question'}
                aria-label={isListening ? 'Stop voice input' : 'Start voice input'}
              >
                {isListening ? (
                  <MicOff className="w-4 h-4" />
                ) : (
                  <Mic className="w-4 h-4" />
                )}
              </button>

              <button
                type="submit"
                disabled={isThinking || !input.trim()}
                className="p-2 rounded-xl bg-[#F5B82E] hover:bg-[#FFD166] text-[#09090D] font-semibold transition-colors disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer shrink-0"
                title="Send message"
                aria-label="Send message"
              >
                {isThinking ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ArrowUp className="w-4 h-4" />
                )}
              </button>
            </div>
          </form>
        </>
      )}
    </main>
  );
}
