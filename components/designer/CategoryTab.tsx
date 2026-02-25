import React from 'react';

export const CategoryTab: React.FC<{label: string, active: boolean, onClick: () => void}> = ({ label, active, onClick }) => (
    <button
        onClick={onClick}
        className={`flex-1 py-3 text-[10px] uppercase font-black tracking-wider transition-all border-b-2 ${
            active
            ? 'border-amber-500 text-amber-500 bg-amber-500/5'
            : 'border-transparent text-slate-500 hover:text-slate-300 hover:bg-white/5'
        }`}
    >
        {label}
    </button>
);
