import { describe, test, expect, mock, beforeAll } from "bun:test";
import { calculateIndustryNeeds, IndustryRequest } from "./chainCalculator";

// Define mock data
const MOCK_CONSUMPTION_RATES = {
    'Farmer': [
        { goodId: 'Fish', amountPer1000: 1.0 },     // 1 ton per 1000 farmers per minute
        { goodId: 'Schnapps', amountPer1000: 2.0 } // 2 tons per 1000 farmers per minute
    ],
    'Worker': [
        { goodId: 'Bread', amountPer1000: 1.0 }    // 1 ton per 1000 workers per minute
    ]
};

const MOCK_PRODUCTION_CHAINS: any = {
    'Fish': {
        id: 'Fish', name: 'Fish', buildingId: 'Fishery', outputPerMinute: 2, // 2 tons/min
        chain: []
    },
    'Schnapps': {
        id: 'Schnapps', name: 'Schnapps', buildingId: 'Schnapps Distillery', outputPerMinute: 2, // 2 tons/min
        chain: [{ buildingId: 'Potato Farm', count: 1 }] // 1 farm per distillery
    },
    'Bread': {
        id: 'Bread', name: 'Bread', buildingId: 'Bakery', outputPerMinute: 1, // 1 ton/min
        chain: [
            {
                buildingId: 'Flour Mill',
                count: 0.5, // 0.5 mill per bakery
                inputs: [{ buildingId: 'Grain Farm', count: 2 }] // 2 farms per mill
            }
        ]
    }
};

// Mock the module used by chainCalculator
mock.module("../data/industryData", () => {
    return {
        CONSUMPTION_RATES: MOCK_CONSUMPTION_RATES,
        PRODUCTION_CHAINS: MOCK_PRODUCTION_CHAINS
    };
});

describe("calculateIndustryNeeds", () => {

    test("calculates simple demand correctly (Fish for Farmers)", () => {
        const request: IndustryRequest = {
            population: { 'Farmer': 1000 },
            selectedGoods: ['Fish']
        };

        // 1000 Farmers consume 1.0 Fish/min
        // Fishery produces 2.0 Fish/min
        // Needed: 1.0 / 2.0 = 0.5 -> rounded up to 1 Fishery

        const result = calculateIndustryNeeds(request);

        expect(result['Fishery']).toBe(1);
    });

    test("calculates higher demand correctly (Fish for 4000 Farmers)", () => {
        const request: IndustryRequest = {
            population: { 'Farmer': 4000 },
            selectedGoods: ['Fish']
        };

        // 4000 Farmers consume 4.0 Fish/min
        // Fishery produces 2.0 Fish/min
        // Needed: 4.0 / 2.0 = 2 Fisheries

        const result = calculateIndustryNeeds(request);

        expect(result['Fishery']).toBe(2);
    });

    test("calculates simple chain correctly (Schnapps)", () => {
        const request: IndustryRequest = {
            population: { 'Farmer': 1000 },
            selectedGoods: ['Schnapps']
        };

        // 1000 Farmers consume 2.0 Schnapps/min
        // Distillery produces 2.0 Schnapps/min
        // Needed: 2.0 / 2.0 = 1 Distillery
        // Chain: 1 Potato Farm per Distillery -> 1 Potato Farm

        const result = calculateIndustryNeeds(request);

        expect(result['Schnapps Distillery']).toBe(1);
        expect(result['Potato Farm']).toBe(1);
    });

    test("calculates nested chain correctly (Bread)", () => {
        const request: IndustryRequest = {
            population: { 'Worker': 1000 },
            selectedGoods: ['Bread']
        };

        // 1000 Workers consume 1.0 Bread/min
        // Bakery produces 1.0 Bread/min
        // Needed: 1 Bakery
        // Chain:
        //   0.5 Flour Mill per Bakery -> 0.5 Flour Mill -> rounds to 1
        //   2 Grain Farms per Flour Mill -> 2 * 0.5 = 1 Grain Farm -> rounds to 1

        const result = calculateIndustryNeeds(request);

        expect(result['Bakery']).toBe(1);
        expect(result['Flour Mill']).toBe(1);
        expect(result['Grain Farm']).toBe(1);
    });

    test("handles partial buildings correctly (rounding up)", () => {
        const request: IndustryRequest = {
            population: { 'Farmer': 100 }, // 10% of 1000
            selectedGoods: ['Fish']
        };

        // 100 Farmers consume 0.1 Fish/min
        // Fishery produces 2.0 Fish/min
        // Needed: 0.1 / 2.0 = 0.05 -> rounds up to 1 Fishery

        const result = calculateIndustryNeeds(request);

        expect(result['Fishery']).toBe(1);
    });

    test("ignores unselected goods", () => {
        const request: IndustryRequest = {
            population: { 'Farmer': 1000 },
            selectedGoods: [] // No goods selected
        };

        const result = calculateIndustryNeeds(request);

        // Should be empty as no goods are selected for calculation
        expect(Object.keys(result).length).toBe(0);
    });

    test("calculates based on production rate if good is selected but not consumed", () => {
        // If a good is selected but not consumed by population, it defaults to 1 factory's output
        // See code: `demandMap[goodId] = PRODUCTION_CHAINS[goodId].outputPerMinute;`

        const request: IndustryRequest = {
            population: {},
            selectedGoods: ['Fish']
        };

        // Demand set to outputPerMinute = 2.0
        // Needed: 2.0 / 2.0 = 1 Fishery

        const result = calculateIndustryNeeds(request);

        expect(result['Fishery']).toBe(1);
    });

    test("aggregates demand from multiple tiers", () => {
        // Add Fish to Worker consumption in mock for this test scenario
        // (Already in mock: Farmer=1.0, Worker=1.0)

        const request: IndustryRequest = {
            population: {
                'Farmer': 1000, // 1.0 Fish
                'Worker': 1000  // 1.0 Fish
            },
            selectedGoods: ['Fish']
        };

        // Total Demand: 2.0 Fish/min
        // Fishery produces 2.0 Fish/min
        // Needed: 1 Fishery

        const result = calculateIndustryNeeds(request);

        expect(result['Fishery']).toBe(1);
    });

    test("calculates high volume chain correctly (Bread for 10000 Workers)", () => {
        const request: IndustryRequest = {
            population: { 'Worker': 10000 },
            selectedGoods: ['Bread']
        };

        // 10000 Workers consume 10.0 Bread/min
        // Bakery produces 1.0 Bread/min
        // Needed: 10 Bakeries

        // Chain:
        //   0.5 Flour Mill per Bakery -> 5 Flour Mills
        //   2 Grain Farms per Flour Mill -> 2 * 5 = 10 Grain Farms

        const result = calculateIndustryNeeds(request);

        expect(result['Bakery']).toBe(10);
        expect(result['Flour Mill']).toBe(5);
        expect(result['Grain Farm']).toBe(10);
    });
});
