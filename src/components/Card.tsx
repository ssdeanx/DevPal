import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
}

export const Card: React.FC<CardProps> = ({ children, className }) => (
  <div className={`bg-zinc-900 border border-zinc-800 rounded-lg p-6 shadow-lg ${className}`}>
    {children}
  </div>
);
