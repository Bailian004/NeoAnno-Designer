import React, { useState, useMemo, useEffect } from 'react';
import { useAppState } from '../state/AppState';
import { useData } from '../src/context/DataContext';
import { PRODUCTION_CHAINS_FULL } from '../data/industryData';
import { GridCanvas } from './GridCanvas';
import { PlacedBuilding, GameConfig, BuildingDefinition } from '../types';
import { CELL_SIZE } from '../constants';

interface GridState {
  buildings: PlacedBuilding[];
  blockedCells: Set<string>;
  width: number;
  height: number;
  activeBuildingId: string | null;
  activeRotation: 0 | 90 | 180 | 270;
  selectedBuildingUid: string | null;
}

interface ChainTab {
  id: string;
  title: string;
  chainId: string;
  grid: GridState;
}

export const SolverView: React.FC = () => {
  const { selectedGame, manifest } = useAppState();
  const { model } = useData();
  const [solverMode, setSolverMode] = useState<'city' | 'industry'>('city');
  const [tabs, setTabs] = useState<ChainTab[]>([]);
  const [activeTabId, setActiveTabId] = useState<string | null>(null);
  const [showNewChainModal, setShowNewChainModal] = useState(false);
  const [toolMode, setToolMode] = useState<'build' | 'terrain'>('build');

  // --- DATA PREPARATION ---
  const gameConfig: GameConfig = useMemo(() => {
    if (!model) return { title: selectedGame || 'Anno 1800' as any, gridColor: '#334155', backgroundColor: '#0f172a', buildings: [] };

    // Map UiBuilding to BuildingDefinition
    const buildings: BuildingDefinition[] = model.ui.buildingsList.map(b => {
      // Find influence data
      const influence = model.influenceByBuilding.get(b.id)?.[0]; // Take first influence definition if multiple

      return {
        id: b.id,
        name: b.name,
        width: b.width || 1,
        height: b.height || 1,
        color: b.color || '#cccccc',
        icon: b.icon,
        category: b.category,
        influenceRadius: influence?.radius,
        influenceRange: influence?.roadDistance,
        // Default other fields if needed
      } as BuildingDefinition;
    });

    return {
      title: selectedGame || 'Anno 1800' as any,
      gridColor: '#334155',
      backgroundColor: '#0f172a',
      buildings,
      resources: Object.fromEntries(Array.from(model.goodsById.values()).map(g => [g.id, { name: g.name, icon: g.icon }]))
    };
  }, [model, selectedGame]);

  const nameToId = useMemo(() => {
    const map = new Map<string, string>();
    gameConfig.buildings.forEach(b => {
      map.set(b.name.toLowerCase(), b.id);
      // Also map ID to ID just in case
      map.set(b.id.toLowerCase(), b.id);
    });
    return map;
  }, [gameConfig]);

  if (!selectedGame) return (
    <div className="min-h-screen bg-[#0b0f19] pt-16 md:pt-20 px-3 md:px-6 pb-6 text-slate-300">
      Select a game to use the solver.
    </div>
  );

  const addTab = () => {
    setShowNewChainModal(true);
  };

  const confirmAddTab = (chainId: string) => {
    const chain = PRODUCTION_CHAINS_FULL[chainId];
    const id = Math.random().toString(36).slice(2,9);
    const title = chain ? chain.name : `Canvas ${tabs.length + 1}`;

    const newTab: ChainTab = {
      id,
      title,
      chainId,
      grid: {
        buildings: [],
        blockedCells: new Set(),
        width: 20,
        height: 20,
        activeBuildingId: null,
        activeRotation: 0,
        selectedBuildingUid: null
      }
    };

    setTabs(prev => [...prev, newTab]);
    setActiveTabId(id);
    setShowNewChainModal(false);
  };

  const removeTab = (id: string) => {
    setTabs(prev => prev.filter(t => t.id !== id));
    if (activeTabId === id) setActiveTabId(null);
  };

  const updateActiveTabGrid = (updater: (grid: GridState) => GridState) => {
    if (!activeTabId) return;
    setTabs(prev => prev.map(t => {
      if (t.id !== activeTabId) return t;
      return { ...t, grid: updater(t.grid) };
    }));
  };

  const getChainBuildings = (chainId: string): BuildingDefinition[] => {
    const chain = PRODUCTION_CHAINS_FULL[chainId];
    if (!chain) return [];

    const names = new Set<string>();
    // Add defaults
    names.add('Warehouse');
    names.add('Small Warehouse');
    names.add('Road');

    const traverse = (links: any[]) => {
      links.forEach(link => {
        names.add(link.buildingId);
        if (link.alternatives) link.alternatives.forEach((a: string) => names.add(a));
        if (link.inputs) traverse(link.inputs);
      });
    };

    if (chain.buildingId) names.add(chain.buildingId);
    if (chain.chain) traverse(chain.chain);

    const definitions: BuildingDefinition[] = [];
    names.forEach(name => {
      let id = nameToId.get(name.toLowerCase());

      // Fallback heuristics
      if (!id) {
          if (name.toLowerCase() === 'road' || name.toLowerCase() === 'street') {
             // Find generic road
             id = gameConfig.buildings.find(b => b.id === 'Street_1x1' || b.name.toLowerCase() === 'dirt road' || b.name.toLowerCase().includes('road'))?.id;
          } else if (name.toLowerCase().includes('warehouse')) {
             id = gameConfig.buildings.find(b => b.name.toLowerCase() === 'small warehouse' || b.name.toLowerCase().includes('warehouse'))?.id;
          }
      }

      if (id) {
        const def = gameConfig.buildings.find(b => b.id === id);
        if (def && !definitions.some(d => d.id === def.id)) {
            definitions.push(def);
        }
      }
    });

    // Sort: Roads first, then Warehouses, then others
    return definitions.sort((a, b) => {
        const isRoadA = a.name.toLowerCase().includes('road');
        const isRoadB = b.name.toLowerCase().includes('road');
        if (isRoadA && !isRoadB) return -1;
        if (!isRoadA && isRoadB) return 1;

        const isWhA = a.name.toLowerCase().includes('warehouse');
        const isWhB = b.name.toLowerCase().includes('warehouse');
        if (isWhA && !isWhB) return -1;
        if (!isWhA && isWhB) return 1;

        return a.name.localeCompare(b.name);
    });
  };

  const handlePlaceBuilding = (x: number, y: number) => {
    updateActiveTabGrid(grid => {
      const { activeBuildingId, activeRotation, buildings, blockedCells } = grid;
      if (!activeBuildingId) return grid;

      const def = gameConfig.buildings.find(b => b.id === activeBuildingId);
      if (!def) return grid;

      // Determine size based on rotation
      const isRotated = activeRotation === 90 || activeRotation === 270;
      const w = isRotated ? def.height : def.width;
      const h = isRotated ? def.width : def.height;

      // Check bounds
      if (x < 0 || y < 0 || x + w > grid.width || y + h > grid.height) return grid;

      // Check collision
      for (let bx = x; bx < x + w; bx++) {
        for (let by = y; by < y + h; by++) {
            const key = `${bx},${by}`;
            if (blockedCells.has(key)) return grid;

            // Check against existing buildings
            const collision = buildings.some(b => {
                const bDef = gameConfig.buildings.find(d => d.id === b.definitionId);
                if (!bDef) return false;
                const bRot = b.rotation === 90 || b.rotation === 270;
                const bw = bRot ? bDef.height : bDef.width;
                const bh = bRot ? bDef.width : bDef.height;
                return bx >= b.x && bx < b.x + bw && by >= b.y && by < b.y + bh;
            });
            if (collision) return grid;
        }
      }

      const newBuilding: PlacedBuilding = {
        uid: Math.random().toString(36).substr(2, 9),
        definitionId: activeBuildingId,
        x,
        y,
        rotation: activeRotation
      };

      return {
        ...grid,
        buildings: [...buildings, newBuilding]
      };
    });
  };

  const handleRemoveBuilding = (uid: string) => {
    updateActiveTabGrid(grid => ({
      ...grid,
      buildings: grid.buildings.filter(b => b.uid !== uid),
      selectedBuildingUid: grid.selectedBuildingUid === uid ? null : grid.selectedBuildingUid
    }));
  };

  const handleSelectBuilding = (uid: string | null) => {
    updateActiveTabGrid(grid => ({
      ...grid,
      selectedBuildingUid: uid
    }));
  };

  const handleToggleTerrain = (x: number, y: number) => {
    updateActiveTabGrid(grid => {
        const key = `${x},${y}`;
        const newBlocked = new Set(grid.blockedCells);
        if (newBlocked.has(key)) {
            newBlocked.delete(key);
        } else {
            // Check if there is a building there before blocking
            const hasBuilding = grid.buildings.some(b => {
                const bDef = gameConfig.buildings.find(d => d.id === b.definitionId);
                if (!bDef) return false;
                const bRot = b.rotation === 90 || b.rotation === 270;
                const bw = bRot ? bDef.height : bDef.width;
                const bh = bRot ? bDef.width : bDef.height;
                return x >= b.x && x < b.x + bw && y >= b.y && y < b.y + bh;
            });
            if (!hasBuilding) {
                newBlocked.add(key);
            }
        }
        return { ...grid, blockedCells: newBlocked };
    });
  };

  const handleRotate = () => {
      updateActiveTabGrid(grid => {
          const newRot = (grid.activeRotation + 90) % 360 as 0 | 90 | 180 | 270;
          return { ...grid, activeRotation: newRot };
      });
  };

  // Keyboard Shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!activeTabId) return;
      if (e.key.toLowerCase() === 'r') {
        handleRotate();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTabId]);

  return (
    <div className="min-h-screen bg-[#0b0f19] text-slate-100 pt-16 md:pt-20 pb-8 px-3 md:px-6">
      <div className="max-w-5xl mx-auto">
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
          <div className="bg-[#0f172a]/80 border border-white/10 rounded p-3 md:p-4">
            <div className="flex items-center gap-2 mb-2">
              <button onClick={addTab} className="px-3 py-1 rounded bg-amber-500 text-slate-900 text-[10px] md:text-xs font-bold">+ New Chain</button>
              <span className="text-[9px] md:text-[10px] text-slate-500 uppercase">Independent grid sizes per tab</span>
            </div>
            <div className="flex items-center gap-2 mb-3 overflow-x-auto custom-scrollbar">
              {tabs.map(t => (
                <div key={t.id} className={`px-3 py-1 rounded-full text-[10px] md:text-xs border ${activeTabId===t.id?'bg-emerald-500 text-slate-900 border-emerald-400':'bg-black/30 text-slate-300 border-white/10'}`}>
                  <button onClick={() => setActiveTabId(t.id)}>{t.title}</button>
                  <button className="ml-2" onClick={() => removeTab(t.id)}>×</button>
                </div>
              ))}
            </div>
            {tabs.length===0 && <p className="text-[10px] md:text-xs text-slate-500">Create tabs for each compatible chain. Incompatible options will be greyed out.</p>}

            {/* Active Tab Content */}
            {activeTabId && (
                (() => {
                    const activeTab = tabs.find(t => t.id === activeTabId);
                    if (!activeTab) return null;
                    const chainBuildings = getChainBuildings(activeTab.chainId);
                    const selectedDef = activeTab.grid.selectedBuildingUid ? gameConfig.buildings.find(b => activeTab.grid.buildings.find(pb => pb.uid === activeTab.grid.selectedBuildingUid)?.definitionId === b.id) : null;

                    return (
                        <div className="mt-4 flex flex-col md:flex-row gap-4 h-[600px]">
                             {/* Palette */}
                            <div className="w-full md:w-48 bg-black/20 p-2 rounded flex flex-col gap-2 overflow-y-auto custom-scrollbar border border-white/5">
                                <div className="text-[10px] uppercase font-bold text-slate-500 mb-1">Tools</div>
                                <div className="grid grid-cols-2 gap-2 mb-4">
                                     <button
                                        onClick={() => setToolMode('build')}
                                        className={`p-2 rounded text-xs font-bold transition-colors ${toolMode === 'build' ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/20' : 'bg-white/5 text-slate-400 hover:bg-white/10'}`}
                                     >Build</button>
                                     <button
                                        onClick={() => { setToolMode('terrain'); updateActiveTabGrid(g => ({...g, activeBuildingId: null})); }}
                                        className={`p-2 rounded text-xs font-bold transition-colors ${toolMode === 'terrain' ? 'bg-amber-500 text-slate-900 shadow-lg shadow-amber-500/20' : 'bg-white/5 text-slate-400 hover:bg-white/10'}`}
                                     >Terrain</button>
                                </div>

                                {toolMode === 'build' && (
                                    <>
                                        <div className="text-[10px] uppercase font-bold text-slate-500 mb-1">Buildings</div>
                                        <div className="grid grid-cols-2 gap-2">
                                            {chainBuildings.map(b => (
                                                <button
                                                    key={b.id}
                                                    onClick={() => updateActiveTabGrid(g => ({...g, activeBuildingId: b.id}))}
                                                    className={`p-2 rounded border flex flex-col items-center gap-2 transition-all ${activeTab.grid.activeBuildingId === b.id ? 'border-emerald-500 bg-emerald-500/20 shadow-lg shadow-emerald-500/10' : 'border-white/5 bg-white/5 hover:bg-white/10 hover:border-white/20'}`}
                                                    title={b.name}
                                                >
                                                    {b.icon ? <img src={b.icon} className="w-8 h-8 object-contain drop-shadow-md"/> : <div className="w-8 h-8 bg-slate-700 rounded"/>}
                                                    <span className="text-[9px] text-slate-300 truncate w-full text-center font-medium leading-tight">{b.name}</span>
                                                </button>
                                            ))}
                                        </div>
                                        <div className="mt-4">
                                            <button onClick={handleRotate} className="w-full p-2 bg-white/5 border border-white/10 hover:bg-white/10 rounded text-xs text-slate-300 font-bold transition-colors">
                                                Rotate (R): {activeTab.grid.activeRotation}°
                                            </button>
                                        </div>
                                    </>
                                )}

                                {selectedDef && (
                                    <div className="mt-auto pt-4 border-t border-white/10">
                                        <p className="text-[10px] text-slate-500 uppercase font-bold mb-2">Selection</p>
                                        <div className="flex items-center gap-2 mb-3">
                                            {selectedDef.icon && <img src={selectedDef.icon} className="w-8 h-8 object-contain"/>}
                                            <p className="text-xs text-emerald-400 font-bold leading-tight">{selectedDef.name}</p>
                                        </div>
                                        <button
                                            onClick={() => activeTab.grid.selectedBuildingUid && handleRemoveBuilding(activeTab.grid.selectedBuildingUid)}
                                            className="w-full py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 hover:border-red-500/40 rounded text-xs font-bold transition-colors"
                                        >Remove Building</button>
                                    </div>
                                )}
                            </div>

                            {/* Canvas Container */}
                            <div className="flex-1 bg-black/40 rounded border border-white/10 overflow-hidden relative shadow-inner">
                                <GridCanvas
                                    gameConfig={gameConfig}
                                    buildings={activeTab.grid.buildings}
                                    blockedCells={activeTab.grid.blockedCells}
                                    width={activeTab.grid.width}
                                    height={activeTab.grid.height}
                                    onPlaceBuilding={handlePlaceBuilding}
                                    onRemoveBuilding={handleRemoveBuilding}
                                    onSelectBuilding={handleSelectBuilding}
                                    onToggleTerrain={handleToggleTerrain}
                                    activeBuildingId={toolMode === 'build' ? activeTab.grid.activeBuildingId : null}
                                    activeRotation={activeTab.grid.activeRotation}
                                    selectedBuilding={activeTab.grid.buildings.find(b => b.uid === activeTab.grid.selectedBuildingUid) || null}
                                    terrainMode={toolMode === 'terrain'}
                                />
                            </div>
                        </div>
                    );
                })()
            )}

            {/* Chain Selection Modal */}
            {showNewChainModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in duration-200">
                    <div className="bg-[#0f172a] border border-white/10 rounded-xl w-full max-w-4xl max-h-[85vh] flex flex-col shadow-2xl ring-1 ring-white/10">
                        <div className="p-5 border-b border-white/10 flex justify-between items-center bg-gradient-to-r from-slate-900 to-slate-800 rounded-t-xl">
                            <div>
                                <h3 className="text-xl font-bold text-white">Select Production Chain</h3>
                                <p className="text-xs text-slate-400 mt-1">Choose a production chain to design a layout for.</p>
                            </div>
                            <button onClick={() => setShowNewChainModal(false)} className="w-8 h-8 flex items-center justify-center rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-colors">×</button>
                        </div>
                        <div className="p-5 overflow-y-auto custom-scrollbar bg-slate-950/50">
                            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                                {Object.entries(PRODUCTION_CHAINS_FULL)
                                    .sort((a,b) => a[1].name.localeCompare(b[1].name))
                                    .map(([id, chain]) => (
                                    <button
                                        key={id}
                                        onClick={() => confirmAddTab(id)}
                                        className="p-4 bg-slate-900/50 hover:bg-emerald-900/10 border border-white/5 hover:border-emerald-500/30 rounded-xl flex flex-col items-center gap-3 text-center transition-all group hover:shadow-lg hover:shadow-emerald-900/10 hover:-translate-y-0.5"
                                    >
                                         <div className="relative">
                                             <div className="absolute inset-0 bg-emerald-500/20 blur-xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity" />
                                             {(() => {
                                                 const res = gameConfig.resources?.[id] || gameConfig.resources?.[chain.id];
                                                 return res?.icon ?
                                                    <img src={res.icon} className="w-12 h-12 object-contain relative z-10 drop-shadow-md group-hover:scale-110 transition-transform"/> :
                                                    <div className="w-12 h-12 rounded-full bg-slate-800 flex items-center justify-center text-xs text-slate-500 border border-white/5 relative z-10">?</div>;
                                             })()}
                                         </div>
                                         <div>
                                             <div className="text-sm font-bold text-slate-200 group-hover:text-emerald-400 transition-colors line-clamp-1">{chain.name}</div>
                                             <div className="text-[10px] text-slate-500 mt-1 flex items-center justify-center gap-2">
                                                 <span className={`px-1.5 py-0.5 rounded ${chain.tier === 'Basic' ? 'bg-slate-800 text-slate-400' : chain.tier === 'Mid' ? 'bg-blue-900/30 text-blue-400' : 'bg-purple-900/30 text-purple-400'}`}>{chain.tier}</span>
                                                 <span>{chain.outputPerMinute} t/m</span>
                                             </div>
                                         </div>
                                    </button>
                                ))}
                            </div>
                        </div>
                        <div className="p-4 border-t border-white/10 bg-slate-900/50 rounded-b-xl flex justify-end">
                            <button onClick={() => setShowNewChainModal(false)} className="px-4 py-2 text-xs font-bold text-slate-400 hover:text-white transition-colors">Cancel</button>
                        </div>
                    </div>
                </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
