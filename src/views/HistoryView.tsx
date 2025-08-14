
import React, { FC } from 'react';
import { useBoundStore } from '../store';
import { Button, Card, CodeBlock } from '../components';

export const HistoryView: FC = () => {
    const { history, clearHistory } = useBoundStore();

    return (
        <div className="p-8">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-3xl font-bold text-white">Generation History</h1>
                <Button variant="danger" onClick={() => { if(confirm('Are you sure you want to clear all history?')) clearHistory()}} disabled={history.length === 0}>
                    Clear History
                </Button>
            </div>
            {history.length === 0 ? (
                <Card className="text-center">
                    <p className="text-zinc-400">No history yet. Analyze a repository and generate something!</p>
                </Card>
            ) : (
                <div className="space-y-4">
                    {history.map(item => (
                        <Card key={item.id}>
                            <div className="flex justify-between items-center">
                                <div>
                                    <h3 className="font-bold text-emerald-400">{item.type}</h3>
                                    <p className="text-xs text-zinc-400">Repo: {item.repoName}</p>
                                </div>
                                <p className="text-sm text-zinc-500">{new Date(item.timestamp).toLocaleString()}</p>
                            </div>
                            <p className="font-semibold mt-3">Prompt: <span className="font-normal text-zinc-300">{item.prompt}</span></p>
                            <details className="mt-3 bg-zinc-950/50 p-3 rounded-md">
                                <summary className="cursor-pointer text-sm text-zinc-400 hover:text-white">View Result</summary>
                                <CodeBlock code={item.result} />
                            </details>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    );
};
