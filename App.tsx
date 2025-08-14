
import React, { useState, useCallback, FC } from 'react';
import { useBoundStore } from './src/store';
import { View, RepoFileData } from './src/types';
import { Button, Input, Card, Spinner, Toast } from './src/components';
import { ICONS } from './src/icons';
import { SettingsView } from './src/views/SettingsView';
import { HistoryView } from './src/views/HistoryView';
import { GeneratorView } from './src/views/GeneratorView';
import { ChatView } from './src/views/ChatView';
import { fetchRepoContents } from './src/services/githubService';

const Sidebar: FC<{ currentView: View; onNavigate: (view: View) => void }> = ({ currentView, onNavigate }) => {
    return (
        <aside className="w-64 bg-zinc-900 p-4 flex flex-col border-r border-zinc-800">
            <div className="flex items-center gap-3 p-4 mb-6">
                <ICONS.Agent className="w-8 h-8 text-emerald-400" />
                <h1 className="text-xl font-bold text-white">DevPal</h1>
            </div>
            <nav className="flex flex-col space-y-2">
                {Object.values(View).map(view => {
                    const Icon = ICONS[view];
                    const isActive = currentView === view;
                    return (
                        <button
                            key={view}
                            onClick={() => onNavigate(view)}
                            className={`flex items-center gap-3 px-4 py-2.5 rounded-md text-sm font-medium transition-colors ${
                                isActive ? 'bg-emerald-600/10 text-emerald-300' : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
                            }`}
                        >
                            <Icon className="w-5 h-5" />
                            <span>{view}</span>
                        </button>
                    );
                })}
            </nav>
        </aside>
    );
};

const RepoInputSection: FC = () => {
    const { githubApiKey, repoFileData, setRepoFileData, setAgentError, clearChatHistory, setToast } = useBoundStore();
    const [repoUrl, setRepoUrl] = useState('');
    const [isFetching, setIsFetching] = useState(false);
    const [fetchError, setFetchError] = useState<string | null>(null);

    const handleFetch = async () => {
        if (!repoUrl) {
            setFetchError("Please enter a GitHub repository URL.");
            return;
        }
        setIsFetching(true);
        setFetchError(null);
        setRepoFileData(null);
        setAgentError(null);
        clearChatHistory();

        try {
            const data = await fetchRepoContents(repoUrl, githubApiKey);
            setRepoFileData(data);
            setToast({ message: 'Repository analysis complete!', type: 'success' });
        } catch (error) {
            const message = error instanceof Error ? error.message : "An unknown error occurred.";
            setFetchError(message);
            setToast({ message, type: 'error' });
        } finally {
            setIsFetching(false);
        }
    };
    
    return (
        <div className="p-8 border-b border-zinc-800">
            <h1 className="text-3xl font-bold text-white mb-4">Repository Analysis</h1>
            <p className="text-zinc-400 mb-6">Enter a public GitHub repository URL to analyze its structure and content for the agents below.</p>
            <div className="flex gap-4 items-start">
                <div className="flex-grow">
                     <Input 
                        label="GitHub Repository URL"
                        id="repo-url"
                        placeholder="https://github.com/owner/repo"
                        value={repoUrl}
                        onChange={(e) => setRepoUrl(e.target.value)}
                        disabled={isFetching}
                     />
                </div>
                <div className="pt-7">
                    <Button onClick={handleFetch} disabled={isFetching || !repoUrl}>
                        {isFetching ? <span className="flex items-center gap-2"><Spinner /> Fetching...</span> : 'Fetch Repo'}
                    </Button>
                </div>
            </div>
            {fetchError && <p className="text-red-400 mt-2">{fetchError}</p>}
            {repoFileData && !isFetching && !fetchError && (
                 <Card className="mt-6 max-h-64 overflow-y-auto dark-scrollbar">
                    <h3 className="text-lg font-semibold text-white mb-2">Repository Context Loaded</h3>
                    <p className="text-sm text-zinc-400">
                        Successfully analyzed <span className="text-emerald-400 font-semibold">{repoFileData.files.size}</span> files from the <span className="text-emerald-400 font-semibold">{repoFileData.defaultBranch}</span> branch. The agents now have this context.
                    </p>
                    <pre className="text-xs text-zinc-500 whitespace-pre-wrap mt-2">{repoFileData.tree.join('\n')}</pre>
                </Card>
            )}
        </div>
    );
};

const App: FC = () => {
    const [view, setView] = useState<View>(View.RULES);
    const { clearGeneration, clearRepoContext, clearChatHistory, toast, clearToast } = useBoundStore();

    const handleNavigate = useCallback((newView: View) => {
        clearGeneration();
        
        const viewsThatKeepContext = [View.RULES, View.WORKFLOW, View.CHAT];
        if (!viewsThatKeepContext.includes(newView) && newView !== View.SETTINGS && newView !== View.HISTORY) {
            clearRepoContext();
        }

        if (view === View.CHAT && newView !== View.CHAT) {
            clearChatHistory();
        }

        setView(newView);
    }, [view, clearGeneration, clearRepoContext, clearChatHistory]);

    const renderView = () => {
        switch (view) {
            case View.SETTINGS:
                return <SettingsView />;
            case View.HISTORY:
                return <HistoryView />;
            case View.RULES:
                return <GeneratorView
                    view={View.RULES}
                    title="Rules Generator"
                    description="Generate coding standards, linting rules, or style guides based on the repository context."
                    promptPlaceholder="e.g., Generate ESLint rules for a React/TypeScript project"
                />;
            case View.WORKFLOW:
                return <GeneratorView 
                    view={View.WORKFLOW}
                    title="Workflow Generator"
                    description="Create CI/CD workflows (e.g., GitHub Actions) tailored to the project's stack and structure."
                    promptPlaceholder="e.g., Create a GitHub Actions workflow for a Node.js app"
                />;
            case View.CHAT:
                return <ChatView />;
            default:
                return <div className="p-8"><h1 className="text-3xl font-bold text-white">Welcome</h1><p>Select a tool from the sidebar to get started.</p></div>;
        }
    };
    
    const isContextualView = view === View.RULES || view === View.WORKFLOW || view === View.CHAT;

    return (
        <div className="flex h-screen bg-zinc-950 text-zinc-300">
            {toast && <Toast message={toast.message} type={toast.type} onDismiss={clearToast} />}
            <Sidebar currentView={view} onNavigate={handleNavigate} />
            <main className="flex-1 flex flex-col overflow-hidden">
                {isContextualView && <RepoInputSection />}
                <div className="flex-1 overflow-y-auto dark-scrollbar">
                  {renderView()}
                </div>
            </main>
        </div>
    );
};

export default App;
