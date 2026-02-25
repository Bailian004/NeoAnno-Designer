
import { GeneticSolver } from '../services/geneticSolver';
import { BuildingDefinition, SolverParams } from '../types';

const definitions: BuildingDefinition[] = [
    { id: 'Street_1x1', name: 'Road', width: 1, height: 1, color: '#333', category: 'Decoration' },
    { id: 'Warehouse_Small', name: 'Small Warehouse', width: 4, height: 4, color: '#555', category: 'Production' },
    { id: 'Marketplace', name: 'Marketplace', width: 4, height: 4, color: '#f00', category: 'Public', influenceRange: 20 },
    { id: 'Residence_Farmer', name: 'Farmer Residence', width: 3, height: 3, color: '#0f0', category: 'Residence' },
];

const params: SolverParams = {
    areaWidth: 100,
    areaHeight: 100,
    populationSize: 10,
    generations: 1,
    targetCounts: {
        'Residence_Farmer': 500,
        'Marketplace': 10,
        'Warehouse_Small': 5
    },
    blockedCells: new Set()
};

console.log('Starting benchmark...');
const solver = new GeneticSolver(params, definitions, 'city');

const start = performance.now();
solver.init();
solver.buildSync();
const end = performance.now();

console.log(`Time taken: ${(end - start).toFixed(2)}ms`);
console.log(`Placed buildings: ${solver.getBest().genome.length}`);
