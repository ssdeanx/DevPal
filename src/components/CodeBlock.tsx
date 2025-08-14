import React, { useState } from 'react';

interface CodeBlockProps {
  code: string;
  language?: string;
}

export const CodeBlock: React.FC<CodeBlockProps> = ({ code, language }) => {
    const [copied, setCopied] = useState(false);

    const handleCopy = () => {
        navigator.clipboard.writeText(code);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="bg-zinc-950 rounded-lg my-4 relative border border-zinc-700/50">
            <div className="flex justify-between items-center px-4 py-2 bg-zinc-800/50 rounded-t-lg">
                <span className="text-xs font-sans text-zinc-400">{language || 'code'}</span>
                <button onClick={handleCopy} className="text-xs text-zinc-400 hover:text-white transition-colors flex items-center gap-1.5 px-2 py-1 rounded-md hover:bg-zinc-700">
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>
                    {copied ? 'Copied!' : 'Copy'}
                </button>
            </div>
            <pre className="p-4 text-sm overflow-x-auto dark-scrollbar">
                <code className={`language-${language}`}>{code}</code>
            </pre>
        </div>
    );
};
