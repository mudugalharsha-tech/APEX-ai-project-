import React, { useMemo, useState } from 'react';
import {
  Check,
  Code2,
  Download,
  Eye,
  EyeOff,
  Info,
  KeyRound,
  Loader2,
  RefreshCw,
  Search,
  Settings,
  Shield,
  Sparkles,
  User,
} from 'lucide-react';
import { getDeviceHeaders } from '../services/api';

const TONE_OPTIONS = [
  { id: 'tailored', label: 'Tailored', desc: 'Balanced, structured & adaptive' },
  { id: 'concise', label: 'Concise', desc: 'Ultra-short direct answers' },
  { id: 'detailed', label: 'Detailed', desc: 'Deep dive with examples' },
  { id: 'bullets', label: 'Bullets', desc: 'Scannable bulleted summary' },
  { id: 'technical', label: 'Technical', desc: 'Senior-engineer precision' },
];

export default function SettingsScreen({
  apiKey,
  onSaveApiKey,
  models,
  isLoadingModels,
  onRefreshModels,
  selectedModel,
  onSelectModel,
  responseStyle,
  onChangeResponseStyle,
  developerMode,
  onToggleDeveloperMode,
}) {
  const [draftKey, setDraftKey] = useState(apiKey || '');
  const [showKey, setShowKey] = useState(false);
  const [filterMode, setFilterMode] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const deviceId = useMemo(() => {
    try {
      return getDeviceHeaders()['X-Device-ID'];
    } catch {
      return 'local-device';
    }
  }, []);

  const filteredModels = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return models.filter((m) => {
      if (filterMode === 'free' && !m.is_free) return false;
      if (filterMode === 'paid' && m.is_free) return false;
      if (!q) return true;
      return (
        m.id.toLowerCase().includes(q) ||
        (m.name || '').toLowerCase().includes(q)
      );
    });
  }, [models, filterMode, searchQuery]);

  const handleSaveKey = (e) => {
    e.preventDefault();
    onSaveApiKey(draftKey.trim());
  };

  return (
    <section className="h-full flex flex-col rounded-2xl bg-[#14141B]/90 backdrop-blur-xl border border-[#2B2B36] shadow-2xl overflow-hidden">
      {/* Header */}
      <header className="px-4 sm:px-6 py-3.5 border-b border-[#2B2B36] flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-[#F5B82E]/10 border border-[#F5B82E]/30 text-[#F5B82E]">
            <Settings className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-sm font-semibold text-[#F5F5F7]">Settings</h1>
            <p className="text-[11px] text-[#92929F]">
              Experience mode, OpenRouter models &amp; preferences
            </p>
          </div>
        </div>
      </header>

      <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-5">
        {/* Normal vs Developer Mode */}
        <div className="p-4 rounded-2xl bg-[#1C1C25] border border-[#2B2B36] space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Code2 className="w-4 h-4 text-[#F5B82E]" />
              <div>
                <h2 className="text-xs font-semibold text-[#F5F5F7]">
                  Experience Mode
                </h2>
                <p className="text-[11px] text-[#92929F]">
                  {developerMode
                    ? 'Developer Mode: inline X-Ray flow, chunks, tokens & prompt trace'
                    : 'Normal Mode: clean conversational chat with simple source pills'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleDeveloperMode}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer shrink-0 ${
                developerMode
                  ? 'bg-[#00D6A0]/15 border-[#00D6A0]/40 text-[#00D6A0]'
                  : 'bg-[#F5B82E]/15 border-[#F5B82E]/40 text-[#F5B82E]'
              }`}
            >
              {developerMode ? 'Developer' : 'Normal'}
            </button>
          </div>
        </div>

        {/* OpenRouter API Key */}
        <form
          onSubmit={handleSaveKey}
          className="p-4 rounded-2xl bg-[#1C1C25] border border-[#2B2B36] space-y-2.5"
        >
          <label className="flex items-center gap-2 text-xs font-semibold text-[#F5F5F7]">
            <KeyRound className="w-4 h-4 text-[#F5B82E]" />
            OpenRouter API Key
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <input
                type={showKey ? 'text' : 'password'}
                value={draftKey}
                onChange={(e) => setDraftKey(e.target.value)}
                placeholder="sk-or-v1-..."
                className="w-full pl-3 pr-10 py-2.5 text-base sm:text-xs rounded-xl bg-[#14141B] border border-[#2B2B36] text-[#F5F5F7] placeholder:text-[#92929F]/60 focus:outline-none focus:border-[#F5B82E]"
              />
              <button
                type="button"
                onClick={() => setShowKey((prev) => !prev)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#92929F] hover:text-[#F5F5F7] cursor-pointer"
                aria-label={showKey ? 'Hide API key' : 'Show API key'}
              >
                {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl bg-[#F5B82E] hover:bg-[#FFD166] text-[#09090D] text-xs font-semibold transition-colors cursor-pointer"
            >
              Save Key
            </button>
          </div>
          <p className="text-[11px] text-[#92929F]">
            Stored locally in your browser&apos;s <code>localStorage</code> and sent per chat request.
          </p>
        </form>

        {/* Model Configuration */}
        <div className="p-4 rounded-2xl bg-[#1C1C25] border border-[#2B2B36] space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#F5B82E]" />
              <h2 className="text-xs font-semibold text-[#F5F5F7]">
                Model Configuration ({filteredModels.length})
              </h2>
            </div>
            <button
              type="button"
              onClick={onRefreshModels}
              disabled={isLoadingModels}
              className="text-[11px] text-[#92929F] hover:text-[#F5B82E] flex items-center gap-1 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3 h-3 ${isLoadingModels ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { key: 'all', label: 'All Models' },
              { key: 'free', label: 'Free Only' },
              { key: 'paid', label: 'Paid' },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilterMode(tab.key)}
                className={`px-3 py-1 rounded-full text-[11px] font-medium border transition-colors cursor-pointer ${
                  filterMode === tab.key
                    ? 'bg-[#F5B82E]/15 border-[#F5B82E] text-[#F5B82E]'
                    : 'bg-[#14141B] border-[#2B2B36] text-[#92929F] hover:text-[#F5F5F7]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#92929F] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search live OpenRouter models..."
              className="w-full pl-8 pr-3 py-2 text-base sm:text-xs rounded-xl bg-[#14141B] border border-[#2B2B36] text-[#F5F5F7] placeholder:text-[#92929F]/60 focus:outline-none focus:border-[#F5B82E]"
            />
          </div>

          <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
            {isLoadingModels && models.length === 0 ? (
              <div className="py-8 flex items-center justify-center gap-2 text-xs text-[#92929F]">
                <Loader2 className="w-4 h-4 animate-spin text-[#F5B82E]" />
                <span>Loading live models...</span>
              </div>
            ) : filteredModels.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#92929F]">
                No models match your filter.
              </p>
            ) : (
              filteredModels.map((m) => {
                const isSelected = m.id === selectedModel;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onSelectModel(m.id)}
                    className={`w-full text-left p-2.5 rounded-xl border transition-all flex items-center justify-between gap-3 cursor-pointer ${
                      isSelected
                        ? 'bg-[#F5B82E]/12 border-[#F5B82E]'
                        : 'bg-[#14141B] border-[#2B2B36] hover:border-[#92929F]/40'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium text-[#F5F5F7] truncate">
                          {m.name}
                        </span>
                        {m.is_free && (
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-[#00D6A0]/15 border border-[#00D6A0]/40 text-[#00D6A0] shrink-0">
                            FREE
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[#92929F] truncate">
                        {m.id}
                        {m.context_length ? ` • ${Math.round(m.context_length / 1000)}k ctx` : ''}
                      </p>
                    </div>
                    {isSelected && <Check className="w-4 h-4 text-[#F5B82E] shrink-0" />}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Default Response Preferences */}
        <div className="p-4 rounded-2xl bg-[#1C1C25] border border-[#2B2B36] space-y-2.5">
          <h2 className="text-xs font-semibold text-[#F5F5F7]">
            Response Tone Preference
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {TONE_OPTIONS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => onChangeResponseStyle(t.id)}
                className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                  responseStyle === t.id
                    ? 'bg-[#F5B82E]/15 border-[#F5B82E] text-[#F5F5F7]'
                    : 'bg-[#14141B] border-[#2B2B36] text-[#92929F] hover:text-[#F5F5F7]'
                }`}
              >
                <p className="text-xs font-medium">{t.label}</p>
                <p className="text-[10px] opacity-80">{t.desc}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Workspace & App Info */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-4 rounded-2xl bg-[#1C1C25] border border-[#2B2B36] space-y-1.5">
            <h2 className="text-xs font-semibold text-[#F5F5F7] flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-[#00D6A0]" />
              Isolated Device Workspace
            </h2>
            <p className="text-[11px] text-[#92929F]">
              Documents and vector indices are cryptographically isolated to this browser.
            </p>
            <p className="text-[10px] font-mono text-[#F5B82E] truncate" title={deviceId}>
              ID: {deviceId}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#1C1C25] border border-[#2B2B36] space-y-1.5">
            <h2 className="text-xs font-semibold text-[#F5F5F7] flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-[#F5B82E]" />
              Application Info
            </h2>
            <p className="text-[11px] text-[#92929F] flex items-center gap-1.5">
              <User className="w-3 h-3" />
              Built by Mudugal Sai Harsha Vardhan
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="mailto:mudugalharsha@gmail.com"
                className="text-[11px] text-[#F5B82E] hover:text-[#FFD166] underline"
              >
                mudugalharsha@gmail.com
              </a>
              <a
                href="/AURA_RAG_Project_Documentation.pdf"
                download="AURA_RAG_Project_Documentation.pdf"
                className="inline-flex items-center gap-1 text-[11px] text-[#00D6A0] hover:underline"
              >
                <Download className="w-3 h-3" />
                Docs PDF
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
