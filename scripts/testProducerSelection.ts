
import {
  calculateUpstreamProduction,
  DependencyGraph,
  ProductionNode,
  ProducerSelectionStrategy,
  defaultStrategy
} from '../data/productionOptimizer';

// Mock Graph Construction
const mockGraph: DependencyGraph = {
  nodes: new Map<string, ProductionNode>(),
  edges: new Map<string, string[]>(),
  consumers: new Map<string, string[]>()
};

// Setup Mock Data
const good = "MockGood";
const producerA = "BuildingA";
const producerB = "BuildingB";

// Define nodes
mockGraph.nodes.set(producerA, {
  buildingName: producerA,
  inputGoods: [],
  outputGood: good,
  outputRate: 1,
  workforceNeeded: {},
  icon: undefined
});

mockGraph.nodes.set(producerB, {
  buildingName: producerB,
  inputGoods: [],
  outputGood: good,
  outputRate: 2, // More efficient
  workforceNeeded: {},
  icon: undefined
});

// Define edges (Both produce MockGood)
mockGraph.edges.set(good, [producerA, producerB]);

// Custom Strategy: Selects the one with highest output rate
const efficiencyStrategy: ProducerSelectionStrategy = {
  select: (candidates, graph) => {
    // Sort by output rate descending
    const sorted = [...candidates].sort((a, b) => {
      const nodeA = graph.nodes.get(a);
      const nodeB = graph.nodes.get(b);
      return (nodeB?.outputRate || 0) - (nodeA?.outputRate || 0);
    });
    return sorted[0];
  }
};

console.log("=== Testing Producer Selection Strategy ===");

// Test 1: Default Strategy (Should pick first one: BuildingA)
console.log("\nTest 1: Default Strategy");
const reqsDefault = calculateUpstreamProduction(good, 1, mockGraph);
const selectedDefault = reqsDefault[0]?.buildingName;
console.log(`Selected: ${selectedDefault}`);

if (selectedDefault === producerA) {
  console.log("✅ PASS: Default strategy selected first producer.");
} else {
  console.error(`❌ FAIL: Expected ${producerA}, got ${selectedDefault}`);
  process.exit(1);
}

// Test 2: Custom Efficiency Strategy (Should pick BuildingB)
console.log("\nTest 2: Custom Efficiency Strategy");
const reqsCustom = calculateUpstreamProduction(good, 1, mockGraph, false, efficiencyStrategy);
const selectedCustom = reqsCustom[0]?.buildingName;
console.log(`Selected: ${selectedCustom}`);

if (selectedCustom === producerB) {
  console.log("✅ PASS: Custom strategy selected efficient producer.");
} else {
  console.error(`❌ FAIL: Expected ${producerB}, got ${selectedCustom}`);
  process.exit(1);
}

console.log("\nAll tests passed!");
