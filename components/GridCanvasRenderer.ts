import { PlacedBuilding, GameConfig, BuildingDefinition } from '../types';
import { CELL_SIZE } from '../constants';

// Helper to lighten hex color (mix with white)
export const lightenColor = (hex: string, percent: number) => {
    // Strip hash
    const num = parseInt(hex.replace('#', ''), 16);
    // Bitwise split
    let r = (num >> 16) + Math.round(255 * (percent / 100));
    let g = (num >> 8 & 0x00FF) + Math.round(255 * (percent / 100));
    let b = (num & 0x0000FF) + Math.round(255 * (percent / 100));

    // Clamp
    r = Math.min(255, r);
    g = Math.min(255, g);
    b = Math.min(255, b);

    // Reassemble
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
};

export const drawGrid = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  scale: number,
  gameConfig: GameConfig
) => {
    const fullWidth = width * CELL_SIZE;
    const fullHeight = height * CELL_SIZE;

    // Board Area
    ctx.fillStyle = gameConfig.backgroundColor || '#0f172a';
    ctx.fillRect(0, 0, fullWidth, fullHeight);

    // Grid Lines
    ctx.beginPath();
    ctx.lineWidth = 1 / scale;
    for (let x = 0; x <= width; x++) {
      ctx.strokeStyle = x % 10 === 0 ? '#334155' : '#1e293b';
      ctx.moveTo(x * CELL_SIZE, 0);
      ctx.lineTo(x * CELL_SIZE, fullHeight);
    }
    for (let y = 0; y <= height; y++) {
      ctx.strokeStyle = y % 10 === 0 ? '#334155' : '#1e293b';
      ctx.moveTo(0, y * CELL_SIZE);
      ctx.lineTo(fullWidth, y * CELL_SIZE);
    }
    ctx.stroke();
};

export const drawRoads = (
  ctx: CanvasRenderingContext2D,
  buildings: PlacedBuilding[],
  gameConfig: GameConfig
) => {
    // Road Layer
    const roadDefId = gameConfig.buildings.find(d => d.name.toLowerCase().includes('road'))?.id;
    if (!roadDefId) return;

    buildings.filter(b => b.definitionId === roadDefId).forEach(r => {
      ctx.fillStyle = '#64748b';
      ctx.fillRect(r.x * CELL_SIZE, r.y * CELL_SIZE, CELL_SIZE, CELL_SIZE);
    });
};

