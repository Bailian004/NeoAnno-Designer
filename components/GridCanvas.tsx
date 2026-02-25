import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { PlacedBuilding, GameConfig, BuildingDefinition } from '../types';
import { CELL_SIZE } from '../constants';
import {
  drawGrid,
  drawRoads,
  drawBuildings,
  drawBlockedTerrain,
  drawInfluenceOverlay,
  drawInteractionOverlay
} from './GridCanvasRenderer';

interface GridCanvasProps {
  gameConfig: GameConfig;
  buildings: PlacedBuilding[];
  blockedCells: Set<string>; 
  width: number;
  height: number;
  onPlaceBuilding: (x: number, y: number) => void;
  onRemoveBuilding: (uid: string) => void;
  onSelectBuilding: (uid: string | null) => void;
  onToggleTerrain?: (x: number, y: number) => void;
  activeBuildingId: string | null;
  activeRotation: number;
  selectedBuilding: PlacedBuilding | null;
  readOnly?: boolean;
  terrainMode?: boolean;
  showAllRadii?: boolean;
}

const isRoad = (def: BuildingDefinition) => def.id === 'Street_1x1' || def.name.toLowerCase().includes('road');

export const GridCanvas: React.FC<GridCanvasProps> = ({
  gameConfig,
  buildings,
  blockedCells,
  width,
  height,
  onPlaceBuilding,
  onRemoveBuilding,
  onSelectBuilding,
  onToggleTerrain,
  activeBuildingId,
  activeRotation,
  selectedBuilding,
  readOnly = false,
  terrainMode = false,
  showAllRadii = false
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const reachabilityCacheRef = useRef<Map<string, { signature: string, results: {x: number, y: number, dist: number}[] }>>(new Map());
  const [scale, setScale] = useState(0.8);
  const [offset, setOffset] = useState({ x: 100, y: 100 });
  
  // Interaction State
  const [isDragging, setIsDragging] = useState(false);
  const [lastPos, setLastPos] = useState({ x: 0, y: 0 });
  const [hoverPos, setHoverPos] = useState({ x: -1, y: -1 });

  // Touch State
  const [touchStartDist, setTouchStartDist] = useState<number | null>(null);
  const [startPinchScale, setStartPinchScale] = useState<number>(1);
  const [hasTouchMoved, setHasTouchMoved] = useState(false);

  // Image Cache
  const [images, setImages] = useState<Record<string, HTMLImageElement>>({});

  // Road Cache
  const roadSet = useMemo(() => {
    const roads = new Set<string>();
    buildings.forEach(b => {
      const def = gameConfig.buildings.find(d => d.id === b.definitionId);
      if (def && isRoad(def)) roads.add(`${b.x},${b.y}`);
    });
    return roads;
  }, [buildings, gameConfig.buildings]);

  const roadSignature = useMemo(() => Array.from(roadSet).sort().join('|'), [roadSet]);

  useEffect(() => {
    reachabilityCacheRef.current.clear();
  }, [roadSignature]);

  useEffect(() => {
    const loadedImages: Record<string, HTMLImageElement> = {};
    gameConfig.buildings.forEach(b => {
      if (b.icon) {
        const img = new Image();
        img.src = b.icon;
        img.onerror = () => {
           if (img.src.includes('/icons/')) {
               const fileName = img.src.split('/').pop();
               if (fileName) {
                   img.src = `./${fileName}`;
               }
           }
        };
        loadedImages[b.id] = img; 
      }
    });
    setImages(loadedImages);
  }, [gameConfig]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const resizeHandler = () => {
      const dpr = window.devicePixelRatio || 1;
      const rect = container.getBoundingClientRect();
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
    };

    window.addEventListener('resize', resizeHandler);
    const observer = new ResizeObserver(resizeHandler);
    observer.observe(container);
    resizeHandler();

    return () => {
      window.removeEventListener('resize', resizeHandler);
      observer.disconnect();
    };
  }, []);

    // --- PATHFINDING FOR STREET DISTANCE ---
    const getReachableRoads = useCallback((startX: number, startY: number, range: number) => {
      const cacheKey = `${startX},${startY},${range}`;
      const cached = reachabilityCacheRef.current.get(cacheKey);
      if (cached && cached.signature === roadSignature) return cached.results;

      const queue: {x: number, y: number, dist: number}[] = [{ x: startX, y: startY, dist: 0 }];
      const visited = new Set<string>([`${startX},${startY}`]);
      const results: {x: number, y: number, dist: number}[] = [];

      while(queue.length > 0) {
        const {x, y, dist} = queue.shift()!;
        if (dist > range) continue;
        if (dist > 0 && roadSet.has(`${x},${y}`)) results.push({x, y, dist});

        const neighbors: [number, number][] = [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]];
        for(const [nx, ny] of neighbors) {
          const key = `${nx},${ny}`;
          if (!visited.has(key)) {
            if (roadSet.has(key) || dist === 0) {
              visited.add(key);
              queue.push({x: nx, y: ny, dist: dist + 1});
            }
          }
        }
      }

      reachabilityCacheRef.current.set(cacheKey, { signature: roadSignature, results });
      return results;
    }, [roadSet, roadSignature]);

  const render = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(1, 0, 0, 1, 0, 0); 

    // Reset canvas with background color first to avoid artifacts
    ctx.fillStyle = '#020617'; 
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    ctx.scale(dpr, dpr);
    ctx.translate(offset.x, offset.y);
    ctx.scale(scale, scale);

    drawGrid(ctx, width, height, scale, gameConfig);
    drawRoads(ctx, buildings, gameConfig);
    drawBuildings(ctx, buildings, gameConfig, images, selectedBuilding, scale);
    drawBlockedTerrain(ctx, blockedCells);
    drawInfluenceOverlay(ctx, buildings, gameConfig, selectedBuilding, showAllRadii, scale, getReachableRoads);
    drawInteractionOverlay(ctx, readOnly, activeBuildingId, hoverPos, gameConfig, activeRotation, terrainMode, blockedCells, scale);

  }, [width, height, offset, scale, gameConfig, buildings, blockedCells, activeBuildingId, activeRotation, hoverPos, readOnly, selectedBuilding, images, showAllRadii, terrainMode, getReachableRoads]);

  useEffect(() => {
    let frame: number;
    const loop = () => { render(); frame = requestAnimationFrame(loop); };
    loop();
    return () => cancelAnimationFrame(frame);
  }, [render]);

  const handleInteraction = (clientX: number, clientY: number) => {
    if (readOnly) return;
    const canvas = canvasRef.current;
    if(!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = (clientX - rect.left - offset.x) / scale;
    const my = (clientY - rect.top - offset.y) / scale;
    const gx = Math.floor(mx / CELL_SIZE);
    const gy = Math.floor(my / CELL_SIZE);
    if (terrainMode && onToggleTerrain) onToggleTerrain(gx, gy);
    else if (activeBuildingId) onPlaceBuilding(gx, gy);
    else {
        const clicked = buildings.find(b => {
          const def = gameConfig.buildings.find(d => d.id === b.definitionId)!;
          const isRotated = b.rotation === 90 || b.rotation === 270;
          const w = isRotated ? def.height : def.width;
          const h = isRotated ? def.width : def.height;
          return gx >= b.x && gx < b.x + w && gy >= b.y && gy < b.y + h;
        });
        onSelectBuilding(clicked ? clicked.uid : null);
    }
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button === 1 || e.button === 2 || (e.button === 0 && e.shiftKey)) { setIsDragging(true); setLastPos({ x: e.clientX, y: e.clientY }); e.preventDefault(); return; }
    if (e.button === 0) handleInteraction(e.clientX, e.clientY);
  };
  const handleMouseMove = (e: React.MouseEvent) => {
    const canvas = canvasRef.current;
    if(!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = (e.clientX - rect.left - offset.x) / scale;
    const my = (e.clientY - rect.top - offset.y) / scale;
    setHoverPos({ x: Math.floor(mx / CELL_SIZE), y: Math.floor(my / CELL_SIZE) });
    if (isDragging) { setOffset(prev => ({ x: prev.x + (e.clientX - lastPos.x), y: prev.y + (e.clientY - lastPos.y) })); setLastPos({ x: e.clientX, y: e.clientY }); }
  };
  const getTouchDist = (t1: React.Touch, t2: React.Touch) => { const dx = t1.clientX - t2.clientX; const dy = t1.clientY - t2.clientY; return Math.hypot(dx, dy); };
  const handleTouchStart = (e: React.TouchEvent) => { if (e.touches.length === 1) { setIsDragging(true); setHasTouchMoved(false); setLastPos({ x: e.touches[0].clientX, y: e.touches[0].clientY }); } else if (e.touches.length === 2) { const dist = getTouchDist(e.touches[0], e.touches[1]); setTouchStartDist(dist); setStartPinchScale(scale); } };
  const handleTouchMove = (e: React.TouchEvent) => { if (e.touches.length === 1 && isDragging) { const dx = e.touches[0].clientX - lastPos.x; const dy = e.touches[0].clientY - lastPos.y; if (!hasTouchMoved && Math.hypot(dx, dy) > 5) setHasTouchMoved(true); if (hasTouchMoved) { setOffset(prev => ({ x: prev.x + dx, y: prev.y + dy })); setLastPos({ x: e.touches[0].clientX, y: e.touches[0].clientY }); } } else if (e.touches.length === 2 && touchStartDist !== null) { setHasTouchMoved(true); const dist = getTouchDist(e.touches[0], e.touches[1]); const zoomFactor = dist / touchStartDist; const newScale = Math.min(Math.max(0.1, startPinchScale * zoomFactor), 5); setScale(newScale); } };
  const handleTouchEnd = (e: React.TouchEvent) => { if (!hasTouchMoved && isDragging && e.changedTouches.length > 0 && e.touches.length === 0) { const touch = e.changedTouches[0]; handleInteraction(touch.clientX, touch.clientY); } if (e.touches.length === 0) { setIsDragging(false); setTouchStartDist(null); setHasTouchMoved(false); } };

  return (
    <div ref={containerRef} className="w-full h-full bg-slate-950 relative overflow-hidden cursor-crosshair touch-none">
      <canvas ref={canvasRef} onMouseDown={handleMouseDown} onMouseMove={handleMouseMove} onMouseUp={() => setIsDragging(false)} onContextMenu={e => e.preventDefault()} onTouchStart={handleTouchStart} onTouchMove={handleTouchMove} onTouchEnd={handleTouchEnd} onWheel={(e) => { e.preventDefault(); const zoom = e.deltaY > 0 ? 0.9 : 1.1; setScale(s => Math.min(Math.max(0.1, s * zoom), 5)); }} className="block touch-none" />
      <div className="absolute bottom-4 right-4 bg-slate-900/80 backdrop-blur text-[10px] text-slate-400 p-2 rounded border border-slate-800 pointer-events-none">
        <p className="hidden md:block">Right Click / Shift+Click: Pan</p>
        <p className="md:hidden">1 Finger: Pan/Click, 2 Fingers: Zoom</p>
        <p>Zoom: {Math.round(scale * 100)}%</p>
      </div>
    </div>
  );
};