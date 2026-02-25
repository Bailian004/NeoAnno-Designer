import React from 'react';
import { Panel } from './Panel';

export interface GenerationConfig {
    id: 'sketch' | 'standard' | 'elite';
    name: string;
    description: string;
    popSize: number;
    generations: number;
    estTime: string;
}

export const GEN_OPTIONS: GenerationConfig[] = [
    {
        id: 'sketch',
        name: 'Rapid Sketch',
        description: 'Quickly visualize layout ideas. Good for small villages.',
        popSize: 20,
        generations: 25,
        estTime: '~5-10s'
    },
    {
        id: 'standard',
        name: 'Standard Blueprint',
        description: 'Balanced optimization. The default for most cities.',
        popSize: 40,
        generations: 50,
        estTime: '~30s'
    },
    {
        id: 'elite',
        name: 'Imperial Masterpiece',
        description: 'Brute-force optimization for massive metropolises.',
        popSize: 80,
        generations: 100,
        estTime: '~2m+'
    }
];

const getAlgorithmIcon = (id: string, isRec: boolean) => {
    const baseClass = `w-6 h-6 ${isRec ? 'text-black' : 'text-slate-400'}`;

    if (id === 'sketch') {
        return <svg className={baseClass} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>;
    } else if (id === 'standard') {
        return <svg className={baseClass} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>;
    } else {
        // elite
        return <svg className={baseClass} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12a9 9 0 11-18 0 9 9 0 0118 0m3.364 5.636l-.707-.707M9.663 7h4.673" /></svg>;
    }
};

export const GenerationOptionsModal: React.FC<{recommendedId: string, onSelect: (c: GenerationConfig) => void, onCancel: () => void}> = ({ recommendedId, onSelect, onCancel }) => (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
        <Panel className="w-full max-w-lg p-6 space-y-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="text-center space-y-1">
                <h2 className="text-2xl font-black text-white uppercase tracking-widest">Select Solver Algorithm</h2>
                <p className="text-slate-400 text-xs">Choose the complexity of the genetic evolution.</p>
            </div>
            <div className="grid gap-3">
                {GEN_OPTIONS.map(opt => {
                    const isRec = opt.id === recommendedId;
                    return (
                        <button key={opt.id} onClick={() => onSelect(opt)} className={`relative flex items-center p-4 rounded-xl border transition-all text-left group ${isRec ? 'bg-amber-500/10 border-amber-500 ring-1 ring-amber-500/50' : 'bg-slate-800/50 border-white/5 hover:bg-slate-800 hover:border-white/20'}`}>
                            <div className={`w-12 h-12 rounded-lg flex items-center justify-center mr-4 ${isRec ? 'bg-amber-500 text-black shadow-lg shadow-amber-500/20' : 'bg-slate-700 text-slate-400'}`}>
                                {getAlgorithmIcon(opt.id, isRec)}
                            </div>
                            <div className="flex-1">
                                <div className="flex items-center justify-between mb-1">
                                    <span className={`font-bold uppercase tracking-wider text-sm ${isRec ? 'text-amber-500' : 'text-slate-200'}`}>{opt.name}</span>
                                    <span className="text-[10px] font-mono text-slate-500 bg-black/30 px-2 py-1 rounded">{opt.estTime}</span>
                                </div>
                                <p className="text-xs text-slate-400 leading-relaxed">{opt.description}</p>
                            </div>
                            {isRec && <div className="absolute top-2 right-2 flex h-2 w-2"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span><span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span></div>}
                        </button>
                    );
                })}
            </div>
            <button onClick={onCancel} className="w-full py-3 rounded-lg text-xs font-bold text-slate-500 hover:text-white hover:bg-white/5 uppercase tracking-widest transition-colors">Cancel</button>
        </Panel>
    </div>
);
