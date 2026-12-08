import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Database,
  File,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  Globe,
  History,
  Link2,
  Loader2,
  MessageSquare,
  Plus,
  Search,
  Trash2,
  UploadCloud,
  Video,
  XCircle,
} from 'lucide-react';

function getSourceIcon(type) {
  switch ((type || '').toLowerCase()) {
    case 'pdf':
      return <FileText className="w-4 h-4 text-rose-400 shrink-0" />;
    case 'docx':
    case 'txt':
      return <FileText className="w-4 h-4 text-[#F5B82E] shrink-0" />;
    case 'csv':
    case 'xlsx':
    case 'xls':
      return <FileSpreadsheet className="w-4 h-4 text-[#00D6A0] shrink-0" />;
    case 'youtube':
      return <Video className="w-4 h-4 text-rose-400 shrink-0" />;
    case 'web':
      return <Globe className="w-4 h-4 text-sky-400 shrink-0" />;
    default:
      return <File className="w-4 h-4 text-[#92929F] shrink-0" />;
  }
}

function formatBytes(bytes) {
  if (!bytes || typeof bytes !== 'number') return null;
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function StatusBadge({ status }) {
  const s = (status || 'Ready').toLowerCase();
  if (s === 'uploading' || s === 'processing') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#F5B82E]/15 border border-[#F5B82E]/40 text-[#F5B82E]">
        <Loader2 className="w-2.5 h-2.5 animate-spin" />
        {status}
      </span>
    );
  }
  if (s === 'failed') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-500/15 border border-rose-500/40 text-rose-300">
        <XCircle className="w-2.5 h-2.5" />
        Failed
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#00D6A0]/15 border border-[#00D6A0]/40 text-[#00D6A0]">
      <CheckCircle2 className="w-2.5 h-2.5" />
      Ready
    </span>
  );
}

