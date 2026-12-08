import React, { useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import {
  Activity,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Code2,
  Coins,
  Cpu,
  FileSearch,
  GitBranch,
  HelpCircle,
  Loader2,
  Play,
  Sparkles,
  X,
} from 'lucide-react';

function TooltipBadge({ text }) {
  return (
    <span className="group relative inline-flex items-center ml-1 cursor-help">
      <HelpCircle className="w-3 h-3 text-[#92929F] group-hover:text-[#F5B82E] transition-colors" />
      <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute left-1/2 -translate-x-1/2 bottom-full mb-1.5 w-56 p-2 rounded-xl bg-[#09090D] border border-[#F5B82E]/40 text-[10px] leading-relaxed text-[#F5F5F7] shadow-2xl z-50">
        {text}
      </span>
    </span>
  );
}

function estimateCost(tokens, modelInfo) {
  if (!tokens || !modelInfo || modelInfo.is_free) return 0;
  const pPrice = parseFloat(modelInfo.prompt_price || '0') || 0;
  const cPrice = parseFloat(modelInfo.completion_price || '0') || 0;
  return (tokens.input_tokens || 0) * pPrice + (tokens.output_tokens || 0) * cPrice;
}

export default function RagInspectorDrawer({
  isOpen = true,
  onClose,
  telemetry,
  sessionTotals,
  isThinking,
  pendingQuestion,
  selectedModel,
  selectedModelInfo,
  onHoverSource,
}) {
  const [activeTab, setActiveTab] = useState('flow'); // 'flow' | 'chunks' | 'tokens' | 'prompt'
  const [expandedChunks, setExpandedChunks] = useState({});
  const [expandedPrompts, setExpandedPrompts] = useState({
    system: true,
    context: true,
    user: true,
    final: false,
  });

  const latestCost = useMemo(
    () => estimateCost(telemetry?.tokens, selectedModelInfo),
    [telemetry, selectedModelInfo]
  );

  const sessionCost = useMemo(
    () => estimateCost(sessionTotals, selectedModelInfo),
    [sessionTotals, selectedModelInfo]
  );

  if (!isOpen) return null;

  const chunks = telemetry?.retrieved_chunks || [];
  const tokens = telemetry?.tokens;
  const breakdown = tokens?.breakdown || {};
  const anatomy = telemetry?.prompt_anatomy;
  const totalInputApprox =
    (breakdown.system_tokens || 0) +
    (breakdown.context_tokens || 0) +
    (breakdown.history_question_tokens || 0) || 1;

  const tokenChartData = [
    { name: 'System', value: breakdown.system_tokens || 0, color: '#38BDF8' },
    { name: 'Context', value: breakdown.context_tokens || 0, color: '#F5B82E' },
    { name: 'History+Q', value: breakdown.history_question_tokens || 0, color: '#FB7185' },
    { name: 'Output', value: tokens?.output_tokens || 0, color: '#00D6A0' },
  ];

  const pipelineSteps = [
    {
      step: 1,
      title: 'Question Received',
      status: 'done',
      detail: isThinking ? pendingQuestion : telemetry?.raw_query,
      tooltip: 'Raw user question captured before LangChain processing.',
    },
    {
      step: 2,
      title: 'Embedding Generated',
      status: isThinking ? 'active' : 'done',
      detail: isThinking
        ? 'Generating 384-dim vector via all-MiniLM-L6-v2...'
        : `${telemetry?.embedding_model || 'all-MiniLM-L6-v2'} • ${telemetry?.was_reformulated
          ? `Rewritten: "${telemetry?.reformulated_query}"`
          : 'Standalone query'
        }`,
      tooltip:
        'Converts the standalone query into a 384-dimensional vector using local ONNX all-MiniLM-L6-v2 embeddings.',
    },
    {
      step: 3,
      title: 'Relevant Chunks Retrieved',
      status: isThinking ? 'pending' : 'done',
      detail: isThinking
        ? 'Searching ChromaDB (k=4, threshold >= 35%)...'
        : `${chunks.length} chunk${chunks.length === 1 ? '' : 's'} passed 35% similarity threshold`,
      tooltip:
        'ChromaDB compares query and document vectors using cosine similarity and filters out matches below 0.35.',
    },
    {
      step: 4,
      title: 'Context Constructed',
      status: isThinking ? 'pending' : 'done',
      detail: isThinking
        ? 'Assembling system rules + context...'
        : telemetry?.answer_mode === 'RAG_GROUNDED'
          ? `Stuffed ${chunks.length} chunks (~${breakdown.context_tokens || 0} tokens) into prompt`
          : 'Skipped context injection — Base LLM Knowledge mode',
      tooltip:
        'Builds the final prompt by combining system instructions, retrieved chunks, and conversation history.',
    },
    {
      step: 5,
      title: 'LLM Response Generated',
      status: isThinking ? 'pending' : 'done',
      detail: isThinking
        ? `Generating via ${selectedModel}...`
        : `${telemetry?.llm_model} • ${telemetry?.llm_duration_ms} ms`,
      tooltip:
        'Sends the constructed prompt to OpenRouter and records real token usage and latency.',
    },
  ];

  return (
    <aside className="w-full h-full flex flex-col gap-3 p-4 rounded-2xl bg-[#14141B]/95 backdrop-blur-xl border border-[#2B2B36] shadow-2xl overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#2B2B36]">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-xl bg-[#F5B82E]/10 border border-[#F5B82E]/30 text-[#F5B82E]">
            <Activity className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-xs font-semibold tracking-wide text-[#F5F5F7]">
              X-Ray Inspector
            </h2>
            <p className="text-[10px] text-[#92929F]">
              Live RAG &amp; LangChain observability
            </p>
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#92929F] hover:text-[#F5F5F7] hover:bg-[#1C1C25] transition-colors cursor-pointer"
            aria-label="Close X-Ray Inspector"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Mode Status Pill */}
      {telemetry?.answer_mode && (
        <div
          className={`p-2.5 rounded-xl border text-[11px] leading-relaxed ${telemetry.answer_mode === 'RAG_GROUNDED'
              ? 'bg-[#00D6A0]/10 border-[#00D6A0]/35 text-[#F5F5F7]'
              : 'bg-[#F5B82E]/10 border-[#F5B82E]/35 text-[#F5F5F7]'
            }`}
        >
          <div className="flex items-center justify-between gap-2 mb-0.5">
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${telemetry.answer_mode === 'RAG_GROUNDED'
                  ? 'bg-[#00D6A0]/20 text-[#00D6A0] border border-[#00D6A0]/40'
                  : 'bg-[#F5B82E]/20 text-[#F5B82E] border border-[#F5B82E]/40'
                }`}
            >
              {telemetry.answer_mode === 'RAG_GROUNDED'
                ? 'RAG Grounded'
                : 'Base LLM Knowledge'}
            </span>
            <span className="text-[10px] text-[#92929F]">
              {telemetry.answer_mode === 'RAG_GROUNDED'
                ? `+${breakdown.context_tokens || 0} context tokens`
                : 'Minimal input tokens'}
            </span>
          </div>
          <p className="text-[10px] text-[#92929F]">{telemetry.mode_reason}</p>
        </div>
      )}

      {/* 4 Tabs */}
      <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#09090D]/80 border border-[#2B2B36]">
        {[
          { id: 'flow', label: 'Flow', icon: GitBranch },
          { id: 'chunks', label: 'Chunks', icon: FileSearch },
          { id: 'tokens', label: 'Tokens', icon: Coins },
          { id: 'prompt', label: 'Prompt', icon: Code2 },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center justify-center gap-1 py-1.5 px-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${active
                  ? 'bg-[#1C1C25] text-[#F5B82E] border border-[#F5B82E]/40'
                  : 'text-[#92929F] hover:text-[#F5F5F7]'
                }`}
            >
              <Icon className="w-3 h-3 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Body */}
      <div className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-3">
        {!telemetry && !isThinking ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-4 py-8 text-[#92929F]">
            <Sparkles className="w-6 h-6 text-[#F5B82E] mb-2" />
            <p className="text-xs font-medium text-[#F5F5F7]">
              Ready to observe
            </p>
            <p className="text-[11px] mt-1 leading-relaxed">
              Send a message or tap <span className="text-[#F5B82E]">Inspect</span> on any AI reply to trace the 5-step RAG pipeline.
            </p>
          </div>
        ) : activeTab === 'flow' ? (
          /* TAB 1: 5-Step Pipeline Flow Timeline */
          <div className="relative pl-4 space-y-2.5 before:content-[''] before:absolute before:left-[11px] before:top-3 before:bottom-3 before:w-[2px] before:bg-[#2B2B36]">
            {pipelineSteps.map((item) => (
              <div key={item.step} className="relative flex items-start gap-2.5">
                <div
                  className={`relative z-10 -ml-4 mt-2.5 w-6 h-6 rounded-full flex items-center justify-center border shrink-0 ${item.status === 'done'
                      ? 'bg-[#00D6A0]/15 border-[#00D6A0] text-[#00D6A0]'
                      : item.status === 'active'
                        ? 'bg-[#F5B82E]/20 border-[#F5B82E] text-[#F5B82E]'
                        : 'bg-[#14141B] border-[#2B2B36] text-[#92929F]'
                    }`}
                >
                  {item.status === 'done' ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : item.status === 'active' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Play className="w-2.5 h-2.5" />
                  )}
                </div>

                <div
                  className={`flex-1 p-3 rounded-xl border transition-all ${item.status === 'active'
                      ? 'bg-[#F5B82E]/10 border-[#F5B82E]/50'
                      : 'bg-[#1C1C25] border-[#2B2B36]'
                    }`}
                >
                  <div className="flex items-center gap-1 mb-0.5">
                    <span className="text-[11px] font-semibold text-[#F5F5F7]">
                      {item.step}. {item.title}
                    </span>
                    <TooltipBadge text={item.tooltip} />
                  </div>
                  <p className="text-[11px] text-[#92929F] leading-relaxed break-words">
                    {item.detail}
                  </p>
                </div>
              </div>
            ))}
          </div>
        ) : activeTab === 'chunks' ? (
          /* TAB 2: Retrieved Chunks */
          <div className="space-y-2.5">
            {chunks.length === 0 ? (
              <div className="p-6 rounded-xl bg-[#1C1C25] border border-[#2B2B36] text-center">
                <p className="text-xs text-[#92929F]">
                  No chunks matched above the 35% similarity threshold.
                </p>
              </div>
            ) : (
              chunks.map((chunk) => {
                const isExpanded = Boolean(expandedChunks[chunk.chunk_index]);
                return (
                  <div
                    key={`${chunk.chunk_index}-${chunk.source}`}
                    onMouseEnter={() => onHoverSource?.(chunk.source)}
                    onMouseLeave={() => onHoverSource?.(null)}
                    className="p-3 rounded-xl bg-[#1C1C25] border border-[#2B2B36] hover:border-[#F5B82E]/50 transition-all space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="text-[11px] font-medium text-[#F5B82E] truncate"
                        title={chunk.source}
                      >
                        Chunk #{chunk.chunk_index} &bull; {chunk.source}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#00D6A0]/15 border border-[#00D6A0]/40 text-[#00D6A0] shrink-0">
                        {chunk.similarity_score?.toFixed(2)} ({chunk.match_percent}%)
                      </span>
                    </div>

                    <div className="w-full h-1.5 rounded-full bg-[#09090D] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#F5B82E] to-[#00D6A0]"
                        style={{ width: `${Math.max(5, chunk.match_percent)}%` }}
                      />
                    </div>

                    {chunk.page_or_sheet && (
                      <span className="inline-block px-2 py-0.5 rounded-md bg-[#14141B] border border-[#2B2B36] text-[10px] text-[#92929F]">
                        {chunk.page_or_sheet}
                      </span>
                    )}

                    <p
                      className={`text-[11px] text-[#F5F5F7]/85 leading-relaxed whitespace-pre-wrap ${isExpanded ? '' : 'line-clamp-3'
                        }`}
                    >
                      {chunk.content}
                    </p>

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedChunks((prev) => ({
                          ...prev,
                          [chunk.chunk_index]: !prev[chunk.chunk_index],
                        }))
                      }
                      className="text-[10px] text-[#F5B82E] hover:text-[#FFD166] font-medium cursor-pointer"
                    >
                      {isExpanded ? 'Collapse text' : 'Expand full chunk'}
                    </button>
                  </div>
                );
              })
            )}
          </div>
        ) : activeTab === 'tokens' ? (
          /* TAB 3: Token & Cost Ledger with Recharts */
          <div className="space-y-3">
            <div className="p-3 rounded-xl bg-[#1C1C25] border border-[#2B2B36] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#F5F5F7]">
                  Latest Query Tokens
                </span>
                {selectedModelInfo?.is_free || latestCost === 0 ? (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#00D6A0]/15 border border-[#00D6A0]/40 text-[#00D6A0]">
                    $0.00 FREE
                  </span>
                ) : (
                  <span className="text-xs font-semibold text-[#F5B82E]">
                    ${latestCost.toFixed(6)}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2 rounded-lg bg-[#14141B] border border-[#2B2B36]">
                  <p className="text-[10px] text-[#92929F]">Input</p>
                  <p className="text-xs font-semibold text-[#F5B82E]">
                    {tokens?.input_tokens ?? 0}
                  </p>
                </div>
                <div className="p-2 rounded-lg bg-[#14141B] border border-[#2B2B36]">
                  <p className="text-[10px] text-[#92929F]">Output</p>
                  <p className="text-xs font-semibold text-[#00D6A0]">
                    {tokens?.output_tokens ?? 0}
                  </p>
                </div>
                <div className="p-2 rounded-lg bg-[#14141B] border border-[#2B2B36]">
                  <p className="text-[10px] text-[#92929F]">Total</p>
                  <p className="text-xs font-semibold text-[#F5F5F7]">
                    {tokens?.total_tokens ?? 0}
                  </p>
                </div>
              </div>

              {/* Recharts Token Breakdown Chart */}
              <div className="h-32 w-full pt-1">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={tokenChartData}>
                    <XAxis
                      dataKey="name"
                      stroke="#92929F"
                      fontSize={10}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      stroke="#92929F"
                      fontSize={10}
                      tickLine={false}
                      axisLine={false}
                      width={28}
                    />
                    <RechartsTooltip
                      contentStyle={{
                        backgroundColor: '#14141B',
                        borderColor: '#2B2B36',
                        borderRadius: '10px',
                        fontSize: '11px',
                        color: '#F5F5F7',
                      }}
                    />
                    <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                      {tokenChartData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Stacked Progress Bar */}
              <div className="w-full h-2 rounded-full overflow-hidden flex bg-[#09090D]">
                <div
                  className="bg-sky-400"
                  style={{
                    width: `${((breakdown.system_tokens || 0) / totalInputApprox) * 100}%`,
                  }}
                />
                <div
                  className="bg-[#F5B82E]"
                  style={{
                    width: `${((breakdown.context_tokens || 0) / totalInputApprox) * 100}%`,
                  }}
                />
                <div
                  className="bg-rose-400"
                  style={{
                    width: `${((breakdown.history_question_tokens || 0) / totalInputApprox) * 100
                      }%`,
                  }}
                />
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[#1C1C25] border border-[#2B2B36] space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#F5F5F7] flex items-center gap-1.5">
                  <Cpu className="w-3.5 h-3.5 text-[#F5B82E]" />
                  Session Total
                </span>
                <span className="text-xs font-semibold text-[#00D6A0]">
                  {selectedModelInfo?.is_free || sessionCost === 0
                    ? '$0.00'
                    : `$${sessionCost.toFixed(6)}`}
                </span>
              </div>
              <div className="flex justify-between text-[11px] text-[#92929F]">
                <span>In: {sessionTotals.input_tokens}</span>
                <span>Out: {sessionTotals.output_tokens}</span>
                <span>Total: {sessionTotals.total_tokens}</span>
              </div>
            </div>
          </div>
        ) : (
          /* TAB 4: Prompt Anatomy (Collapsible Monospace Sections) */
          <div className="space-y-2">
            {[
              {
                key: 'system',
                label: 'System Prompt',
                color: 'text-sky-300',
                content: anatomy?.system_prompt,
              },
              {
                key: 'context',
                label: `Retrieved Context (${chunks.length} chunks)`,
                color: 'text-[#F5B82E]',
                content: anatomy?.context_block,
              },
              {
                key: 'user',
                label: 'User Query',
                color: 'text-[#00D6A0]',
                content: anatomy?.user_question,
              },
              {
                key: 'final',
                label: 'Final Constructed Prompt',
                color: 'text-[#F5F5F7]',
                content: `${anatomy?.system_prompt || ''}\n\n${anatomy?.context_block || ''
                  }\n\nHuman: ${anatomy?.user_question || ''}`,
              },
            ].map((sec) => {
              const open = Boolean(expandedPrompts[sec.key]);
              return (
                <div
                  key={sec.key}
                  className="rounded-xl bg-[#1C1C25] border border-[#2B2B36] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedPrompts((prev) => ({
                        ...prev,
                        [sec.key]: !prev[sec.key],
                      }))
                    }
                    className="w-full px-3 py-2 flex items-center justify-between text-left cursor-pointer hover:bg-[#14141B]/60"
                  >
                    <span className={`text-[10px] uppercase tracking-wider font-semibold ${sec.color}`}>
                      {sec.label}
                    </span>
                    {open ? (
                      <ChevronDown className="w-3.5 h-3.5 text-[#92929F]" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 text-[#92929F]" />
                    )}
                  </button>
                  {open && (
                    <pre className="px-3 pb-3 max-h-44 overflow-y-auto text-[11px] text-[#F5F5F7]/85 whitespace-pre-wrap font-mono leading-relaxed">
                      {sec.content}
                    </pre>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
}
