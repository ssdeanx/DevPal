
export enum View {
  CHAT = 'Chat',
  RULES = 'Rules Generator',
  WORKFLOW = 'Workflow Generator',
  HISTORY = 'History',
  SETTINGS = 'Settings',
}

export enum Agent {
  ORCHESTRATOR = 'Orchestrator',
  PLANNER = 'Planner',
  RESEARCHER = 'Researcher',
  GENERATOR = 'Generator',
  REFINER = 'Refiner',
  SUPERVISOR = 'Supervisor',
  SUMMARIZER = 'Summarizer',
}

export const ALL_AGENTS: Agent[] = Object.values(Agent);

export enum AgentStatus {
  IDLE = 'Idle',
  THINKING = 'Thinking...',
  ORCHESTRATING = 'Orchestrator is planning...',
  PLANNING = 'Planner is creating a strategy...',
  RESEARCHING = 'Researcher is analyzing...',
  GENERATING = 'Generator is crafting...',
  REFINING = 'Refiner is debugging...',
  SUPERVISING = 'Supervisor is reviewing...',
  REVISING = 'Revising based on feedback...',
  SUMMARIZING = 'Updating knowledge base...',
  COMPLETE = 'Complete',
  ERROR = 'Error',
}

export interface RepoFileData {
  repoName: string;
  defaultBranch: string;
  tree: string[];
  files: Map<string, string>;
  warnings: string;
}

export interface GenerationHistoryItem {
  id: string;
  type: View;
  prompt: string;
  repoName: string;
  result: string;
  timestamp: string;
}

export interface GeminiSettings {
  model: 'gemini-2.5-flash';
  temperature: number;
  topP: number;
  topK: number;
  maxOutputTokens: number;
  thinkingBudget?: number;
  includeThoughts?: boolean;
}

export type AgentSettings = Record<Agent, GeminiSettings>;

export interface ChatMessage {
    role: 'user' | 'model';
    text: string;
}

export interface ToastMessage {
    id: number;
    message: string;
    type: 'success' | 'error' | 'info';
}
