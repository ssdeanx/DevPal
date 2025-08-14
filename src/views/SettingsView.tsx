
import React, { FC, useState } from 'react';
import { useBoundStore } from '../store';
import { Button, Input, Slider, Card, Tooltip } from '../components';
import { Agent, ALL_AGENTS, GeminiSettings } from '../types';
import { ICONS } from '../icons';

const AgentSettingsForm: FC<{ agent: Agent }> = ({ agent }) => {
    const { agentSettings, setAgentSetting } = useBoundStore();
    const settings = agentSettings[agent];
    
    const handleSettingChange = (key: keyof GeminiSettings, value: any) => {
        setAgentSetting(agent, { [key]: value });
    };

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
                <Slider 
                    label="Temperature"
                    min="0" max="1" step="0.05"
                    value={settings.temperature}
                    onChange={(e) => handleSettingChange('temperature', parseFloat(e.target.value))}
                />
                <Slider 
                    label="Top-P"
                    min="0" max="1" step="0.05"
                    value={settings.topP}
                    onChange={(e) => handleSettingChange('topP', parseFloat(e.target.value))}
                />
                <Slider 
                    label="Top-K"
                    min="1" max="128" step="1"
                    value={settings.topK}
                    onChange={(e) => handleSettingChange('topK', parseInt(e.target.value, 10))}
                />
                <Input 
                    label="Max Output Tokens"
                    id={`max-tokens-${agent}`}
                    type="number"
                    step="256"
                    value={settings.maxOutputTokens}
                    onChange={(e) => handleSettingChange('maxOutputTokens', parseInt(e.target.value, 10))}
                />
            </div>
             <div className="flex items-start space-x-4">
                <div className="flex-1">
                    <Input 
                        label="Thinking Budget"
                        id={`thinking-budget-${agent}`}
                        type="number"
                        step="256"
                        value={settings.thinkingBudget || 0}
                        onChange={(e) => handleSettingChange('thinkingBudget', parseInt(e.target.value, 10) || undefined)}
                    />
                </div>
                 <div className="flex-1 pt-7">
                    <div className="flex items-center space-x-3">
                        <input
                            type="checkbox"
                            id={`include-thoughts-${agent}`}
                            checked={settings.includeThoughts || false}
                            onChange={(e) => handleSettingChange('includeThoughts', e.target.checked)}
                            className="h-4 w-4 rounded border-zinc-500 bg-zinc-800 text-emerald-600 focus:ring-emerald-600"
                        />
                        <label htmlFor={`include-thoughts-${agent}`} className="text-zinc-300">Include Thoughts</label>
                    </div>
                 </div>
            </div>
        </div>
    );
};

export const SettingsView: FC = () => {
    const { githubApiKey, setGithubApiKey, setToast } = useBoundStore();
    const [apiKey, setApiKey] = useState(githubApiKey || '');
    const [activeTab, setActiveTab] = useState<Agent>(Agent.ORCHESTRATOR);

    const handleSave = () => {
        setGithubApiKey(apiKey);
        setToast({ message: 'Settings saved!', type: 'success' });
    };

    return (
        <div className="p-8">
            <h1 className="text-3xl font-bold text-white mb-6">Settings</h1>
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                <div className="lg:col-span-1">
                    <h3 className="text-lg font-bold text-white mb-2">API Keys</h3>
                    <p className="text-zinc-400 text-sm mb-4">Provide a GitHub key for private repos or to avoid rate limits.</p>
                     <Input 
                        label="GitHub API Key (Optional)"
                        id="github-api-key"
                        type="password"
                        placeholder="ghp_..."
                        value={apiKey}
                        onChange={(e) => setApiKey(e.target.value)}
                    />
                    <div className="mt-6">
                       <Button onClick={handleSave} className="w-full">Save All Settings</Button>
                    </div>
                </div>
                <div className="lg:col-span-3">
                    <Card>
                        <h3 className="text-xl font-bold text-white mb-1">Agent Configurations</h3>
                        <p className="text-zinc-400 text-sm mb-6">Fine-tune the behavior of each individual AI agent in the workflow.</p>
                        
                        <div className="border-b border-zinc-700 mb-6">
                            <nav className="-mb-px flex space-x-4 overflow-x-auto">
                                {ALL_AGENTS.map((agent) => (
                                    <button
                                        key={agent}
                                        onClick={() => setActiveTab(agent)}
                                        className={`whitespace-nowrap py-3 px-1 border-b-2 font-medium text-sm transition-colors
                                            ${activeTab === agent 
                                                ? 'border-emerald-500 text-emerald-400' 
                                                : 'border-transparent text-zinc-400 hover:text-zinc-200 hover:border-zinc-500'}`}
                                    >
                                        {agent}
                                    </button>
                                ))}
                            </nav>
                        </div>
                        
                        <div>
                            <AgentSettingsForm agent={activeTab} />
                        </div>
                    </Card>
                </div>
            </div>
        </div>
    );
};
