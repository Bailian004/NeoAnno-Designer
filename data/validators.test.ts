import { expect, test, mock, beforeEach, afterEach, describe } from 'bun:test';

// Define Mock Data
const MOCK_CONSUMPTION_RATES = {
  'Farmer': [
    { goodId: 'ValidGood', amountPer1000: 1 },
    { goodId: 'MissingGood', amountPer1000: 1 },
    { goodId: 'labor', amountPer1000: 1 }, // Abstract good, should be skipped
  ],
  'Worker': [
    { goodId: 'ValidGood', amountPer1000: 1 },
    // Missing good here too, just to test multiple tiers if needed, but 'Farmer' is enough
  ]
};

const MOCK_PRODUCTION_CHAINS_FULL = {
  'ValidGood': {
    id: 'ValidGood',
    name: 'Valid Good',
    buildingId: 'ValidBuilding',
    outputPerMinute: 1,
    regions: ['Old World'],
    tier: 'Basic',
    chain: []
  },
  'MissingWorkforceGood': {
    id: 'MissingWorkforceGood',
    name: 'Missing Workforce Good',
    buildingId: 'MissingWorkforceBuilding',
    outputPerMinute: 1,
    regions: ['Old World'],
    tier: 'Basic',
    chain: []
  },
  'MissingWorkforceGood2': {
    id: 'MissingWorkforceGood2',
    name: 'Missing Workforce Good 2',
    buildingId: 'MissingWorkforceBuilding2',
    outputPerMinute: 1,
    regions: ['Old World'],
    tier: 'Basic',
    chain: []
  },
  'MissingWorkforceGood3': {
    id: 'MissingWorkforceGood3',
    name: 'Missing Workforce Good 3',
    buildingId: 'MissingWorkforceBuilding3',
    outputPerMinute: 1,
    regions: ['Old World'],
    tier: 'Basic',
    chain: []
  },
  'MissingWorkforceGood4': {
    id: 'MissingWorkforceGood4',
    name: 'Missing Workforce Good 4',
    buildingId: 'MissingWorkforceBuilding4',
    outputPerMinute: 1,
    regions: ['Old World'],
    tier: 'Basic',
    chain: []
  }
};

const MOCK_GENERATED_CHAINS = [
  {
    name: 'ValidBuilding',
    identifier: 'ValidBuilding',
    region: 'The Old World',
    tier: 'Farmers',
    cycleTime: 30,
    outputAmount: 1,
    outputProduct: 'ValidGood',
    inputs: [],
    workforce: { type: 'Farmers', amount: 10 }
  },
  {
    name: 'MissingWorkforceBuilding',
    identifier: 'MissingWorkforceBuilding',
    region: 'The Old World',
    tier: 'Farmers',
    cycleTime: 30,
    outputAmount: 1,
    outputProduct: 'MissingWorkforceGood',
    inputs: [],
    // workforce is missing here
  },
  {
    name: 'MissingWorkforceBuilding2',
    identifier: 'MissingWorkforceBuilding2',
    region: 'The Old World',
    tier: 'Farmers',
    cycleTime: 30,
    outputAmount: 1,
    outputProduct: 'MissingWorkforceGood2',
    inputs: [],
  },
  {
    name: 'MissingWorkforceBuilding3',
    identifier: 'MissingWorkforceBuilding3',
    region: 'The Old World',
    tier: 'Farmers',
    cycleTime: 30,
    outputAmount: 1,
    outputProduct: 'MissingWorkforceGood3',
    inputs: [],
  },
  {
    name: 'MissingWorkforceBuilding4',
    identifier: 'MissingWorkforceBuilding4',
    region: 'The Old World',
    tier: 'Farmers',
    cycleTime: 30,
    outputAmount: 1,
    outputProduct: 'MissingWorkforceGood4',
    inputs: [],
  }
];

// Mock dependencies
mock.module('./industryData', () => {
  return {
    CONSUMPTION_RATES: MOCK_CONSUMPTION_RATES,
    PRODUCTION_CHAINS_FULL: MOCK_PRODUCTION_CHAINS_FULL
  };
});

mock.module('./generatedProductionChains', () => {
  return {
    productionChains: MOCK_GENERATED_CHAINS
  };
});

// Import the function under test AFTER mocking
// import { validateData } from './validators'; // Removed static import to ensure mocks apply before side-effects

describe('validateData', () => {
  test('should return issues for missing products and workforce', async () => {
    const { validateData } = await import('./validators');
    const issues = validateData();

    // 1. Check for 'missing-product'
    // 'MissingGood' is in CONSUMPTION_RATES but not in PRODUCTION_CHAINS_FULL
    const missingProductIssue = issues.find(i => i.type === 'missing-product' && i.details.includes('MissingGood'));
    expect(missingProductIssue).toBeDefined();
    expect(missingProductIssue?.severity).toBe('warning');

    // 'labor' is abstract, so it should NOT be reported as missing
    const laborIssue = issues.find(i => i.details.includes('labor'));
    expect(laborIssue).toBeUndefined();

    // 2. Check for 'missing-workforce'
    // 'MissingWorkforceBuilding' is in PRODUCTION_CHAINS_FULL but has no workforce in MOCK_GENERATED_CHAINS
    const missingWorkforceIssue = issues.find(i => i.type === 'missing-workforce' && i.details.includes('MissingWorkforceBuilding'));
    expect(missingWorkforceIssue).toBeDefined();
    expect(missingWorkforceIssue?.severity).toBe('warning');

    // 'ValidBuilding' has workforce, so it should NOT be reported
    const validBuildingIssue = issues.find(i => i.details.includes('ValidBuilding'));
    expect(validBuildingIssue).toBeUndefined();

    // 'ValidGood' exists in production chains, so it should NOT be reported
    const validGoodIssue = issues.find(i => i.details.includes('ValidGood'));
    expect(validGoodIssue).toBeUndefined();
  });

  test('should limit missing workforce warnings to 3', async () => {
    const { validateData } = await import('./validators');
    const issues = validateData();
    const workforceIssues = issues.filter(i => i.type === 'missing-workforce');

    // We have 4 missing workforce buildings in the mock, but the limit is 3
    expect(workforceIssues.length).toBe(3);
  });

  test('should skip abstract goods', async () => {
    const { validateData } = await import('./validators');
    const issues = validateData();
    const abstractGoods = ['labor', 'education', 'work', 'job', 'happiness', 'satisfaction', 'morale'];

    // Abstract goods should not generate 'missing-product' warnings
    abstractGoods.forEach(good => {
       const issue = issues.find(i =>
         i.type === 'missing-product' &&
         i.details.toLowerCase().includes(`good ${good}`)
       );
       expect(issue).toBeUndefined();
    });
  });
});
