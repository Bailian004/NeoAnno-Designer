import { findPatternsForCategories, ALL_PATTERNS } from "../data/layoutPatterns";
import assert from "node:assert";

console.log("=== LAYOUT PATTERNS TEST ===\n");

function testLayoutPatterns() {
  console.log("Testing findPatternsForCategories()...");

  // Ensure ALL_PATTERNS is loaded
  assert.ok(ALL_PATTERNS.length > 0, "ALL_PATTERNS should not be empty");
  console.log(`Loaded ${ALL_PATTERNS.length} patterns for testing.`);

  // Helper to check if array A is a subset of array B
  const isSubset = (subset: string[], superset: string[]) =>
    subset.every(val => superset.includes(val));

  // Test Case 1: Exact Match (Single Category)
  {
    const inputCategories = ['Residence'];
    console.log(`\nTest Case: [${inputCategories.join(', ')}]`);
    const results = findPatternsForCategories(inputCategories);

    // Verify all results are valid (i.e. their requirements are met by input)
    results.forEach(pattern => {
      assert.ok(
        isSubset(pattern.requiredCategories, inputCategories),
        `Pattern ${pattern.id} requires [${pattern.requiredCategories}] which is NOT a subset of input [${inputCategories}]`
      );
    });

    // Verify completeness: check against ALL_PATTERNS manually
    const expectedCount = ALL_PATTERNS.filter(p => isSubset(p.requiredCategories, inputCategories)).length;
    assert.strictEqual(results.length, expectedCount, `Expected ${expectedCount} patterns, got ${results.length}`);
    console.log(`✅ Found ${results.length} patterns (Correct)`);
  }

  // Test Case 2: Superset Match (Two Categories)
  {
    const inputCategories = ['Residence', 'Public'];
    console.log(`\nTest Case: [${inputCategories.join(', ')}]`);
    const results = findPatternsForCategories(inputCategories);

    // Verify all results are valid
    results.forEach(pattern => {
      assert.ok(
        isSubset(pattern.requiredCategories, inputCategories),
        `Pattern ${pattern.id} requires [${pattern.requiredCategories}] which is NOT a subset of input [${inputCategories}]`
      );
    });

    // Verify completeness
    const expectedCount = ALL_PATTERNS.filter(p => isSubset(p.requiredCategories, inputCategories)).length;
    assert.strictEqual(results.length, expectedCount, `Expected ${expectedCount} patterns, got ${results.length}`);
    console.log(`✅ Found ${results.length} patterns (Correct)`);
  }

  // Test Case 3: No Match (Invalid Category)
  {
    const inputCategories = ['SpaceShip'];
    console.log(`\nTest Case: [${inputCategories.join(', ')}]`);
    const results = findPatternsForCategories(inputCategories);

    // Calculate expected count dynamically (patterns with empty requirements would match)
    const expectedCount = ALL_PATTERNS.filter(p => isSubset(p.requiredCategories, inputCategories)).length;
    assert.strictEqual(results.length, expectedCount, `Expected ${expectedCount} patterns for ['SpaceShip'], got ${results.length}`);
    console.log(`✅ Found ${results.length} patterns (Correct)`);
  }

  // Test Case 4: Empty Input
  {
    const inputCategories: string[] = [];
    console.log(`\nTest Case: []`);
    const results = findPatternsForCategories(inputCategories);

    // Verify completeness (only patterns with NO requirements should be returned)
    const expectedCount = ALL_PATTERNS.filter(p => isSubset(p.requiredCategories, inputCategories)).length;
    assert.strictEqual(results.length, expectedCount, `Expected ${expectedCount} patterns, got ${results.length}`);
    console.log(`✅ Found ${results.length} patterns (Correct)`);
  }

  // Test Case 5: Partial Match (ensure patterns needing more categories are excluded)
  {
    // Find a pattern with multiple requirements if possible to test against
    const multiReqPattern = ALL_PATTERNS.find(p => p.requiredCategories.length > 1);

    if (multiReqPattern) {
        // Construct an input that has only the first requirement
        const firstReq = multiReqPattern.requiredCategories[0];
        const inputCategories = [firstReq];
        console.log(`\nTest Case: Partial Match for pattern '${multiReqPattern.id}'`);
        console.log(`  Pattern requires: [${multiReqPattern.requiredCategories.join(', ')}]`);
        console.log(`  Input provided:   [${inputCategories.join(', ')}]`);

        const results = findPatternsForCategories(inputCategories);
        const found = results.some(p => p.id === multiReqPattern.id);

        assert.strictEqual(found, false, `Pattern ${multiReqPattern.id} should NOT be returned because input is missing requirements.`);
        console.log(`✅ Pattern '${multiReqPattern.id}' correctly excluded from results.`);
    } else {
        console.log("\nSkipping Partial Match test: No multi-requirement patterns found in current data.");
    }
  }

  console.log("\nAll tests passed!");
}

testLayoutPatterns();
