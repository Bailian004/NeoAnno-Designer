import React from 'react';

export const ProgressOverlay: React.FC<{progress: number, generation: number, maxGenerations: number, eta: number, onCancel: () => void}> = ({ progress, generation, maxGenerations, eta, onCancel }) => {
    const formatEta = (seconds: number) => {
        if (!seconds || seconds <= 0) return '...';
        if (seconds < 60) return `${Math.ceil(seconds)}s`;
        if (seconds < 3600) return `${Math.ceil(seconds / 60)}m`;
        return `${(seconds / 3600).toFixed(1)}h`;
    };

    return (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black/80 backdrop-blur-md">
            <div className="w-64 space-y-4 text-center">
                <div className="relative w-16 h-16 mx-auto">
                    <svg className="w-full h-full transform -rotate-90"><circle cx="32" cy="32" r="28" stroke="currentColor" strokeWidth="4" fill="transparent" className="text-slate-800" /><circle cx="32" cy="32" r="28" stroke="currentColor" strokeWidth="4" fill="transparent" strokeDasharray={175.9} strokeDashoffset={175.9 - (progress / 100) * 175.9} className="text-emerald-500 transition-all duration-300 ease-out" /></svg>
                    <div className="absolute inset-0 flex items-center justify-center font-black text-white text-sm">{Math.round(progress)}%</div>
                </div>
                <div>
                    <h3 className="text-emerald-400 font-bold uppercase tracking-widest animate-pulse">Evolving Layout</h3>
                    <p className="text-slate-500 text-xs mt-1">Generation {generation} / {maxGenerations}</p>
                </div>
                <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden mb-2">
                    <div className="h-full bg-gradient-to-r from-amber-600 to-amber-400 transition-all duration-300 ease-out" style={{ width: `${progress}%` }} />
                </div>
                <div className="flex justify-between w-full text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-4">
                    <span>Optimization Phase</span>
                    <span>~{formatEta(eta)} Remaining</span>
                </div>
                <button onClick={onCancel} className="px-6 py-2 rounded-full border border-red-500/50 text-red-400 text-xs font-bold hover:bg-red-500/10 transition-colors">ABORT</button>
            </div>
        </div>
    );
};
