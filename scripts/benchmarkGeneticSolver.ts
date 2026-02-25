
import { loadBuildingDefinitions, mapTargetCountsToIds } from '../data/buildingAdapter';
import { calculateAllRequirements } from '../data/populationCalculator';
import { GeneticSolver } from '../services/geneticSolver';

// Setup a large population to stress test the solver
const testPopulation = [
  { tier: 'Farmers', count: 5000 },
  { tier: 'Workers', count: 10000 },
  { tier: 'Artisans', count: 5000 }
];

console.log('Preparing benchmark...');
// @ts-ignore
const targetCounts = calculateAllRequirements(testPopulation, false);
// @ts-ignore
const definitions = loadBuildingDefinitions();
// @ts-ignore
const targetCountsById = mapTargetCountsToIds(targetCounts, definitions);

console.log(`Definitions count: ${definitions.length}`);
console.log(`Target buildings count: ${Object.values(targetCountsById).reduce((a, b) => a + b, 0)}`);

const solver = new GeneticSolver(
  {
    areaWidth: 200,
    areaHeight: 200,
    populationSize: 40,
    generations: 50,
    targetCounts: targetCountsById,
    blockedCells: new Set()
  },
  definitions,
  'city'
);

console.log('Starting benchmark...');
const start = performance.now();

solver.init();
let iterations = 0;
const maxIterations = 500; // Increase iterations for better measurement

while (!solver.isFinished && iterations < maxIterations) {
  solver.step();
  iterations++;
}

const end = performance.now();
console.log(`Benchmark completed in ${(end - start).toFixed(2)}ms`);
console.log(`Iterations: ${iterations}`);
console.log(`Placed buildings: ${solver.getBest().genome.length}`);
