
import { describe, it, expect, spyOn, afterAll } from "bun:test";
import { getBuildingByName, mapTargetCountsToIds } from '../data/buildingAdapter';
import { BuildingDefinition } from '../types';

// --- Mock Data ---

const mockDefinitions: BuildingDefinition[] = [
  {
    id: 'farmer-residence',
    name: 'Farmer Residence',
    width: 3,
    height: 3,
    color: '#000000',
    category: 'Residence',
    residence: { populationType: 'Farmer', maxPopulation: 10 }
  },
  {
    id: 'production-fishery',
    name: 'Fishery',
    width: 4,
    height: 5,
    color: '#000000',
    category: 'Production',
    production: { workforce: { type: 'Farmer', amount: 5 } }
  },
  {
    id: 'production-farm',
    name: 'Sheep Farm',
    width: 4,
    height: 4,
    color: '#000000',
    category: 'Production'
  },
  {
      id: 'SimpleName',
      name: 'SimpleName',
      width: 1,
      height: 1,
      color: '#fff',
      category: 'Decoration'
  }
];

// --- Tests ---

describe('getBuildingByName', () => {
  it('should find building by exact ID', () => {
    const result = getBuildingByName(mockDefinitions, 'farmer-residence');
    expect(result).toBeDefined();
    expect(result?.name).toBe('Farmer Residence');
  });

  it('should find building by exact name', () => {
    const result = getBuildingByName(mockDefinitions, 'Fishery');
    expect(result).toBeDefined();
    expect(result?.id).toBe('production-fishery');
  });

  it('should find building by name (case insensitive)', () => {
    const result = getBuildingByName(mockDefinitions, 'fishery');
    expect(result).toBeDefined();
    expect(result?.id).toBe('production-fishery');
  });

  it('should find building by partial name fallback', () => {
    // "Sheep" should match "Sheep Farm"
    const result = getBuildingByName(mockDefinitions, 'Sheep');
    expect(result).toBeDefined();
    expect(result?.id).toBe('production-farm');
  });

  it('should return undefined for non-existent building', () => {
      const result = getBuildingByName(mockDefinitions, 'NonExistentBuilding');
      expect(result).toBeUndefined();
  });
});

describe('mapTargetCountsToIds', () => {
  it('should map valid names to IDs', () => {
    const input = {
      'Farmer Residence': 10,
      'Fishery': 5
    };
    const result = mapTargetCountsToIds(input, mockDefinitions);
    expect(result).toEqual({
      'farmer-residence': 10,
      'production-fishery': 5
    });
  });

  it('should handle mixed IDs and names', () => {
    const input = {
      'farmer-residence': 10,
      'Sheep Farm': 2
    };
    const result = mapTargetCountsToIds(input, mockDefinitions);
    expect(result).toEqual({
      'farmer-residence': 10,
      'production-farm': 2
    });
  });

  it('should handle input where name equals ID', () => {
      const input = { 'SimpleName': 5 };
      const result = mapTargetCountsToIds(input, mockDefinitions);
      expect(result).toEqual({ 'SimpleName': 5 });
  });

  it('should handle invalid names gracefully (logs error)', () => {
    const warnSpy = spyOn(console, 'warn').mockImplementation(() => {});
    const errorSpy = spyOn(console, 'error').mockImplementation(() => {});

    const input = {
      'Valid Building': 5, // This doesn't exist in mocks
      'Fishery': 2
    };

    // We expect 'Valid Building' to fail lookup
    // 'Fishery' should succeed

    const result = mapTargetCountsToIds(input, mockDefinitions);

    expect(result).toEqual({
      'production-fishery': 2
    });

    // Verify console warnings/errors
    expect(warnSpy).toHaveBeenCalled(); // Should warn about "Valid Building"
    expect(errorSpy).toHaveBeenCalled(); // Should error summary

    warnSpy.mockRestore();
    errorSpy.mockRestore();
  });

  it('should return empty object for empty input', () => {
      const result = mapTargetCountsToIds({}, mockDefinitions);
      expect(result).toEqual({});
  });
});
