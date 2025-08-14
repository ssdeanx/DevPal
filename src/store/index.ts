
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { 
    GenerationHistoryItem, AgentSettings, AgentStatus, View, ChatMessage, 
    Agent, ALL_AGENTS, RepoFileData, ToastMessage, GeminiSettings 
} from '../types';

const createDefaultAgentSettings = (): AgentSettings => {
    const baseSettings = {
        model: 'gemini-2.5-flash' as const,
        temperature: 0.5,
        topP: 0.95,
        topK: 64,
        maxOutputTokens: 8192,
        includeThoughts: true,
    };
    const settings: Partial<AgentSettings> = {};
    for (const agent of ALL_AGENTS) {
        settings[agent] = { ...baseSettings };
    }
    // Customize specific agents
    settings[Agent.RESEARCHER]!.temperature = 0.2;
    settings[Agent.RESEARCHER]!.thinkingBudget = 2048;
    settings[Agent.SUPERVISOR]!.temperature = 0.1; // Needs to be precise
    settings[Agent.PLANNER]!.temperature = 0.6;
    settings[Agent.GENERATOR]!.temperature = 0.7;
    settings[Agent.GENERATOR]!.thinkingBudget = 4096;
    settings[Agent.SUMMARIZER]!.temperature = 0.4;
    return settings as AgentSettings;
};

interface SettingsState {
  githubApiKey: string | null;
  agentSettings: AgentSettings;
  setGithubApiKey: (key: string | null) => void;
  setAgentSetting: (agent: Agent, settings: Partial<GeminiSettings>) => void;
}

interface HistoryState {
  history: GenerationHistoryItem[];
  addToHistory: (item: GenerationHistoryItem) => void;
  clearHistory: () => void;
}

interface AppState {
  repoFileData: RepoFileData | null;
  knowledgeBase: string;
  agentStatus: AgentStatus;
  activeAgent: Agent | null;
  agentThoughts: string | null;
  groundingSources: any[] | null;
  agentError: string | null;
  generationResult: string | null;
  chatHistory: ChatMessage[];
  toast: ToastMessage | null;

  setRepoFileData: (data: RepoFileData | null) => void;
  clearRepoContext: () => void;
  addToKnowledgeBase: (entry: string) => void;
  clearKnowledgeBase: () => void;
  setAgentStatus: (status: AgentStatus, agent?: Agent) => void;
  setAgentThoughts: (thoughts: string | null) => void;
  setGroundingSources: (sources: any[] | null) => void;
  setAgentError: (error: string | null) => void;
  setGenerationResult: (result: string | null) => void;
  clearGeneration: () => void;
  addChatMessage: (message: ChatMessage) => void;
  clearChatHistory: () => void;
  setToast: (toast: Omit<ToastMessage, 'id'> | null) => void;
  clearToast: () => void;
}

export const useBoundStore = create<SettingsState & HistoryState & AppState>()(
  persist(
    (set, get) => ({
      // Settings Slice
      githubApiKey: null,
      agentSettings: createDefaultAgentSettings(),
      setGithubApiKey: (key) => set({ githubApiKey: key }),
      setAgentSetting: (agent, newSettings) =>
        set((state) => ({
          agentSettings: {
            ...state.agentSettings,
            [agent]: { ...state.agentSettings[agent], ...newSettings },
          },
        })),

      // History Slice
      history: [],
      addToHistory: (item) => set((state) => ({ history: [item, ...state.history] })),
      clearHistory: () => set({ history: [] }),

      // App Slice (non-persisted part)
      repoFileData: null,
      knowledgeBase: '',
      agentStatus: AgentStatus.IDLE,
      activeAgent: null,
      agentThoughts: null,
      groundingSources: null,
      agentError: null,
      generationResult: null,
      chatHistory: [],
      toast: null,

      setRepoFileData: (data) => set({ repoFileData: data }),
      clearRepoContext: () => set({ repoFileData: null, chatHistory: [], knowledgeBase: '' }),
      addToKnowledgeBase: (entry) => set(state => ({ knowledgeBase: state.knowledgeBase + '\n\n---\n' + entry })),
      clearKnowledgeBase: () => set({ knowledgeBase: ''}),
      setAgentStatus: (status, agent) => set({ agentStatus: status, activeAgent: agent || null }),
      setAgentThoughts: (thoughts) => set({ agentThoughts: thoughts }),
      setGroundingSources: (sources) => set({ groundingSources: sources }),
      setAgentError: (error) => set({ agentError: error }),
      setGenerationResult: (result) => set({ generationResult: result }),
      clearGeneration: () => set({ 
          generationResult: null, 
          agentError: null, 
          agentStatus: AgentStatus.IDLE, 
          activeAgent: null, 
          agentThoughts: null,
          groundingSources: null,
      }),
      addChatMessage: (message) => set((state) => ({ chatHistory: [...state.chatHistory, message] })),
      clearChatHistory: () => set({ chatHistory: [] }),
      setToast: (toast) => {
        if (toast) {
            set({ toast: { ...toast, id: Date.now() } });
        }
      },
      clearToast: () => set({ toast: null }),
    }),
    {
      name: 'devpal-storage-v2', // new version to avoid conflicts
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        githubApiKey: state.githubApiKey,
        agentSettings: state.agentSettings,
        history: state.history,
      }),
    }
  )
);
