
import { optimizeProductionChain } from '../data/productionOptimizer';
import { performance } from 'perf_hooks';

console.log('Starting benchmark...');

const consumption: Record<string, number> = {
  'Schnapps': 100,
  'Work Clothes': 100,
  'Sausages': 50,
  'Bread': 50,
  'Soap': 20,
  'Beer': 50,
  'Canned Food': 30,
  'Sewing Machines': 20,
  'Fur Coats': 20,
  'Glasses': 10,
  'Coffee': 100,
  'Light Bulbs': 15,
  'Penny Farthings': 10,
  'Pocket Watches': 10,
  'Fried Plantains': 50,
  'Ponchos': 50,
  'Rum': 60,
  'Tortillas': 30,
  'Bowler Hats': 20,
  'Cigars': 20
};

const iterations = 5000;

// Warmup
optimizeProductionChain(consumption);

const start = performance.now();

for (let i = 0; i < iterations; i++) {
  optimizeProductionChain(consumption);
}

const end = performance.now();
const totalTime = end - start;
const averageTime = totalTime / iterations;

console.log(`Total time: ${totalTime.toFixed(2)}ms`);
console.log(`Average time per call: ${averageTime.toFixed(4)}ms`);
console.log(`Iterations: ${iterations}`);
