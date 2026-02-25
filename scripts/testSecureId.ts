
import { GeneticSolver } from '../services/geneticSolver';
import { loadBuildingDefinitions } from '../data/buildingAdapter';
import { BuildingDefinition, SolverParams } from '../types';

async function testSecureId() {
  console.log('Testing Secure ID Generation...');

  const definitions = loadBuildingDefinitions();

  // Find a small service building to place
  const smallService = definitions.find(d => d.width === 1 && d.height === 1 && d.category === 'Public');
  const serviceId = smallService ? smallService.id : 'Street_1x1';
  console.log(`Targeting building: ${serviceId}`);

  const params: SolverParams = {
    areaWidth: 50,
    areaHeight: 50,
    populationSize: 10,
    generations: 1,
    targetCounts: { [serviceId]: 5 },
    blockedCells: new Set()
  };

  const solver = new GeneticSolver(params, definitions, 'city');
  solver.init();

  console.log('Solver initialized. Running steps...');

  // Run enough steps to ensure placement
  for(let i=0; i<50; i++) {
    solver.step();
    if (solver.getBest().genome.length > 0) break;
  }

  const genome = solver.getBest().genome;
  console.log(`Placed ${genome.length} items.`);

  if (genome.length > 0) {
      const firstId = genome[0].uid;
      console.log(`Sample ID: ${firstId}`);
      console.log(`ID Length: ${firstId.length}`);

      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(firstId);

      if (isUuid) {
          console.log('✅ ID format matches UUID.');
      } else {
          console.log('❌ ID format does NOT match UUID.');
          // Check for old format (random base36 substring)
          if (firstId.length <= 10 && !firstId.includes('-')) {
             console.log('⚠️  ID appears to be the insecure legacy format.');
          }
      }
  } else {
      console.log('No items placed, cannot verify ID.');
  }
}

testSecureId().catch(console.error);
