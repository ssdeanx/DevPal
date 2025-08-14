import React from 'react';

interface TextAreaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
}

export const TextArea: React.FC<TextAreaProps> = ({ label, id, ...props }) => (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-zinc-400 mb-1">{label}</label>
      <textarea
        id={id}
        className="w-full h-40 bg-zinc-900 border border-zinc-700 rounded-md px-3 py-2 text-zinc-200 focus:ring-emerald-500 focus:border-emerald-500 transition dark-scrollbar"
        {...props}
      />
    </div>
);
