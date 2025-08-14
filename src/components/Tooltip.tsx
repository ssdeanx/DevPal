
import React, { FC } from 'react';

interface TooltipProps {
  children: React.ReactNode;
  text: string;
  position?: 'top' | 'bottom' | 'left' | 'right';
}

export const Tooltip: FC<TooltipProps> = ({ children, text, position = 'top' }) => {
  return (
    <div className="relative group flex items-center">
      {children}
      <div
        className={`absolute ${getPositionClasses(position)} w-max max-w-xs
                   bg-zinc-800 text-white text-xs rounded py-1 px-2
                   opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none
                   shadow-lg border border-zinc-700`}
      >
        {text}
      </div>
    </div>
  );
};

const getPositionClasses = (position: string) => {
    switch (position) {
        case 'bottom': return 'top-full left-1/2 -translate-x-1/2 mt-2';
        case 'left': return 'top-1/2 right-full -translate-y-1/2 mr-2';
        case 'right': return 'top-1/2 left-full -translate-y-1/2 ml-2';
        case 'top':
        default:
            return 'bottom-full left-1/2 -translate-x-1/2 mb-2';
    }
}
