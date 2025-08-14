
import React, { FC, useState } from 'react';
import { useBoundStore } from '../store';
import { View, AgentStatus } from '../types';
import { runAgentWorkflow } from '../services/geminiService';
import { Button, Input, Card, CodeBlock, Spinner, Tooltip } from '../components';

export const GeneratorView: FC<GeneratorPageProps> = ({ view, title, description, promptPlaceholder }) => {
    const { 
        repoFileData, agentStatus, activeAgent, agentError, agentThoughts, groundingSources,
        generationResult, setGenerationResult, setAgentStatus, setAgentError, 
        clearGeneration, addToHistory, agentSettings, knowledgeBase, 
        addToKnowledgeBase, setAgentThoughts, setGroundingSources
    } = useBoundStore();
    const [prompt, setPrompt] = useState('');

    const handleGenerate = async () => {
        if (!repoFileData) {
            setAgentError("Please fetch a repository context before generating.");
            return;
        }
        if (!prompt) {
            setAgentError("Please provide a prompt or goal.");
            return;
        }
        clearGeneration();
        
        try {
            const result = await runAgentWorkflow(
                prompt, repoFileData, knowledgeBase, agentSettings, 
                (status, agent) => setAgentStatus(status, agent),
                setAgentThoughts,
                setGroundingSources,
                addToKnowledgeBase
            );

            setGenerationResult(result);
            if (result && !result.toLowerCase().startsWith("an error occurred")) {
                addToHistory({
                    id: crypto.randomUUID(),
                    type: view,
                    prompt,
                    repoName: repoFileData.repoName,
                    result,
                    timestamp: new Date().toISOString(),
                });
            } else {
                 setAgentError(result);
            }
        } catch (e: any) {
            setAgentError(e.message || "An unknown error occurred.");
            setAgentStatus(AgentStatus.ERROR);
        }
    };

    const isRunning = agentStatus !== AgentStatus.IDLE && agentStatus !== AgentStatus.COMPLETE && agentStatus !== AgentStatus.ERROR;

    return (
        <div className="p-8">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-6">
                    <div>
                        <h2 className="text-2xl font-bold text-white">{title}</h2>
                        <p className="text-zinc-400 mb-6">{description}</p>
                        <div className="space-y-6">
                            <Input 
                                id="generator-prompt"
                                label="Your Goal"
                                placeholder={promptPlaceholder}
                                value={prompt}
                                onChange={(e) => setPrompt(e.target.value)}
                                disabled={!repoFileData || isRunning}
                            />
                            <Button onClick={handleGenerate} disabled={!repoFileData || isRunning || !prompt}>
                                {isRunning ? (
                                    <span className="flex items-center gap-2">
                                        <Spinner />
                                        {activeAgent ? `${activeAgent}:` : ''} {agentStatus}
                                    </span>
                                ) : 'Generate'}
                            </Button>
                        </div>
                    </div>
                    
                    {agentError && <Card className="border-red-500/50"><p className="text-red-400">{agentError}</p></Card>}

                    {generationResult && (
                        <div>
                            <h3 className="text-xl font-bold text-white mb-2">Generated Output</h3>
                            <CodeBlock code={generationResult} language={view === View.WORKFLOW ? 'yaml' : 'json'} />
                        </div>
                    )}
                </div>
                <div className="lg:col-span-1 space-y-6">
                    <div>
                        <h3 className="text-lg font-bold text-white">Agent Thoughts</h3>
                        <p className="text-sm text-zinc-400 mb-4">See the AI's real-time reasoning process.</p>
                        <Card className="h-64 overflow-y-auto dark-scrollbar font-mono text-xs">
                            {agentThoughts ? (
                               <pre className="text-zinc-300 whitespace-pre-wrap">{agentThoughts}</pre>
                            ) : (
                                <p className="text-zinc-500">Waiting for agent activity...</p>
                            )}
                        </Card>
                    </div>
                     <div>
                        <h3 className="text-lg font-bold text-white">Session Knowledge Base</h3>
                        <p className="text-sm text-zinc-400 mb-4">The AI stores key learnings here for this session.</p>
                         <Card className="h-64 overflow-y-auto dark-scrollbar">
                            {knowledgeBase ? (
                               <pre className="text-xs text-zinc-300 whitespace-pre-wrap">{knowledgeBase}</pre>
                            ) : (
                                <p className="text-xs text-zinc-500">The knowledge base is empty. Generate something to populate it.</p>
                            )}
                        </Card>
                    </div>
                    {groundingSources && groundingSources.length > 0 && (
                        <div>
                            <h3 className="text-lg font-bold text-white">Researcher's Sources</h3>
                            <p className="text-sm text-zinc-400 mb-4">URLs used by the Researcher agent.</p>
                            <Card className="max-h-64 overflow-y-auto dark-scrollbar space-y-2">
                               {groundingSources.map((source: any, index: number) => (
                                   <a href={source.web.uri} target="_blank" rel="noopener noreferrer" key={index} className="block text-xs text-emerald-400 hover:underline truncate">
                                       {source.web.title || source.web.uri}
                                   </a>
                               ))}
                            </Card>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

interface GeneratorPageProps {
  view: View;
  title: string;
  description: string;
  promptPlaceholder: string;
}
