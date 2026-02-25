import React, { useState, useMemo } from 'react';
import { useAppState } from '../state/AppState';
import { GridCanvas } from './GridCanvas';
import { ANNO_GAMES } from '../data/annoData';
import { PlacedBuilding, Layout, GameConfig, AnnoTitle } from '../types';

interface ChainTab {
  id: string;
  title: string;
  layout: Layout;
}

export const SolverView: React.FC = () => {
  const { selectedGame, manifest } = useAppState();
  const [solverMode, setSolverMode] = useState<'city' | 'industry'>('city');
  const [tabs, setTabs] = useState<ChainTab[]>([]);
  const [activeTabId, setActiveTabId] = useState<string | null>(null);

  // Canvas State
  const [activeTool, setActiveTool] = useState<string | null>(null);
  const [rotation, setRotation] = useState<0 | 90 | 180 | 270>(0);
  const [terrainMode, setTerrainMode] = useState(false);
  const [selectedBuildingUid, setSelectedBuildingUid] = useState<string | null>(null);

  const activeTab = useMemo(() => tabs.find(t => t.id === activeTabId), [tabs, activeTabId]);
  const gameConfig = selectedGame ? ANNO_GAMES[selectedGame] : null;

  if (!selectedGame || !gameConfig) return (
    <div className="min-h-screen bg-[#0b0f19] pt-16 md:pt-20 px-3 md:px-6 pb-6 text-slate-300">
      Select a game to use the solver.
    </div>
  );

  const addTab = () => {
    const id = Math.random().toString(36).slice(2,9);
    const title = `Canvas ${tabs.length + 1}`;
    const initialLayout: Layout = {
      width: 24,
      height: 24,
      buildings: [],
      blockedCells: []
    };
    const tab = { id, title, layout: initialLayout };
    setTabs(prev => [...prev, tab]);
    setActiveTabId(id);
  };
  const removeTab = (id: string) => {
      setTabs(prev => prev.filter(t => t.id !== id));
      if (activeTabId === id) setActiveTabId(null);
  };

  const updateActiveTabLayout = (updater: (prev: Layout) => Layout) => {
      if (!activeTabId) return;
      setTabs(prev => prev.map(t => {
          if (t.id === activeTabId) {
              return { ...t, layout: updater(t.layout) };
          }
          return t;
      }));
  };

  const handlePlaceBuilding = (x: number, y: number) => {
      if (!activeTool || !activeTab) return;
      const def = gameConfig.buildings.find(d => d.id === activeTool);
      if (!def) return;

      const isRotated = rotation === 90 || rotation === 270;
      const w = isRotated ? def.height : def.width;
      const h = isRotated ? def.width : def.height;

      if (x < 0 || y < 0 || x + w > activeTab.layout.width || y + h > activeTab.layout.height) return;

      const collides = activeTab.layout.buildings.some(b => {
          const bd = gameConfig.buildings.find(d => d.id === b.definitionId)!;
          const isBRotated = b.rotation === 90 || b.rotation === 270;
          const bw = isBRotated ? bd.height : bd.width;
          const bh = isBRotated ? bd.width : bd.height;
          return !(x >= b.x + bw || x + w <= b.x || y >= b.y + bh || y + h <= b.y);
      });

      if (!collides) {
          updateActiveTabLayout(prev => ({
              ...prev,
              buildings: [...prev.buildings, { uid: Math.random().toString(36).slice(2,9), definitionId: activeTool, x, y, rotation }]
          }));
      }
  };

  const handleRemoveBuilding = (uid: string) => {
      updateActiveTabLayout(prev => ({ ...prev, buildings: prev.buildings.filter(b => b.uid !== uid) }));
      if (selectedBuildingUid === uid) setSelectedBuildingUid(null);
  };

  const handleToggleTerrain = (x: number, y: number) => {
      const key = `${x},${y}`;
      updateActiveTabLayout(prev => {
          const blocked = new Set(prev.blockedCells);
          if (blocked.has(key)) blocked.delete(key);
          else blocked.add(key);
          return { ...prev, blockedCells: Array.from(blocked) };
      });
  };

  const handleClearLayout = () => {
      if (confirm('Clear entire layout?')) {
          updateActiveTabLayout(prev => ({ ...prev, buildings: [], blockedCells: [] }));
      }
  };

  return (
    <div className="min-h-screen bg-[#0b0f19] text-slate-100 pt-16 md:pt-20 pb-8 px-3 md:px-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center gap-2 md:gap-3 mb-3 md:mb-4">
          <button onClick={() => setSolverMode('city')} className={`px-2.5 md:px-3 py-1 rounded text-[10px] md:text-xs font-bold uppercase ${solverMode==='city'?'bg-amber-500 text-slate-900':'bg-black/30 text-slate-300 border border-white/10'}`}>City Mode</button>
          <button onClick={() => setSolverMode('industry')} className={`px-2.5 md:px-3 py-1 rounded text-[10px] md:text-xs font-bold uppercase ${solverMode==='industry'?'bg-emerald-500 text-slate-900':'bg-black/30 text-slate-300 border border-white/10'}`}>Industrial Mode</button>
        </div>

        {solverMode === 'city' ? (
          <div className="bg-[#0f172a]/80 border border-white/10 rounded p-3 md:p-4">
            <h3 className="text-[10px] md:text-xs uppercase font-bold text-slate-400 mb-2">Preloaded Manifest</h3>
            {manifest ? (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {manifest.items.map(i => (
                  <div key={i.id} className="p-2 rounded bg-slate-800/50 border border-white/10"><div className="text-[10px] md:text-xs font-bold text-slate-200 truncate">{i.id}</div><div className="text-[9px] md:text-[10px] text-slate-500 uppercase">{i.count}</div></div>
                ))}
              </div>
            ) : (
              <p className="text-[10px] md:text-xs text-slate-500">No manifest loaded. Export from Calculator or add manually.</p>
            )}
            <div className="mt-3"><button className="px-3 py-1 rounded bg-blue-500 text-slate-900 text-[10px] md:text-xs font-bold">Run Solver</button></div>
          </div>
        ) : (
          <div className="bg-[#0f172a]/80 border border-white/10 rounded flex flex-col h-[600px] overflow-hidden relative">
            <div className="flex items-center gap-2 p-2 bg-black/20 border-b border-white/5">
              <button onClick={addTab} className="px-3 py-1 rounded bg-amber-500 text-slate-900 text-[10px] md:text-xs font-bold whitespace-nowrap">+ New Chain</button>
              <div className="flex items-center gap-2 overflow-x-auto custom-scrollbar flex-1">
                {tabs.map(t => (
                  <div key={t.id} className={`flex items-center gap-2 px-3 py-1 rounded-full text-[10px] md:text-xs border cursor-pointer whitespace-nowrap ${activeTabId===t.id?'bg-emerald-500 text-slate-900 border-emerald-400':'bg-black/30 text-slate-300 border-white/10 hover:bg-white/5'}`} onClick={() => setActiveTabId(t.id)}>
                    <span>{t.title}</span>
                    <button className="ml-1 hover:text-red-500" onClick={(e) => { e.stopPropagation(); removeTab(t.id); }}>×</button>
                  </div>
                ))}
              </div>
            </div>

            {activeTab ? (
                <div className="flex-1 flex flex-col md:flex-row relative">
                    {/* Toolbar */}
                    <div className="w-full md:w-64 bg-[#0f172a] border-b md:border-b-0 md:border-r border-white/10 flex flex-col p-3 gap-3 z-10">
                        <div className="space-y-1">
                            <label className="text-[9px] font-bold text-slate-500 uppercase">Tools</label>
                            <div className="flex gap-2">
                                <button onClick={() => { setActiveTool(null); setTerrainMode(false); }} className={`flex-1 py-1.5 rounded text-[10px] font-bold border ${!activeTool && !terrainMode ? 'bg-amber-500 text-slate-900 border-amber-500' : 'bg-slate-800 text-slate-400 border-white/10'}`}>Select</button>
                                <button onClick={() => { setTerrainMode(!terrainMode); if(!terrainMode) setActiveTool(null); }} className={`flex-1 py-1.5 rounded text-[10px] font-bold border ${terrainMode ? 'bg-red-500 text-white border-red-500' : 'bg-slate-800 text-slate-400 border-white/10'}`}>Block</button>
                            </div>
                        </div>

                        <div className="space-y-1 flex-1 min-h-0 flex flex-col">
                            <label className="text-[9px] font-bold text-slate-500 uppercase">Production Buildings</label>
                            <div className="flex-1 overflow-y-auto custom-scrollbar bg-black/20 rounded border border-white/5 p-1">
                                {gameConfig.buildings
                                    .filter(b => b.category === 'Production' || b.category === 'Public' || b.id === 'Street_1x1' || b.id.includes('Warehouse'))
                                    .sort((a,b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name))
                                    .map(b => (
                                    <button
                                        key={b.id}
                                        onClick={() => { setActiveTool(b.id); setTerrainMode(false); }}
                                        className={`w-full flex items-center gap-2 p-1.5 rounded text-left mb-1 border ${activeTool === b.id ? 'bg-amber-500/20 border-amber-500/50 text-amber-500' : 'border-transparent hover:bg-white/5 text-slate-400'}`}
                                    >
                                        <div className="w-2 h-2 rounded-full flex-shrink-0" style={{background: b.color}}></div>
                                        <span className="text-[10px] font-bold truncate">{b.name}</span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="space-y-2 pt-2 border-t border-white/10">
                            <button onClick={() => setRotation(r => (r + 90) % 360 as any)} className="w-full py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-bold rounded border border-white/10">Rotate ({rotation}°)</button>
                            <button onClick={handleClearLayout} className="w-full py-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 text-[10px] font-bold rounded border border-red-500/30">Clear Layout</button>
                        </div>
                    </div>

                    {/* Canvas Wrapper */}
                    <div className="flex-1 relative bg-slate-950 overflow-hidden">
                        <GridCanvas
                            gameConfig={gameConfig}
                            buildings={activeTab.layout.buildings}
                            blockedCells={new Set(activeTab.layout.blockedCells)}
                            width={activeTab.layout.width}
                            height={activeTab.layout.height}
                            onPlaceBuilding={handlePlaceBuilding}
                            onRemoveBuilding={handleRemoveBuilding}
                            onSelectBuilding={setSelectedBuildingUid}
                            onToggleTerrain={handleToggleTerrain}
                            activeBuildingId={activeTool}
                            activeRotation={rotation}
                            selectedBuilding={activeTab.layout.buildings.find(b => b.uid === selectedBuildingUid) || null}
                            readOnly={false}
                            terrainMode={terrainMode}
                            showAllRadii={false}
                        />
                    </div>
                </div>
            ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-slate-500 p-8 text-center">
                    <p className="text-xs mb-2">Create tabs for each compatible chain.</p>
                    <p className="text-[10px] opacity-60">Incompatible options will be greyed out.</p>
                </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
