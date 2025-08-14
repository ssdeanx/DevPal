import React from 'react';

interface SliderProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  value: number;
}

export const Slider: React.FC<SliderProps> = ({ label, value, ...props }) => (
  <div>
    <label className="block text-sm font-medium text-zinc-400 mb-1">{label} <span className="text-emerald-400 font-mono">{value}</span></label>
    <input
      type="range"
      value={value}
      className="w-full h-2 bg-zinc-700 rounded-lg appearance-none cursor-pointer"
      {...props}
    />
  </div>
);
