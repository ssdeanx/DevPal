import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
}

export const Input: React.FC<InputProps> = ({ label, id, ...props }) => (
  <div>
    <label htmlFor={id} className="block text-sm font-medium text-zinc-400 mb-1">{label}</label>
    <input
      id={id}
      className="w-full bg-zinc-900 border border-zinc-700 rounded-md px-3 py-2 text-zinc-200 focus:ring-emerald-500 focus:border-emerald-500 transition disabled:bg-zinc-800 disabled:cursor-not-allowed"
      {...props}
    />
  </div>
);