export const drawBuildings = (
  ctx: CanvasRenderingContext2D,
  buildings: PlacedBuilding[],
  gameConfig: GameConfig,
  images: Record<string, HTMLImageElement>,
  selectedBuilding: PlacedBuilding | null,
  scale: number
) => {
    const roadDefId = gameConfig.buildings.find(d => d.name.toLowerCase().includes('road'))?.id;

    // Building Layer
    buildings.filter(b => b.definitionId !== roadDefId).forEach(b => {
      const def = gameConfig.buildings.find(d => d.id === b.definitionId);
      if (!def) return;
      const isRotated = b.rotation === 90 || b.rotation === 270;
      const bw = isRotated ? def.height : def.width;
      const bh = isRotated ? def.width : def.height;
      const px = b.x * CELL_SIZE;
      const py = b.y * CELL_SIZE;
      const pw = bw * CELL_SIZE;
      const ph = bh * CELL_SIZE;
      const isSelected = selectedBuilding?.uid === b.uid;

      ctx.save();

      // COLOR LOGIC: 50% lighter if module, no alpha
      let fillColor = def.color;
      if (b.isModule) {
          fillColor = lightenColor(def.color, 30); // 30-50% mix with white
      }

      const img = images[b.definitionId];

      if (img && img.complete && img.naturalWidth !== 0 && scale > 0.3) {
         ctx.fillStyle = fillColor + (b.isModule ? '' : '88');
         ctx.fillRect(px + 1, py + 1, pw - 2, ph - 2);
         if (!b.isModule) ctx.drawImage(img, px + 1, py + 1, pw - 2, ph - 2);
      } else {
         ctx.fillStyle = fillColor;
         ctx.fillRect(px + 1, py + 1, pw - 2, ph - 2);
      }

      ctx.strokeStyle = isSelected ? '#f59e0b' : 'rgba(0,0,0,0.5)';
      ctx.lineWidth = isSelected ? 4 / scale : 1 / scale;
      ctx.strokeRect(px + 0.5, py + 0.5, pw - 1, ph - 1);

      if (scale > 0.6 && (!b.isModule) && (!img || !img.complete || img.naturalWidth === 0)) {
        ctx.fillStyle = isSelected ? '#ffffff' : 'rgba(255,255,255,0.9)';
        ctx.font = `${isSelected ? 'black' : 'bold'} ${Math.max(8, 10 / scale)}px Inter, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(def.name.substring(0, 10), px + pw/2, py + ph/2 + 4);
      }

      ctx.restore();
    });
};

export const drawBlockedTerrain = (
  ctx: CanvasRenderingContext2D,
  blockedCells: Set<string>
) => {
    // Blocked Terrain
    ctx.fillStyle = 'rgba(56, 189, 248, 0.2)';
    blockedCells.forEach(key => {
        const [x, y] = key.split(',').map(Number);
        ctx.fillRect(x * CELL_SIZE, y * CELL_SIZE, CELL_SIZE, CELL_SIZE);
    });
};

export const drawInfluenceOverlay = (
  ctx: CanvasRenderingContext2D,
  buildings: PlacedBuilding[],
  gameConfig: GameConfig,
  selectedBuilding: PlacedBuilding | null,
  showAllRadii: boolean,
  scale: number,
  getReachableRoads: (x: number, y: number, range: number) => {x: number, y: number, dist: number}[]
) => {
    // OVERLAY LOGIC
    const drawInfluence = (b: PlacedBuilding, def: BuildingDefinition) => {
        const range = def.influenceRange || 0;
        const radius = def.influenceRadius || def.impactRadius || 0;

        if (range > 0) {
            const roads = getReachableRoads(b.x, b.y, range);
            roads.forEach(r => {
                const px = r.x * CELL_SIZE;
                const py = r.y * CELL_SIZE;
                const percent = 1 - (r.dist / range);
                ctx.fillStyle = `rgba(0, 180, 0, ${0.2 + (percent * 0.4)})`;
                ctx.fillRect(px, py, CELL_SIZE, CELL_SIZE);
                ctx.fillStyle = '#FFD700';
                ctx.fillRect(px + CELL_SIZE/2 - 2, py + CELL_SIZE/2 - 2, 4, 4);
            });
        }

        if (radius > 0) {
            const cx = (b.x + def.width / 2) * CELL_SIZE;
            const cy = (b.y + def.height / 2) * CELL_SIZE;
            const rPx = radius * CELL_SIZE;

            ctx.beginPath();
            ctx.arc(cx, cy, rPx, 0, Math.PI * 2);
            ctx.fillStyle = `${def.color}44`;
            ctx.fill();
            ctx.strokeStyle = `${def.color}AA`;
            ctx.lineWidth = 2 / scale;
            ctx.stroke();
        }
    };

    if (showAllRadii) {
        buildings.forEach(b => {
             const def = gameConfig.buildings.find(d => d.id === b.definitionId);
             if (def && (def.influenceRadius || def.influenceRange || def.impactRadius)) {
                 drawInfluence(b, def);
             }
        });
    } else if (selectedBuilding) {
      const def = gameConfig.buildings.find(d => d.id === selectedBuilding.definitionId);
      if (def && (def.influenceRadius || def.influenceRange || def.impactRadius)) {
        const similarBuildings = buildings.filter(b => b.definitionId === selectedBuilding.definitionId);
        similarBuildings.forEach(b => drawInfluence(b, def));
      }
    }
};

export const drawInteractionOverlay = (
  ctx: CanvasRenderingContext2D,
  readOnly: boolean,
  activeBuildingId: string | null,
  hoverPos: { x: number, y: number },
  gameConfig: GameConfig,
  activeRotation: number,
  terrainMode: boolean,
  blockedCells: Set<string>,
  scale: number
) => {
    if (!readOnly && activeBuildingId && hoverPos.x !== -1) {
      const def = gameConfig.buildings.find(d => d.id === activeBuildingId);
      if (def) {
        const isRotated = activeRotation === 90 || activeRotation === 270;
        const w = (isRotated ? def.height : def.width) * CELL_SIZE;
        const h = (isRotated ? def.width : def.height) * CELL_SIZE;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.fillRect(hoverPos.x * CELL_SIZE, hoverPos.y * CELL_SIZE, w, h);
      }
    }
    if (terrainMode && hoverPos.x !== -1) {
      const cellKey = `${hoverPos.x},${hoverPos.y}`;
      const fill = blockedCells.has(cellKey) ? 'rgba(248, 113, 113, 0.25)' : 'rgba(34, 197, 94, 0.2)';
      ctx.fillStyle = fill;
      ctx.fillRect(hoverPos.x * CELL_SIZE, hoverPos.y * CELL_SIZE, CELL_SIZE, CELL_SIZE);
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 1 / scale;
      ctx.strokeRect(hoverPos.x * CELL_SIZE + 0.5, hoverPos.y * CELL_SIZE + 0.5, CELL_SIZE - 1, CELL_SIZE - 1);
    }
};