export default function KnowledgeSidebar({
  sourcesList = [],
  activeSources = [],
  onUploadFiles,
  onUploadUrl,
  onReset,
  onRemoveLocalSource,
  isUploading,
  uploadError,
  chatSessions = [],
  activeSessionId,
  onNewChat,
  onSelectSession,
  onDeleteSession,
  activeTab: controlledTab,
  onTabChange,
}) {
  const fileInputRef = useRef(null);
  const [urlInput, setUrlInput] = useState('');
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [internalTab, setInternalTab] = useState('sources');
  const activeTab = controlledTab || internalTab;
  const setActiveTab = onTabChange || setInternalTab;

  const filteredSources = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return sourcesList;
    return sourcesList.filter(
      (s) =>
        (s.name || '').toLowerCase().includes(q) ||
        (s.type || '').toLowerCase().includes(q)
    );
  }, [sourcesList, searchQuery]);

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      onUploadFiles(files);
      e.target.value = '';
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files || []);
    if (files.length > 0) {
      onUploadFiles(files);
    }
  };

  const handleUrlSubmit = (e) => {
    e.preventDefault();
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    onUploadUrl(trimmed);
    setUrlInput('');
    setShowUrlInput(false);
  };

  return (
    <aside className="w-full h-full flex flex-col gap-3.5 p-4 rounded-2xl bg-[#14141B]/90 backdrop-blur-xl border border-[#2B2B36] shadow-2xl overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#2B2B36]">
        <div className="flex items-center gap-2 min-w-0">
          <div className="p-2 rounded-xl bg-[#F5B82E]/10 border border-[#F5B82E]/30 text-[#F5B82E]">
            <FolderOpen className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-[#F5F5F7] truncate">
              Sources &amp; History
            </h2>
            <p className="text-[11px] text-[#92929F]">
              {sourcesList.length} {sourcesList.length === 1 ? 'document' : 'documents'} &bull; {chatSessions.length} chats
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onNewChat}
          className="px-2.5 py-1.5 rounded-xl bg-[#F5B82E]/15 hover:bg-[#F5B82E]/25 border border-[#F5B82E]/40 text-[#F5B82E] text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer shrink-0"
          title="Start New Chat"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New</span>
        </button>
      </div>

      {/* Sub-Tabs for Desktop / Quick Switch */}
      <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#09090D]/70 border border-[#2B2B36]">
        <button
          type="button"
          onClick={() => setActiveTab('sources')}
          className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
            activeTab === 'sources'
              ? 'bg-[#1C1C25] text-[#F5B82E] border border-[#F5B82E]/40'
              : 'text-[#92929F] hover:text-[#F5F5F7]'
          }`}
        >
          <Database className="w-3.5 h-3.5" />
          <span>Documents</span>
          <span className="px-1.5 rounded-full text-[10px] bg-[#2B2B36] text-[#F5F5F7]">
            {sourcesList.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('history')}
          className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
            activeTab === 'history'
              ? 'bg-[#1C1C25] text-[#F5B82E] border border-[#F5B82E]/40'
              : 'text-[#92929F] hover:text-[#F5F5F7]'
          }`}
        >
          <History className="w-3.5 h-3.5" />
          <span>History</span>
          <span className="px-1.5 rounded-full text-[10px] bg-[#2B2B36] text-[#F5F5F7]">
            {chatSessions.length}
          </span>
        </button>
      </div>

      {activeTab === 'sources' ? (
        <div className="flex-1 min-h-0 flex flex-col gap-3">
          {/* Native Mobile-Friendly File Dropzone */}
          <label
            htmlFor="rag-file-upload"
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`block group cursor-pointer rounded-2xl border border-dashed p-4 text-center transition-all ${
              isDragging
                ? 'border-[#F5B82E] bg-[#F5B82E]/10'
                : 'border-[#2B2B36] bg-[#1C1C25]/60 hover:border-[#F5B82E]/60'
            } ${isUploading ? 'pointer-events-none opacity-75' : ''}`}
          >
            <input
              id="rag-file-upload"
              ref={fileInputRef}
              type="file"
              multiple
              disabled={isUploading}
              accept=".pdf,application/pdf,.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document,.txt,text/plain,.csv,text/csv,.xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
              onChange={handleFileChange}
              className="sr-only"
            />
            <div className="flex flex-col items-center gap-1.5">
              {isUploading ? (
                <Loader2 className="w-6 h-6 text-[#F5B82E] animate-spin" />
              ) : (
                <UploadCloud className="w-6 h-6 text-[#F5B82E] group-hover:text-[#FFD166] transition-colors" />
              )}
              <p className="text-xs font-medium text-[#F5F5F7]">
                {isUploading ? 'Processing & indexing...' : 'Drop files here or tap to upload'}
              </p>
              <p className="text-[11px] text-[#92929F]">
                PDF, DOCX, TXT, CSV, XLSX
              </p>
            </div>
          </label>

          {/* Add Web URL Toggle / Form */}
          {!showUrlInput ? (
            <button
              type="button"
              onClick={() => setShowUrlInput(true)}
              className="w-full py-2 px-3 rounded-xl bg-[#1C1C25] hover:bg-[#1C1C25]/80 border border-[#2B2B36] hover:border-[#F5B82E]/40 text-xs font-medium text-[#F5F5F7] flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Link2 className="w-3.5 h-3.5 text-[#F5B82E]" />
              Add Web URL or YouTube Link
            </button>
          ) : (
            <form onSubmit={handleUrlSubmit} className="flex gap-2">
              <div className="relative flex-1">
                <Link2 className="w-3.5 h-3.5 text-[#92929F] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://example.com or YouTube URL..."
                  disabled={isUploading}
                  autoFocus
                  className="w-full pl-8 pr-3 py-2 text-base sm:text-xs rounded-xl bg-[#09090D] border border-[#2B2B36] text-[#F5F5F7] placeholder:text-[#92929F]/60 focus:outline-none focus:border-[#F5B82E]"
                />
              </div>
              <button
                type="submit"
                disabled={isUploading || !urlInput.trim()}
                className="px-3 py-2 rounded-xl bg-[#F5B82E] hover:bg-[#FFD166] text-[#09090D] text-xs font-semibold disabled:opacity-40 cursor-pointer"
              >
                Add
              </button>
            </form>
          )}

          {/* Search documents */}
          {sourcesList.length > 2 && (
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#92929F] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter documents..."
                className="w-full pl-8 pr-3 py-1.5 text-base sm:text-xs rounded-xl bg-[#09090D]/70 border border-[#2B2B36] text-[#F5F5F7] placeholder:text-[#92929F]/60 focus:outline-none focus:border-[#F5B82E]"
              />
            </div>
          )}

          {uploadError && (
            <div className="px-3 py-2 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
              {uploadError}
            </div>
          )}

          {/* Documents List */}
          <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-1">
            {filteredSources.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center px-4 py-6 text-[#92929F]">
                <Database className="w-6 h-6 mb-2 opacity-40" />
                <p className="text-xs font-medium text-[#F5F5F7]">
                  {sourcesList.length === 0 ? 'No documents uploaded yet' : 'No matching documents'}
                </p>
                <p className="text-[11px] mt-1">
                  Upload files or add a URL to ground AI answers in your knowledge base.
                </p>
              </div>
            ) : (
              filteredSources.map((src) => {
                const isActive = activeSources.includes(src.name);
                const sizeLabel = formatBytes(src.size);
                return (
                  <div
                    key={src.id}
                    className={`flex items-center justify-between gap-2.5 p-3 rounded-xl border transition-all ${
                      isActive
                        ? 'bg-[#00D6A0]/10 border-[#00D6A0]/50'
                        : 'bg-[#1C1C25] border-[#2B2B36] hover:border-[#F5B82E]/40'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {getSourceIcon(src.type)}
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[#F5F5F7] truncate" title={src.name}>
                          {src.name}
                        </p>
                        <p className="text-[10px] text-[#92929F]">
                          {sizeLabel ? `${sizeLabel} • ` : ''}
                          {src.chunks_added ?? 0} chunks
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <StatusBadge status={src.status || 'Ready'} />
                      {onRemoveLocalSource && (
                        <button
                          type="button"
                          onClick={() => onRemoveLocalSource(src.id)}
                          className="p-1 rounded-lg text-[#92929F] hover:text-rose-300 hover:bg-rose-500/10 transition-colors cursor-pointer"
                          title="Remove from list (use Reset Knowledge Base to clear ChromaDB)"
                          aria-label={`Remove ${src.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Reset Knowledge Base */}
          <button
            type="button"
            onClick={onReset}
            disabled={isUploading}
            className="w-full py-2.5 px-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs font-medium flex items-center justify-center gap-2 transition-colors disabled:opacity-40 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Reset Knowledge Base
          </button>
        </div>
      ) : (
        /* Chat History Tab */
        <div className="flex-1 min-h-0 flex flex-col gap-3">
          <button
            type="button"
            onClick={onNewChat}
            className="w-full py-2.5 px-3 rounded-xl bg-[#F5B82E]/15 hover:bg-[#F5B82E]/25 border border-[#F5B82E]/40 text-[#F5B82E] text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Start New Chat
          </button>

          <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-1">
            {chatSessions.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center px-4 py-6 text-[#92929F]">
                <MessageSquare className="w-6 h-6 mb-2 opacity-40" />
                <p className="text-xs font-medium text-[#F5F5F7]">No saved conversations</p>
                <p className="text-[11px] mt-1">
                  Your chat threads are saved automatically.
                </p>
              </div>
            ) : (
              chatSessions.map((session) => {
                const isSelected = session.id === activeSessionId;
                return (
                  <div
                    key={session.id}
                    onClick={() => onSelectSession(session.id)}
                    className={`group flex items-center justify-between gap-2 p-3 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#F5B82E]/12 border-[#F5B82E]/60'
                        : 'bg-[#1C1C25] border-[#2B2B36] hover:border-[#F5B82E]/40'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <MessageSquare
                        className={`w-4 h-4 shrink-0 ${
                          isSelected ? 'text-[#F5B82E]' : 'text-[#92929F]'
                        }`}
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[#F5F5F7] truncate">
                          {session.title || 'New Conversation'}
                        </p>
                        <p className="text-[10px] text-[#92929F]">
                          {session.messages.length} messages
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteSession(session.id);
                      }}
                      className="opacity-75 md:opacity-0 md:group-hover:opacity-100 p-1.5 rounded-lg text-[#92929F] hover:text-rose-300 hover:bg-rose-500/15 transition-all cursor-pointer shrink-0"
                      title="Delete conversation"
                      aria-label="Delete conversation"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </aside>
  );
}
