import React, { useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import {
  Activity,
  Clock,
  Coins,
  Database,
  Layers,
  MessageSquare,
  Sparkles,
} from 'lucide-react';

export default function AnalyticsScreen({ chatSessions = [], sourcesList = [] }) {
  const stats = useMemo(() => {
    const assistantMsgs = [];
    const userQueries = [];

    for (const session of chatSessions) {
      for (const msg of session.messages || []) {
        if (msg.role === 'user') {
          userQueries.push({
            question: msg.content,
            timestamp: msg.timestamp,
          });
        } else if (msg.role === 'assistant' && msg.telemetry) {
          assistantMsgs.push(msg);
        }
      }
    }

    const totalQueries = assistantMsgs.length;
    let totalTokens = 0;
    let totalInputTokens = 0;
    let totalOutputTokens = 0;
    let totalDuration = 0;
    let totalChunks = 0;
    let groundedCount = 0;
    let baseLlmCount = 0;

    const perQueryData = assistantMsgs.slice(-8).map((msg, idx) => {
      const t = msg.telemetry;
      const inTok = t.tokens?.input_tokens || 0;
      const outTok = t.tokens?.output_tokens || 0;
      return {
        name: `Q${idx + 1}`,
        input: inTok,
        output: outTok,
        duration: t.llm_duration_ms || 0,
        mode: t.answer_mode,
      };
    });

    for (const msg of assistantMsgs) {
      const t = msg.telemetry;
      totalTokens += t.tokens?.total_tokens || 0;
      totalInputTokens += t.tokens?.input_tokens || 0;
      totalOutputTokens += t.tokens?.output_tokens || 0;
      totalDuration += t.llm_duration_ms || 0;
      totalChunks += (t.retrieved_chunks || []).length;
      if (t.answer_mode === 'RAG_GROUNDED') groundedCount += 1;
      else baseLlmCount += 1;
    }

    const avgDurationMs =
      totalQueries > 0 ? Math.round(totalDuration / totalQueries) : 0;
    const groundedRate =
      totalQueries > 0 ? Math.round((groundedCount / totalQueries) * 100) : 0;

    const recentQueries = [...assistantMsgs]
      .reverse()
      .slice(0, 6)
      .map((m) => ({
        query: m.telemetry?.raw_query || 'Query',
        mode: m.telemetry?.answer_mode || 'LLM_GENERAL_KNOWLEDGE',
        tokens: m.telemetry?.tokens?.total_tokens || 0,
        duration: m.telemetry?.llm_duration_ms || 0,
        chunks: (m.telemetry?.retrieved_chunks || []).length,
        timestamp: m.timestamp,
      }));

    return {
      totalQueries,
      totalTokens,
      totalInputTokens,
      totalOutputTokens,
      avgDurationMs,
      totalChunks,
      groundedCount,
      baseLlmCount,
      groundedRate,
      perQueryData,
      recentQueries,
    };
  }, [chatSessions]);

  const kpis = [
    {
      label: 'Total Queries',
      value: stats.totalQueries,
      sub: `${stats.groundedCount} grounded • ${stats.baseLlmCount} base`,
      icon: MessageSquare,
      accent: 'text-[#F5B82E]',
    },
    {
      label: 'Total Tokens',
      value: stats.totalTokens.toLocaleString(),
      sub: `${stats.totalInputTokens.toLocaleString()} in • ${stats.totalOutputTokens.toLocaleString()} out`,
      icon: Coins,
      accent: 'text-[#00D6A0]',
    },
    {
      label: 'Avg Response',
      value: stats.avgDurationMs > 0 ? `${stats.avgDurationMs} ms` : '—',
      sub: 'OpenRouter LLM latency',
      icon: Clock,
      accent: 'text-[#F5B82E]',
    },
    {
      label: 'Chunks Retrieved',
      value: stats.totalChunks,
      sub: `${sourcesList.length} active sources`,
      icon: Layers,
      accent: 'text-[#00D6A0]',
    },
  ];

  return (
    <section className="h-full flex flex-col rounded-2xl bg-[#14141B]/90 backdrop-blur-xl border border-[#2B2B36] shadow-2xl overflow-hidden">
      {/* Header */}
      <header className="px-4 sm:px-6 py-3.5 border-b border-[#2B2B36] flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-[#F5B82E]/10 border border-[#F5B82E]/30 text-[#F5B82E]">
            <Activity className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-sm font-semibold text-[#F5F5F7]">
              Session Analytics
            </h1>
            <p className="text-[11px] text-[#92929F]">
              Real-time metrics from your queries &amp; RAG telemetry
            </p>
          </div>
        </div>
        <span className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-[#00D6A0]/10 border border-[#00D6A0]/30 text-[#00D6A0]">
          {stats.groundedRate}% Grounded
        </span>
      </header>

      <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-5">
        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {kpis.map((kpi) => {
            const Icon = kpi.icon;
            return (
              <div
                key={kpi.label}
                className="p-3.5 rounded-2xl bg-[#1C1C25] border border-[#2B2B36] space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-[#92929F] font-medium">
                    {kpi.label}
                  </span>
                  <Icon className={`w-4 h-4 ${kpi.accent}`} />
                </div>
                <p className="text-lg sm:text-xl font-semibold text-[#F5F5F7]">
                  {kpi.value}
                </p>
                <p className="text-[10px] text-[#92929F] truncate">{kpi.sub}</p>
              </div>
            );
          })}
        </div>

        {stats.totalQueries === 0 ? (
          <div className="p-8 rounded-2xl bg-[#1C1C25] border border-[#2B2B36] text-center space-y-2">
            <Sparkles className="w-6 h-6 text-[#F5B82E] mx-auto" />
            <p className="text-sm font-medium text-[#F5F5F7]">
              No analytics recorded yet
            </p>
            <p className="text-xs text-[#92929F] max-w-md mx-auto">
              Send a message in Chat to record real token usage, latency, and grounded retrieval metrics.
            </p>
          </div>
        ) : (
          <>
            {/* Token Usage Chart */}
            <div className="p-4 rounded-2xl bg-[#1C1C25] border border-[#2B2B36] space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold text-[#F5F5F7]">
                  Tokens per Query (Recent)
                </h2>
                <div className="flex items-center gap-3 text-[10px] text-[#92929F]">
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-[#F5B82E]" /> Input
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-[#00D6A0]" /> Output
                  </span>
                </div>
              </div>
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.perQueryData}>
                    <XAxis
                      dataKey="name"
                      stroke="#92929F"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      stroke="#92929F"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                      width={36}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#14141B',
                        borderColor: '#2B2B36',
                        borderRadius: '12px',
                        fontSize: '11px',
                        color: '#F5F5F7',
                      }}
                    />
                    <Bar dataKey="input" stackId="a" fill="#F5B82E" radius={[0, 0, 4, 4]} />
                    <Bar dataKey="output" stackId="a" fill="#00D6A0" radius={[4, 4, 0, 0]}>
                      {stats.perQueryData.map((entry, idx) => (
                        <Cell key={idx} fill="#00D6A0" />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Recent Queries Table */}
            <div className="p-4 rounded-2xl bg-[#1C1C25] border border-[#2B2B36] space-y-3">
              <h2 className="text-xs font-semibold text-[#F5F5F7] flex items-center gap-2">
                <Database className="w-3.5 h-3.5 text-[#F5B82E]" />
                Recent Queries
              </h2>
              <div className="space-y-2">
                {stats.recentQueries.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-[#14141B] border border-[#2B2B36] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#F5F5F7] truncate">
                        {item.query}
                      </p>
                      <p className="text-[10px] text-[#92929F]">
                        {item.chunks} chunks &bull; {item.tokens} tokens &bull; {item.duration} ms
                      </p>
                    </div>
                    <span
                      className={`self-start sm:self-center shrink-0 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                        item.mode === 'RAG_GROUNDED'
                          ? 'bg-[#00D6A0]/15 border-[#00D6A0]/40 text-[#00D6A0]'
                          : 'bg-[#F5B82E]/15 border-[#F5B82E]/40 text-[#F5B82E]'
                      }`}
                    >
                      {item.mode === 'RAG_GROUNDED' ? 'RAG Grounded' : 'Base LLM'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
