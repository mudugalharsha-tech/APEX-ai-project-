import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  FolderOpen,
  MessageSquare,
  Settings,
} from 'lucide-react';
import KnowledgeSidebar from './components/KnowledgeSidebar';
import ChatPanel from './components/ChatPanel';
import ToastContainer from './components/ToastContainer';
import SettingsModal from './components/SettingsModal';
import RagInspectorDrawer from './components/RagInspectorDrawer';
import AnalyticsScreen from './components/AnalyticsScreen';
import SettingsScreen from './components/SettingsScreen';
import AuraLogo from './components/AuraLogo';
import {
  fetchModels as apiFetchModels,
  resetKnowledgeBase as apiResetKnowledgeBase,
  sendChat as apiSendChat,
  uploadFile as apiUploadFile,
  uploadUrl as apiUploadUrl,
} from './services/api';

const DataGalaxy3D = lazy(() => import('./components/DataGalaxy3D'));

const SOURCES_STORAGE_KEY = 'aura_rag_sources';
const SESSIONS_STORAGE_KEY = 'aura_rag_sessions';
const API_KEY_STORAGE_KEY = 'openrouter_api_key';
const MODEL_STORAGE_KEY = 'openrouter_model';
const DEV_MODE_STORAGE_KEY = 'aura_developer_mode';

function loadPersistedJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function formatNowTime() {
  return new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function App() {
  const [sourcesList, setSourcesList] = useState(() =>
    loadPersistedJson(SOURCES_STORAGE_KEY, [])
  );
  const [activeSources, setActiveSources] = useState([]);

  const [chatSessions, setChatSessions] = useState(() =>
    loadPersistedJson(SESSIONS_STORAGE_KEY, [])
  );
  const [activeSessionId, setActiveSessionId] = useState(() => {
    const existing = loadPersistedJson(SESSIONS_STORAGE_KEY, []);
    return existing.length > 0 ? existing[0].id : null;
  });
  const [messages, setMessages] = useState(() => {
    const existing = loadPersistedJson(SESSIONS_STORAGE_KEY, []);
    return existing.length > 0 ? existing[0].messages || [] : [];
  });

  const [isThinking, setIsThinking] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [toasts, setToasts] = useState([]);

  const [apiKey, setApiKey] = useState(
    () => localStorage.getItem(API_KEY_STORAGE_KEY) || ''
  );
  const [selectedModel, setSelectedModel] = useState(
    () => localStorage.getItem(MODEL_STORAGE_KEY) || 'openrouter/free'
  );
  const [models, setModels] = useState([]);
  const [isLoadingModels, setIsLoadingModels] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [responseStyle, setResponseStyle] = useState('tailored');

  // 5-Section Navigation: 'chat' | 'sources' | 'xray' | 'analytics' | 'settings'
  const [activeSection, setActiveSection] = useState('chat');
  const [sourcesSubTab, setSourcesSubTab] = useState('sources');

  // Normal vs Developer Mode
  const [developerMode, setDeveloperMode] = useState(() => {
    const saved = localStorage.getItem(DEV_MODE_STORAGE_KEY);
    return saved === null ? true : saved === 'true';
  });

  // X-Ray Inspector state
  const [isInspectorOpen, setIsInspectorOpen] = useState(false);
  const [inspectedTelemetry, setInspectedTelemetry] = useState(null);
  const [pendingQuestion, setPendingQuestion] = useState('');
  const [hoveredSource, setHoveredSource] = useState(null);
  const [sessionTotals, setSessionTotals] = useState({
    input_tokens: 0,
    output_tokens: 0,
    total_tokens: 0,
  });

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (message, type = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => dismissToast(id), 4500);
    },
    [dismissToast]
  );

  useEffect(() => {
    try {
      localStorage.setItem(SOURCES_STORAGE_KEY, JSON.stringify(sourcesList));
    } catch {
      // Ignore storage quota errors
    }
  }, [sourcesList]);

  useEffect(() => {
    try {
      localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(chatSessions));
    } catch {
      // Ignore storage quota errors
    }
  }, [chatSessions]);

  const toggleDeveloperMode = () => {
    setDeveloperMode((prev) => {
      const next = !prev;
      localStorage.setItem(DEV_MODE_STORAGE_KEY, String(next));
      if (!next) {
        setIsInspectorOpen(false);
        if (activeSection === 'xray') setActiveSection('chat');
      }
      addToast(
        next ? 'Developer Mode enabled (full X-Ray trace)' : 'Normal Mode enabled',
        'info'
      );
      return next;
    });
  };

  const syncMessagesToSession = useCallback(
    (nextMessages, sessionIdOverride = null) => {
      const targetId =
        sessionIdOverride ||
        activeSessionId ||
        `chat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

      if (!activeSessionId && !sessionIdOverride) {
        setActiveSessionId(targetId);
      }

      const firstUser = nextMessages.find((m) => m.role === 'user');
      const title = firstUser
        ? firstUser.content.slice(0, 42) + (firstUser.content.length > 42 ? '…' : '')
        : 'New Conversation';

      setChatSessions((prev) => {
        const exists = prev.some((s) => s.id === targetId);
        const updatedSession = {
          id: targetId,
          title,
          updatedAt: Date.now(),
          messages: nextMessages,
        };
        if (exists) {
          return prev.map((s) => (s.id === targetId ? updatedSession : s));
        }
        return [updatedSession, ...prev];
      });

      return targetId;
    },
    [activeSessionId]
  );

  const handleNewChat = () => {
    setActiveSessionId(null);
    setMessages([]);
    setActiveSources([]);
    setActiveSection('chat');
  };

  const handleSelectSession = (sessionId) => {
    const found = chatSessions.find((s) => s.id === sessionId);
    if (!found) return;
    setActiveSessionId(found.id);
    setMessages(found.messages || []);
    const lastAssistantWithSources = [...(found.messages || [])]
      .reverse()
      .find((m) => m.role === 'assistant' && m.sources?.length > 0);
    setActiveSources(lastAssistantWithSources?.sources || []);
    setActiveSection('chat');
  };

  const handleDeleteSession = (sessionId) => {
    setChatSessions((prev) => prev.filter((s) => s.id !== sessionId));
    if (activeSessionId === sessionId) {
      setActiveSessionId(null);
      setMessages([]);
      setActiveSources([]);
    }
  };

  const fetchModels = useCallback(async () => {
    setIsLoadingModels(true);
    try {
      const data = await apiFetchModels();
      const loadedModels = data.models || [];
      setModels(loadedModels);
      if (!localStorage.getItem(MODEL_STORAGE_KEY) && loadedModels.length > 0) {
        const freeRouter = loadedModels.find((m) => m.id === 'openrouter/free');
        const firstFree = loadedModels.find((m) => m.is_free);
        if (freeRouter) {
          setSelectedModel(freeRouter.id);
        } else if (firstFree) {
          setSelectedModel(firstFree.id);
        }
      }
    } catch (err) {
      addToast(err.message || 'Could not fetch live OpenRouter models.', 'error');
    } finally {
      setIsLoadingModels(false);
    }
  }, [addToast]);

  useEffect(() => {
    fetchModels();
  }, [fetchModels]);

  const selectedModelInfo = useMemo(
    () => models.find((m) => m.id === selectedModel) || null,
    [models, selectedModel]
  );

  const handleSaveApiKey = (key) => {
    setApiKey(key);
    if (key) {
      localStorage.setItem(API_KEY_STORAGE_KEY, key);
      addToast('OpenRouter API key saved.', 'success');
    } else {
      localStorage.removeItem(API_KEY_STORAGE_KEY);
      addToast('OpenRouter API key cleared.', 'info');
    }
  };

  const handleSelectModel = (modelId) => {
    setSelectedModel(modelId);
    localStorage.setItem(MODEL_STORAGE_KEY, modelId);
    addToast(`Selected model: ${modelId}`, 'success');
  };

  const handleUploadFiles = async (files) => {
    setIsUploading(true);
    setUploadError('');
    addToast(`Uploading ${files.length} file${files.length > 1 ? 's' : ''}...`, 'info');

    for (const file of files) {
      const tempId = `temp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setSourcesList((prev) => [
        ...prev,
        {
          id: tempId,
          name: file.name,
          type: file.name.split('.').pop()?.toLowerCase() || 'file',
          size: file.size,
          chunks_added: 0,
          status: 'Uploading',
        },
      ]);

      try {
        setSourcesList((prev) =>
          prev.map((s) => (s.id === tempId ? { ...s, status: 'Processing' } : s))
        );
        const data = await apiUploadFile(file);
        setSourcesList((prev) =>
          prev.map((s) =>
            s.id === tempId
              ? { ...data, size: file.size, status: 'Ready' }
              : s
          )
        );
        addToast(`Indexed "${data.name}" (${data.chunks_added} chunks)`, 'success');
      } catch (err) {
        const msg = err.message || `Failed to upload ${file.name}`;
        setSourcesList((prev) =>
          prev.map((s) => (s.id === tempId ? { ...s, status: 'Failed' } : s))
        );
        setUploadError(msg);
        addToast(msg, 'error');
      }
    }

    setIsUploading(false);
  };

  const handleUploadUrl = async (url) => {
    try {
      const parsed = new URL(url);
      if (!['http:', 'https:'].includes(parsed.protocol)) {
        throw new Error('Invalid protocol');
      }
    } catch {
      const msg = 'Invalid URL. Please enter a valid http:// or https:// link.';
      setUploadError(msg);
      addToast(msg, 'error');
      return;
    }

    setIsUploading(true);
    setUploadError('');
    const tempId = `temp-url-${Date.now()}`;
    setSourcesList((prev) => [
      ...prev,
      { id: tempId, name: url, type: 'web', chunks_added: 0, status: 'Processing' },
    ]);

    try {
      const data = await apiUploadUrl(url);
      setSourcesList((prev) =>
        prev.map((s) => (s.id === tempId ? { ...data, status: 'Ready' } : s))
      );
      addToast(`Indexed "${data.name}" (${data.chunks_added} chunks)`, 'success');
    } catch (err) {
      const msg = err.message || 'URL ingestion failed.';
      setSourcesList((prev) =>
        prev.map((s) => (s.id === tempId ? { ...s, status: 'Failed' } : s))
      );
      setUploadError(msg);
      addToast(msg, 'error');
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemoveLocalSource = (id) => {
    setSourcesList((prev) => prev.filter((s) => s.id !== id));
    addToast(
      'Removed from list. Use "Reset Knowledge Base" to clear ChromaDB vectors.',
      'info'
    );
  };

  const handleReset = async () => {
    setIsUploading(true);
    setUploadError('');
    try {
      await apiResetKnowledgeBase();
      if (sourcesList.length > 0) {
        setIsResetting(true);
        await new Promise((resolve) => setTimeout(resolve, 380));
      }
      setSourcesList([]);
      setActiveSources([]);
      setMessages([]);
      setActiveSessionId(null);
      localStorage.removeItem(SOURCES_STORAGE_KEY);
      addToast('Knowledge base and 3D galaxy cleared.', 'success');
    } catch (err) {
      const msg = err.message || 'Reset failed.';
      setUploadError(msg);
      addToast(msg, 'error');
    } finally {
      setIsResetting(false);
      setIsUploading(false);
    }
  };

  const handleSendMessage = async (question) => {
    if (!apiKey.trim()) {
      addToast('Please enter your OpenRouter API key before chatting.', 'info');
      setIsSettingsOpen(true);
      return;
    }

    const userMessage = {
      role: 'user',
      content: question,
      timestamp: formatNowTime(),
    };
    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    const sessionId = syncMessagesToSession(nextMessages);
    setPendingQuestion(question);
    setIsThinking(true);

    try {
      const chatHistory = messages.map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const data = await apiSendChat({
        question,
        chatHistory,
        apiKey,
        model: selectedModel,
        responseStyle,
      });

      const citedSources = data.sources || [];
      setActiveSources(citedSources);
      if (data.telemetry) {
        setInspectedTelemetry(data.telemetry);
        const t = data.telemetry.tokens || {};
        setSessionTotals((prev) => ({
          input_tokens: prev.input_tokens + (t.input_tokens || 0),
          output_tokens: prev.output_tokens + (t.output_tokens || 0),
          total_tokens: prev.total_tokens + (t.total_tokens || 0),
        }));
      }
      const completedMessages = [
        ...nextMessages,
        {
          role: 'assistant',
          content: data.answer || 'No answer returned.',
          sources: citedSources,
          telemetry: data.telemetry || null,
          timestamp: formatNowTime(),
        },
      ];
      setMessages(completedMessages);
      syncMessagesToSession(completedMessages, sessionId);
    } catch (err) {
      if (err.status === 401) {
        setIsSettingsOpen(true);
      }
      const msg = err.message || 'Could not reach backend server.';
      addToast(msg, 'error');
      const erroredMessages = [
        ...nextMessages,
        {
          role: 'assistant',
          content: `**Error:** ${msg}`,
          sources: [],
          timestamp: formatNowTime(),
        },
      ];
      setMessages(erroredMessages);
      syncMessagesToSession(erroredMessages, sessionId);
    } finally {
      setIsThinking(false);
    }
  };

  const navItems = [
    { id: 'chat', label: 'Chat', icon: MessageSquare },
    { id: 'sources', label: 'Sources', icon: FolderOpen, badge: sourcesList.length },
    { id: 'xray', label: 'X-Ray', icon: Activity, center: true },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="relative h-[100dvh] w-screen overflow-hidden bg-[#09090D] text-[#F5F5F7]">
      {/* Interactive 3D Floating Document & Data Galaxy Background */}
      <Suspense fallback={null}>
        <DataGalaxy3D
          sourcesList={sourcesList}
          activeSources={activeSources}
          hoveredSource={hoveredSource}
          isThinking={isThinking}
          isResetting={isResetting}
        />
      </Suspense>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        apiKey={apiKey}
        onSaveApiKey={handleSaveApiKey}
        models={models}
        isLoadingModels={isLoadingModels}
        onRefreshModels={fetchModels}
        selectedModel={selectedModel}
        onSelectModel={handleSelectModel}
      />

      {/* Main Responsive Shell */}
      <div className="pointer-events-none relative z-10 h-full w-full p-2 sm:p-3 md:p-4 flex flex-col md:flex-row gap-2 md:gap-4">
        {/* Desktop Left Navigation Sidebar (5 Sections) */}
        <aside className="pointer-events-auto hidden md:flex flex-col w-56 lg:w-60 shrink-0 p-3.5 rounded-2xl bg-[#14141B]/90 backdrop-blur-xl border border-[#2B2B36] shadow-2xl justify-between">
          <div className="space-y-5">
            <div className="flex items-center gap-2.5 px-2 pt-1">
              <AuraLogo className="w-7 h-7 shrink-0" />
              <div>
                <p className="text-sm font-bold tracking-wider text-[#F5F5F7]">
                  AURA RAG
                </p>
                <p className="text-[10px] text-[#92929F] tracking-wider">
                  RAG &bull; Observe &bull; Understand
                </p>
              </div>
            </div>

            <nav className="space-y-1" aria-label="Desktop navigation">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveSection(item.id);
                      if (item.id === 'xray') setIsInspectorOpen(true);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-all cursor-pointer ${active
                        ? 'bg-[#F5B82E]/15 border border-[#F5B82E]/50 text-[#F5B82E]'
                        : 'text-[#92929F] hover:text-[#F5F5F7] hover:bg-[#1C1C25] border border-transparent'
                      }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </span>
                    {item.badge > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-[#1C1C25] border border-[#2B2B36] text-[#F5F5F7]">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Normal vs Developer Mode Card */}
          <div className="p-3 rounded-xl bg-[#1C1C25] border border-[#2B2B36] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-[#F5F5F7]">
                {developerMode ? 'Developer Mode' : 'Normal Mode'}
              </span>
              <span
                className={`w-2 h-2 rounded-full ${developerMode ? 'bg-[#00D6A0]' : 'bg-[#F5B82E]'
                  }`}
              />
            </div>
            <button
              type="button"
              onClick={toggleDeveloperMode}
              className="w-full py-1.5 rounded-lg bg-[#14141B] hover:border-[#F5B82E]/50 border border-[#2B2B36] text-[11px] text-[#92929F] hover:text-[#F5F5F7] transition-colors cursor-pointer"
            >
              Switch to {developerMode ? 'Normal' : 'Developer'}
            </button>
          </div>
        </aside>

        {/* Central Workspace */}
        <div className="pointer-events-auto flex-1 min-h-0 min-w-0 h-full">
          {activeSection === 'chat' && (
            <ChatPanel
              messages={messages}
              isThinking={isThinking}
              onSendMessage={handleSendMessage}
              onUploadFiles={handleUploadFiles}
              isUploading={isUploading}
              selectedModelInfo={selectedModelInfo}
              selectedModel={selectedModel}
              hasApiKey={Boolean(apiKey.trim())}
              onOpenSettings={() => setIsSettingsOpen(true)}
              responseStyle={responseStyle}
              onChangeResponseStyle={setResponseStyle}
              developerMode={developerMode}
              onToggleDeveloperMode={toggleDeveloperMode}
              isInspectorOpen={isInspectorOpen}
              onToggleInspector={() => setIsInspectorOpen((prev) => !prev)}
              onInspectMessage={(telemetry) => {
                setInspectedTelemetry(telemetry);
                setIsInspectorOpen(true);
                if (window.innerWidth < 768) {
                  setActiveSection('xray');
                }
              }}
              chatSessions={chatSessions}
              activeSessionId={activeSessionId}
              onNewChat={handleNewChat}
              onSelectSession={handleSelectSession}
              onDeleteSession={handleDeleteSession}
            />
          )}

          {activeSection === 'sources' && (
            <KnowledgeSidebar
              sourcesList={sourcesList}
              activeSources={activeSources}
              onUploadFiles={handleUploadFiles}
              onUploadUrl={handleUploadUrl}
              onReset={handleReset}
              onRemoveLocalSource={handleRemoveLocalSource}
              isUploading={isUploading}
              uploadError={uploadError}
              chatSessions={chatSessions}
              activeSessionId={activeSessionId}
              onNewChat={handleNewChat}
              onSelectSession={handleSelectSession}
              onDeleteSession={handleDeleteSession}
              activeTab={sourcesSubTab}
              onTabChange={setSourcesSubTab}
            />
          )}

          {activeSection === 'xray' && (
            <RagInspectorDrawer
              isOpen={true}
              onClose={() => setActiveSection('chat')}
              telemetry={inspectedTelemetry}
              sessionTotals={sessionTotals}
              isThinking={isThinking}
              pendingQuestion={pendingQuestion}
              selectedModel={selectedModel}
              selectedModelInfo={selectedModelInfo}
              onHoverSource={setHoveredSource}
            />
          )}

          {activeSection === 'analytics' && (
            <AnalyticsScreen
              chatSessions={chatSessions}
              sourcesList={sourcesList}
            />
          )}

          {activeSection === 'settings' && (
            <SettingsScreen
              apiKey={apiKey}
              onSaveApiKey={handleSaveApiKey}
              models={models}
              isLoadingModels={isLoadingModels}
              onRefreshModels={fetchModels}
              selectedModel={selectedModel}
              onSelectModel={handleSelectModel}
              responseStyle={responseStyle}
              onChangeResponseStyle={setResponseStyle}
              developerMode={developerMode}
              onToggleDeveloperMode={toggleDeveloperMode}
            />
          )}
        </div>

        {/* Desktop Right-Side X-Ray Inspector Panel (when on Chat in Developer Mode) */}
        {developerMode && isInspectorOpen && activeSection === 'chat' && (
          <div className="pointer-events-auto hidden lg:block w-96 h-full shrink-0">
            <RagInspectorDrawer
              isOpen={true}
              onClose={() => setIsInspectorOpen(false)}
              telemetry={inspectedTelemetry}
              sessionTotals={sessionTotals}
              isThinking={isThinking}
              pendingQuestion={pendingQuestion}
              selectedModel={selectedModel}
              selectedModelInfo={selectedModelInfo}
              onHoverSource={setHoveredSource}
            />
          </div>
        )}

        {/* Mobile Fixed 5-Section Bottom Navigation Bar (matches Reference Image 1) */}
        <nav
          className="pointer-events-auto md:hidden shrink-0 flex items-center justify-around gap-1 px-2 py-1.5 pb-[max(0.45rem,env(safe-area-inset-bottom))] rounded-2xl bg-[#14141B]/95 backdrop-blur-xl border border-[#2B2B36] shadow-2xl"
          aria-label="Mobile navigation"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            if (item.center) {
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveSection(item.id)}
                  className={`relative -mt-4 w-12 h-12 rounded-2xl flex items-center justify-center border shadow-lg transition-all cursor-pointer ${active
                      ? 'bg-[#F5B82E] border-[#FFD166] text-[#09090D]'
                      : 'bg-[#1C1C25] border-[#F5B82E]/50 text-[#F5B82E]'
                    }`}
                  aria-label="X-Ray Inspector"
                  title="X-Ray Inspector"
                >
                  <AuraLogo className="w-6 h-6" />
                </button>
              );
            }
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSection(item.id)}
                className={`relative flex-1 flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[10px] font-medium transition-colors cursor-pointer ${active ? 'text-[#F5B82E]' : 'text-[#92929F]'
                  }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
                {item.badge > 0 && (
                  <span className="absolute top-0.5 right-3 px-1 rounded-full text-[9px] bg-[#00D6A0] text-[#09090D] font-bold">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
