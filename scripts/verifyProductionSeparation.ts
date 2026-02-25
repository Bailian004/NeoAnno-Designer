import { GeneticSolver } from '../services/geneticSolver';
import { SolverParams, BuildingDefinition, AnnoTitle } from '../types';

const definitions: BuildingDefinition[] = [
    { id: 'Residence_T1', name: 'Farmer House', width: 3, height: 3, category: 'Residence', color: '#000' },
    { id: 'Service_Pub', name: 'Pub', width: 4, height: 3, category: 'Public', color: '#000', influenceRadius: 15 },
    { id: 'Factory_Schnapps', name: 'Schnapps Distillery', width: 4, height: 4, category: 'Production', color: '#000' },
    { id: 'Street_1x1', name: 'Road', width: 1, height: 1, category: 'Decoration', color: '#000' },
    { id: 'Warehouse_Small', name: 'Small Warehouse', width: 3, height: 3, category: 'Public', color: '#000' } // Mock warehouse
];

const params: SolverParams = {
    areaWidth: 100,
    areaHeight: 100,
    populationSize: 10,
    generations: 1,
    targetCounts: {
        'Residence_T1': 50,
        'Service_Pub': 5,
        'Factory_Schnapps': 20
    },
    blockedCells: new Set()
};

const solver = new GeneticSolver(params, definitions, 'city');
solver.init();

console.log('--- Queue Verification ---');
const anySolver = solver as any;

console.log(`Local Queue Length: ${anySolver.localQueue.length}`);
console.log(`Production Queue Length: ${anySolver.productionQueue ? anySolver.productionQueue.length : 'Undefined'}`);

const productionInLocal = anySolver.localQueue.filter((id: string) => id === 'Factory_Schnapps').length;
console.log(`Production items in Local Queue: ${productionInLocal}`);

if (productionInLocal > 0) {
    console.log('INFO: Production items are mixed in Local Queue (Expected BEFORE fix).');
} else if (anySolver.productionQueue && anySolver.productionQueue.length > 0) {
    console.log('SUCCESS: Production items are in Production Queue.');
} else {
    console.log('FAIL: Production items are missing.');
}

console.log('\n--- Placement Verification ---');
// Run multiple steps to allow placement
for(let i=0; i<500; i++) solver.step();

// Check if any factory was placed
const placedFactories = solver.getBest().genome.filter(b => b.definitionId === 'Factory_Schnapps');
console.log(`Placed Factories: ${placedFactories.length}`);

if (placedFactories.length === 0) {
    console.log('FAIL: No factories placed.');
} else {
    // Check their locations (distance from center)
    const center = { x: 50, y: 50 };
    let minDist = 1000;
    let maxDist = 0;
    placedFactories.forEach(b => {
        const dist = Math.sqrt(Math.pow(b.x - center.x, 2) + Math.pow(b.y - center.y, 2));
        if (dist < minDist) minDist = dist;
        if (dist > maxDist) maxDist = dist;
    });

    console.log(`Closest Factory Distance from Center: ${minDist.toFixed(2)}`);
    console.log(`Furthest Factory Distance from Center: ${maxDist.toFixed(2)}`);

    // 2 chunks (15*2 = 30) distance check
    if (minDist > 30) {
         console.log('SUCCESS: Factories are placed externally (Distance > 30).');
    } else {
         console.log('WARNING: Factories are placed close to center (Distance <= 30). This is expected BEFORE fix.');
    }
}
