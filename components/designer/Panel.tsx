import React from 'react';

export const Panel: React.FC<{children: React.ReactNode, className?: string, onMouseDown?: (e: React.MouseEvent) => void}> = ({children, className="", onMouseDown}) => (
  <div
    onMouseDown={onMouseDown}
    className={`bg-[#0f172a]/90 backdrop-blur-xl border border-white/10 ring-1 ring-black/40 rounded-xl shadow-[0_8px_32px_rgba(0,0,0,0.5)] flex flex-col overflow-hidden transition-all duration-300 ${className}`}
  >
    {children}
  </div>
);
