
import { calculateChainForGood } from '../data/chainCalculator';

console.log("--- Testing Chain Calculator ---");

// Test with Bread
// Bread: Bakery -> Flour Mill -> Grain Farm
// Real Rate: Bakery = 1/min.
// Demand 2. Count = 2.

const demand = 2.0;
const result = calculateChainForGood('bread', demand);

if (result) {
  console.log(`Product: ${result.finalProduct}`);
  console.log(`Demand: ${demand} / min`);
  console.log('Buildings Needed:');
  result.buildingsNeeded.forEach((count, name) => {
    console.log(`  ${name}: ${count}`);
  });
} else {
  console.log('Chain not found for bread');
}

// Test with Schnapps
// Schnapps Distillery: Rate 2/min.
// Demand 4. Count = 2.

console.log("\n--- Testing Schnapps ---");
const result2 = calculateChainForGood('schnapps', 4.0);
if (result2) {
    result2.buildingsNeeded.forEach((count, name) => {
        console.log(`  ${name}: ${count}`);
    });
}
