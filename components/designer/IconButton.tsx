import React from 'react';

export const IconButton: React.FC<{onClick: () => void, icon: React.ReactNode, active?: boolean, title?: string, className?: string}> = ({onClick, icon, active, title, className=""}) => (
  <button
    onClick={onClick}
    title={title}
    onMouseDown={(e) => e.stopPropagation()}
    className={`p-2.5 rounded-lg transition-all duration-200 flex items-center justify-center relative overflow-hidden group ${active ? 'bg-amber-500 text-slate-900 shadow-[0_0_15px_rgba(245,158,11,0.4)]' : 'text-slate-400 hover:bg-white/10 hover:text-white'} ${className}`}
  >
    {active && <div className="absolute inset-0 bg-gradient-to-tr from-white/20 to-transparent pointer-events-none" />}
    {icon}
  </button>
);
