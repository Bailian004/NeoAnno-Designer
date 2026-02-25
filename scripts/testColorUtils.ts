import { lightenColor } from "../utils/colorUtils";

console.log("=== COLOR UTILS TEST ===\n");

const tests = [
  { hex: "#000000", percent: 0, expected: "#000000" },
  { hex: "#000000", percent: 50, expected: "#808080" },
  { hex: "#000000", percent: 100, expected: "#ffffff" },
  { hex: "#ffffff", percent: 50, expected: "#ffffff" }, // Already white
  { hex: "#FF0000", percent: 50, expected: "#ff8080" }, // Red -> Light Red
];

let passed = 0;
let failed = 0;

tests.forEach(({ hex, percent, expected }, index) => {
  const result = lightenColor(hex, percent);
  const isMatch = result.toLowerCase() === expected.toLowerCase();

  console.log(`Test ${index + 1}: ${hex} + ${percent}%`);
  console.log(`  Expected: ${expected}`);
  console.log(`  Actual:   ${result}`);

  if (isMatch) {
    console.log("  Result:   ✅ PASS");
    passed++;
  } else {
    console.log("  Result:   ❌ FAIL");
    failed++;
  }
  console.log("");
});

// Additional manual check for no-hash input
const noHashInput = "FF0000";
const noHashResult = lightenColor(noHashInput, 50);
console.log(`Test No Hash: ${noHashInput} + 50%`);
console.log(`  Actual:   ${noHashResult}`);
if (noHashResult.toLowerCase() === "#ff8080") {
    console.log("  Result:   ✅ PASS");
    passed++;
} else {
    console.log("  Result:   ❌ FAIL");
    failed++;
}

console.log(`\nSummary: ${passed} Passed, ${failed} Failed`);

if (failed > 0) process.exit(1);
