
import React, { useState, useEffect, FC } from 'react';

interface ToastProps {
  message: string;
  type?: 'success' | 'error' | 'info';
  duration?: number;
  onDismiss: () => void;
}

export const Toast: FC<ToastProps> = ({ message, type = 'info', duration = 4000, onDismiss }) => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (message) {
      setIsVisible(true);
      const timer = setTimeout(() => {
        setIsVisible(false);
        // Allow time for fade-out animation before calling onDismiss
        setTimeout(onDismiss, 300);
      }, duration);
      return () => clearTimeout(timer);
    }
  }, [message, duration, onDismiss]);

  const baseClasses = 'fixed bottom-5 right-5 flex items-center p-4 rounded-lg shadow-lg text-sm font-medium z-50 transition-all duration-300';
  
  const typeClasses = {
    success: 'bg-emerald-600/90 backdrop-blur-sm text-white border border-emerald-500',
    error: 'bg-red-600/90 backdrop-blur-sm text-white border border-red-500',
    info: 'bg-zinc-700/90 backdrop-blur-sm text-white border border-zinc-600',
  };

  const transformClasses = isVisible ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0';

  return (
    <div
      className={`${baseClasses} ${typeClasses[type]} ${transformClasses}`}
      role="alert"
    >
      <p>{message}</p>
      <button onClick={onDismiss} className="ml-4 -mr-2 p-1 rounded-full hover:bg-black/20 focus:outline-none">
        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
      </button>
    </div>
  );
};
