
import { calculateUpstreamProduction, buildDependencyGraph } from '../data/productionOptimizer';

console.log("=== Verifying Producer Selection Logic ===");

const graph = buildDependencyGraph();

// 1. Check if Coal Mine is in the graph as a node
const coalMineNode = graph.nodes.get("Coal Mine");
if (coalMineNode) {
    console.log("✅ Coal Mine node exists.");
    console.log("   Output Rate:", coalMineNode.outputRate);
    console.log("   Output Good:", coalMineNode.outputGood);
} else {
    console.error("❌ Coal Mine node MISSING!");
}

// 2. Check if Coal Mine is registered as a producer for "Charcoal Kiln"
// Note: "Charcoal Kiln" is the building name, but acts as the good name for intermediate steps
const producers = graph.edges.get("Charcoal Kiln");
console.log("Producers for 'Charcoal Kiln':", producers);

if (producers && producers.includes("Coal Mine")) {
    console.log("✅ Coal Mine is a producer for Charcoal Kiln.");
} else {
    console.error("❌ Coal Mine is NOT a producer for Charcoal Kiln!");
}

// 3. Test Default Selection (should be Charcoal Kiln usually, or first one)
console.log("\n--- Testing Default Selection for Steel Beams ---");
// Steel Beams -> Furnace -> Charcoal Kiln (good)
const reqsDefault = calculateUpstreamProduction("Steel Beams", 1, graph);
const coalReqDefault = reqsDefault.find(r => r.buildingName === "Charcoal Kiln" || r.buildingName === "Coal Mine");

console.log("Default Coal Producer:", coalReqDefault?.buildingName);
if (coalReqDefault?.buildingName === "Charcoal Kiln") {
    console.log("✅ Default matches expectation (Charcoal Kiln).");
} else {
    console.log("ℹ️ Default is " + coalReqDefault?.buildingName);
}

// 4. Test Preferred Selection (Coal Mine)
console.log("\n--- Testing Preferred Selection (Coal Mine) ---");
const preferences = new Map<string, string>();
preferences.set("Charcoal Kiln", "Coal Mine");

const reqsPreferred = calculateUpstreamProduction("Steel Beams", 1, graph, false, preferences);
const coalReqPreferred = reqsPreferred.find(r => r.buildingName === "Charcoal Kiln" || r.buildingName === "Coal Mine");

console.log("Preferred Coal Producer:", coalReqPreferred?.buildingName);

if (coalReqPreferred?.buildingName === "Coal Mine") {
    console.log("✅ User preference respected! Got Coal Mine.");
} else {
    console.error("❌ User preference IGNORED! Got " + coalReqPreferred?.buildingName);
}

// 5. Test Preferred Selection with canonical name if needed
// "Charcoal Kiln" is already canonical building name.
// What if we prefer "Coal"?
// But "Coal" is not the good name used in graph edges for Furnace input (it uses buildingId "Charcoal Kiln").
// However, calculateUpstreamProduction canonicalizes the good.
// But the recursive call for Furnace inputs passes "Charcoal Kiln" as the good.
// canonicalizeProduct("Charcoal Kiln") -> "Charcoal Kiln".

// If user provides preference for "Coal", does it work?
// Only if "Charcoal Kiln" (the good) canonicalizes to "Coal".
// Let's check logic in naming.ts or just test it.

console.log("\n--- Testing Preferred Selection via 'Coal' (if supported) ---");
const preferencesCoal = new Map<string, string>();
preferencesCoal.set("Coal", "Coal Mine");

// Note: This might NOT work if "Charcoal Kiln" doesn't map to "Coal".
// But let's see.
const reqsPreferredCoal = calculateUpstreamProduction("Steel Beams", 1, graph, false, preferencesCoal);
const coalReqPreferredCoal = reqsPreferredCoal.find(r => r.buildingName === "Coal Mine");

if (coalReqPreferredCoal) {
    console.log("✅ Preference for 'Coal' worked!");
} else {
    console.log("ℹ️ Preference for 'Coal' did not work (Expected if 'Charcoal Kiln' is the internal good name).");
}
