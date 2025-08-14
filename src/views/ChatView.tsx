
import React, { FC, useState, useEffect, useRef } from 'react';
import { useBoundStore } from '../store';
import { runChat } from '../services/geminiService';
import { Card, Button, Input, Spinner } from '../components';
import { ICONS } from '../icons';
import { Agent } from '../types';

export const ChatView: FC = () => {
    const { 
        repoFileData, agentSettings, chatHistory, addChatMessage, 
    } = useBoundStore();
    const [message, setMessage] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const chatContainerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (chatContainerRef.current) {
            chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
        }
    }, [chatHistory]);

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!message.trim() || isLoading || !repoFileData) return;

        const userMessage = { role: 'user' as const, text: message };
        addChatMessage(userMessage);
        setMessage('');
        setIsLoading(true);
        
        try {
            // Use the "Researcher" settings for chat as a sensible default
            const responseText = await runChat(message, [...chatHistory, userMessage], repoFileData, agentSettings[Agent.RESEARCHER]);
            const modelMessage = { role: 'model' as const, text: responseText };
            addChatMessage(modelMessage);
        } catch (error) {
            const errorMessage = { role: 'model' as const, text: "Sorry, I encountered an error. Please try again." };
            addChatMessage(errorMessage);
            console.error(error);
        } finally {
            setIsLoading(false);
        }
    };

    if (!repoFileData) {
        return (
            <div className="p-8 h-full flex items-center justify-center">
                <Card className="text-center">
                    <p className="text-zinc-400">Please fetch a repository context above to start chatting.</p>
                </Card>
            </div>
        );
    }
    
    return (
        <div className="h-full flex flex-col p-8">
            <h1 className="text-3xl font-bold text-white mb-6 flex-shrink-0">Chat about {repoFileData.repoName}</h1>
            <div ref={chatContainerRef} className="flex-grow overflow-y-auto mb-4 space-y-6 pr-4 dark-scrollbar">
                {chatHistory.map((chat, index) => (
                    <div key={index} className={`flex items-start gap-4 ${chat.role === 'model' ? '' : 'justify-end'}`}>
                        {chat.role === 'model' && (
                            <div className="w-8 h-8 rounded-full bg-emerald-600/20 flex items-center justify-center flex-shrink-0">
                                <ICONS.Chat className="w-5 h-5 text-emerald-400" />
                            </div>
                        )}
                        <div className={`max-w-xl rounded-lg px-4 py-3 ${chat.role === 'model' ? 'bg-zinc-800' : 'bg-emerald-800 text-white'}`}>
                            <p className="whitespace-pre-wrap text-sm">{chat.text}</p>
                        </div>
                    </div>
                ))}
                 {isLoading && chatHistory.length > 0 && chatHistory[chatHistory.length-1].role === 'user' && (
                    <div className="flex items-start gap-4">
                        <div className="w-8 h-8 rounded-full bg-emerald-600/20 flex items-center justify-center flex-shrink-0">
                           <ICONS.Chat className="w-5 h-5 text-emerald-400" />
                        </div>
                        <div className="max-w-xl rounded-lg px-4 py-3 bg-zinc-800 flex items-center">
                           <Spinner className="w-4 h-4 mr-2" />
                           <span className="text-sm text-zinc-400">Thinking...</span>
                        </div>
                    </div>
                )}
            </div>
            <form onSubmit={handleSendMessage} className="flex-shrink-0 flex items-center gap-4 pt-4 border-t border-zinc-800">
                <div className="flex-grow">
                   <Input 
                        label=""
                        id="chat-input"
                        placeholder="Ask a question about the repository..."
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        disabled={isLoading}
                    />
                </div>
                <Button type="submit" disabled={isLoading || !message.trim()}>
                    {isLoading ? 'Sending...' : 'Send'}
                </Button>
            </form>
        </div>
    );
};
