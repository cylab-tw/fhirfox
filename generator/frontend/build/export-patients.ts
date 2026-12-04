import path from 'node:path';
import { writeFile } from 'node:fs/promises';
import { createInMemoryDatasetProvider, resolveScenario } from '../../dataset/src/index.ts';
import { loadConverterRows, loadPresets, loadResourceDefinitions, loadScenarios } from './loaders.js';

const datasetRoot = path.resolve(import.meta.dirname, '../../../dataset');
const scenariosRoot = path.resolve(import.meta.dirname, '../../../scenarios');
const outDir = '/tmp/fhirfox_patients';

const SCENARIOS: Array<{ id: string; country: string }> = [
	{ id: 'IPS_TWCORE-OPD-010', country: 'taiwan' },
	{ id: 'IPS_TWCORE-OPD-011', country: 'japan' },
	{ id: 'IPS_TWCORE-MIX-002', country: 'taiwan-2' },
	{ id: 'IPS_TWCORE-MIX-001', country: 'usa' },
	{ id: 'IPS_TWCORE-MIX-003', country: 'latin-america' },
];

async function main() {
	const igName = 'tw.gov.mohw.twcore';
	const resourceTypeDefinitions = await loadResourceDefinitions(`${datasetRoot}/definitions`);
	const presets = await loadPresets(`${datasetRoot}/presets`);
	const converterRows = await loadConverterRows(`${datasetRoot}/converter`, igName);
	const provider = createInMemoryDatasetProvider({
		resourceTypeDefinitions,
		presets,
		codeMappings: converterRows.codeMappings,
	});
	const scenarios = await loadScenarios(scenariosRoot);

	for (const { id, country } of SCENARIOS) {
		const scenario = scenarios.find((entry) => entry.id === id);
		if (!scenario) {
			throw new Error(`Scenario not found: ${id}`);
		}

		const resolved = await resolveScenario(provider, scenario, { seed: 'demo-export', locale: 'zh' });
		const patient = resolved.resources.find((resource) => resource.resourceType === 'patient');
		if (!patient) {
			throw new Error(`No patient resource resolved for ${id}`);
		}

		await writeFile(`${outDir}/${country}.json`, JSON.stringify(patient.resource, null, 2), 'utf-8');
		console.log(`${country} (${id}):`, JSON.stringify(patient.resource));
	}
}

await main();
