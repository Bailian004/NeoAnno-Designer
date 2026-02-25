import { describe, test, expect } from 'bun:test';
import {
  calculateOptimizedRequirements,
  calculateOptimizedRequirementsDetailed
} from './advancedPopulationCalculator';

describe('Advanced Population Calculator', () => {
  test('Basic Consumption (1000 Farmers -> 1 Fishery)', () => {
    const population = [{ tier: 'Farmer', count: 1000 }];
    const requirements = calculateOptimizedRequirements(population, { includeServices: false, includeResidences: false });
    expect(requirements['Fishery']).toBe(1);
  });

  test('Population Scaling (2100 Farmers -> 2 Fisheries)', () => {
    const population = [{ tier: 'Farmer', count: 2100 }];
    const requirements = calculateOptimizedRequirements(population, { includeServices: false, includeResidences: false });
    // Consumption: 2.1 t/min, Production: 2.0 t/min -> Needed: 1.05 -> ceil = 2
    expect(requirements['Fishery']).toBe(2);
  });

  test('Trade Goods Option (Trade Fish -> 0 Fisheries)', () => {
    const population = [{ tier: 'Farmer', count: 1000 }];
    const requirements = calculateOptimizedRequirements(population, {
      tradeGoods: new Set(['Fish']),
      includeServices: false,
      includeResidences: false
    });
    expect(requirements['Fishery']).toBeUndefined();
  });

  test('Electricity Option (1001 Workers -> 2 vs 1 Sausage Factories)', () => {
    const population = [{ tier: 'Worker', count: 1001 }];

    // Without electricity
    const withoutElec = calculateOptimizedRequirements(population, {
      includeElectricity: false,
      includeServices: false,
      includeResidences: false
    });

    // With electricity
    const withElec = calculateOptimizedRequirements(population, {
      includeElectricity: true,
      includeServices: false,
      includeResidences: false
    });

    // Sausage consumption: 1001 * (1.0 t/1000) = 1.001 t/min
    // Sausage Production (no elec): 1.0 t/min -> Needed: 1.001 -> ceil = 2
    // Sausage Production (elec): 2.0 t/min -> Needed: 0.5005 -> ceil = 1

    expect(withoutElec['Slaughterhouse']).toBe(2);
    expect(withElec['Slaughterhouse']).toBe(1);
  });

  test('Services Option (1000 Farmers -> Marketplace included/excluded)', () => {
    const population = [{ tier: 'Farmer', count: 1000 }];

    const withServices = calculateOptimizedRequirements(population, { includeServices: true, includeResidences: false });
    const withoutServices = calculateOptimizedRequirements(population, { includeServices: false, includeResidences: false });

    expect(withServices['Marketplace']).toBeGreaterThan(0);
    expect(withoutServices['Marketplace']).toBeUndefined();
  });

  test('Residences Option (1000 Farmers -> 100 Farmer Residences)', () => {
    const population = [{ tier: 'Farmer', count: 1000 }];

    const withResidences = calculateOptimizedRequirements(population, { includeServices: false, includeResidences: true });
    const withoutResidences = calculateOptimizedRequirements(population, { includeServices: false, includeResidences: false });

    // 1000 / 10 per house = 100
    expect(withResidences['Farmer Residence']).toBe(100);
    expect(withoutResidences['Farmer Residence']).toBeUndefined();
  });

  test('Detailed Calculation Structure', () => {
    const population = [{ tier: 'Farmer', count: 1000 }];
    const result = calculateOptimizedRequirementsDetailed(population, 'Old World', {
      includeServices: true,
      includeResidences: true
    });

    expect(result.buildings).toBeDefined();
    expect(result.workforce).toBeDefined();
    expect(result.residences).toBeDefined();

    expect(result.buildings['Fishery']).toBeGreaterThanOrEqual(1);
    expect(result.workforce['Farmer']).toBeGreaterThanOrEqual(1000);
  });
});
