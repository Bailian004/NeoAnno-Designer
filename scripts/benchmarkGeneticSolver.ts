
import { loadBuildingDefinitions, mapTargetCountsToIds } from '../data/buildingAdapter';
import { calculateAllRequirements } from '../data/populationCalculator';
import { GeneticSolver } from '../services/geneticSolver';

// Increase complexity for measurable benchmark
const testPopulation = [
  { tier: 'Farmers', count: 2000 },
  { tier: 'Workers', count: 4000 }
];

console.log('=== GENETIC SOLVER BENCHMARK ===\n');

// Setup Data
const targetCounts = calculateAllRequirements(testPopulation, false);
const definitions = loadBuildingDefinitions();
const targetCountsById = mapTargetCountsToIds(targetCounts, definitions);

const ITERATIONS = 5;
const MAX_STEPS = 500;

console.log(`Running benchmark with ${ITERATIONS} iterations...`);

let totalTime = 0;

for (let i = 0; i < ITERATIONS; i++) {
  const solver = new GeneticSolver(
    {
      areaWidth: 150,
      areaHeight: 150,
      populationSize: 40, // Unused in current implementation but required by type
      generations: 50,    // Unused
      targetCounts: targetCountsById,
      blockedCells: new Set()
    },
    definitions,
    'city'
  );

  solver.init();

  const start = performance.now();
  let steps = 0;
  while (!solver.isFinished && steps < MAX_STEPS) {
    solver.step();
    steps++;
  }
  const end = performance.now();

  const time = end - start;
  totalTime += time;

  console.log(`Run ${i+1}: ${time.toFixed(2)}ms (${steps} steps, ${solver.getBest().genome.length} buildings)`);
}

const avgTime = totalTime / ITERATIONS;
console.log(`\nAverage Time: ${avgTime.toFixed(2)}ms`);
