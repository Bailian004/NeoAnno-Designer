import React from 'react';
import { GameConfig } from '../../types';

export const AnalysisView: React.FC<{title: string, score?: number, metrics: {efficiency: number, wastedSpace: number}, counts: Record<string, number>, config: GameConfig, emptyMessage: string}> = ({ title, score, metrics, counts, config, emptyMessage }) => {
    const totalBuildings = Object.values(counts).reduce((a: number, b: number) => a+b, 0);
    if (totalBuildings === 0) return <div className="flex-1 flex items-center justify-center text-slate-600 text-xs italic">{emptyMessage}</div>;
    return (
        <div className="flex-1 flex flex-col min-h-0">
            <div className="p-4 space-y-4 border-b border-white/5 bg-white/5">
                <div className="flex justify-between items-end mb-2">
                     <span className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest">{title}</span>
                     {score !== undefined && (
                         <div className="flex items-center gap-2">
                             <span className="text-3xl font-black text-white leading-none">{Math.floor(score)}</span>
                             <button
                                 className="text-slate-500 hover:text-white transition-colors"
                                 title="Fitness Score = (Completion × 500) + (Efficiency × 200) + (Compactness × 300)\n\nCompletion: % of requested buildings placed\nEfficiency: % of area filled\nCompactness: How tightly buildings are grouped"
                             >
                                 <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                 </svg>
                             </button>
                         </div>
                     )}
                </div>
                <div className="grid grid-cols-2 gap-3">
                    <div className="bg-black/40 p-2 rounded border border-white/5">
                        <div className="text-[10px] text-slate-500 uppercase font-bold mb-1">Efficiency</div>
                        <div className={`text-xl font-mono ${metrics.efficiency > 0.8 ? 'text-emerald-400' : 'text-amber-400'}`}>{(metrics.efficiency * 100).toFixed(1)}%</div>
                        <div className="w-full h-1.5 bg-black/40 rounded-full overflow-hidden mt-2">
                            <div className="h-full bg-emerald-500" style={{width: `${Math.min(100, metrics.efficiency * 100)}%`}}></div>
                        </div>
                    </div>
                    <div className="bg-black/40 p-2 rounded border border-white/5">
                        <div className="text-[10px] text-slate-500 uppercase font-bold mb-1">Used Area</div>
                        <div className="text-xl font-mono text-blue-400">{(100 - metrics.wastedSpace * 100).toFixed(1)}%</div>
                        <div className="w-full h-1.5 bg-black/40 rounded-full overflow-hidden mt-2">
                            <div className="h-full bg-blue-500" style={{width: `${Math.min(100, (1 - metrics.wastedSpace) * 100)}%`}}></div>
                        </div>
                    </div>
                </div>
            </div>
            <div className="flex-1 overflow-y-auto custom-scrollbar p-3">
                <table className="w-full text-xs text-left border-collapse">
                    <thead><tr><th className="py-2 text-slate-500 font-bold uppercase border-b border-white/10">Building</th><th className="py-2 text-right text-slate-500 font-bold uppercase border-b border-white/10">Qty</th></tr></thead>
                    <tbody>
                        {Object.entries(counts).sort((a: [string, number], b: [string, number]) => b[1] - a[1]).map(([id, count]) => {
                            const def = config.buildings.find(b => b.id === id);
                            if (!def || def.category === 'Decoration') return null;
                            return (
                                <tr key={id} className="group hover:bg-white/5 transition-colors">
                                    <td className="py-2 border-b border-white/5 flex items-center gap-2">
                                        <div className="w-2 h-2 rounded-full" style={{background: def?.color || '#666'}}/>
                                        <span className="text-slate-300 group-hover:text-white truncate max-w-[120px]">{def?.name || id}</span>
                                    </td>
                                    <td className="py-2 text-right border-b border-white/5 font-mono text-slate-400 group-hover:text-white">{count}</td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
};
