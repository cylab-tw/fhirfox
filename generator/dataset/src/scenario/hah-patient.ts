import type { ScenarioDefinition } from './types.js';

export type HahPatient = Record<string, unknown> & { id: string; name: string };

const patientScenarioIds = new Set(['SC1', 'SC2', 'SC3']);
const sharedResourceTypes = new Set(['hah-organization', 'hah-practitioner', 'hah-practitionerrole']);

export function isHahPatientScenario(scenarioId: string): boolean {
	return patientScenarioIds.has(scenarioId);
}

export function createHahPatientOverrides(scenarios: readonly ScenarioDefinition[], patients: readonly HahPatient[]) {
	const patientIndexById = new Map(patients.map(({ id }, index) => [id, index]));
	const serialByAlias = new Map<string, number>();
	const serialByType = new Map<string, number>();
	for (const scenario of [...scenarios].sort((a, b) => a.id.localeCompare(b.id))) {
		if (!isHahPatientScenario(scenario.id)) continue;
		for (const { alias, resourceType } of scenario.resources) {
			if (resourceType === 'hah-patient' || sharedResourceTypes.has(resourceType) || serialByAlias.has(alias)) {
				continue;
			}
			const serial = (serialByType.get(resourceType) ?? 0) + 1;
			serialByType.set(resourceType, serial);
			serialByAlias.set(alias, serial);
		}
	}

	return (scenario: ScenarioDefinition, patient: HahPatient) => {
		const patientIndex = patientIndexById.get(patient.id);
		if (patientIndex === undefined) throw new Error(`Unknown HAH patient "${patient.id}".`);
		const overrides: Record<string, Record<string, unknown>> = {};
		for (const resource of scenario.resources) {
			if (resource.resourceType === 'hah-patient') {
				overrides[resource.alias] = patient;
				continue;
			}
			const serial = serialByAlias.get(resource.alias);
			if (serial === undefined) continue;
			// 每位病人使用同類資源的一段連續號碼，共用的情境別名沿用同一個號碼。
			const sequence = patientIndex * serialByType.get(resource.resourceType)! + serial;
			const id = `${resource.resourceType.slice(4)}-${String(sequence).padStart(3, '0')}`;
			overrides[resource.alias] = resource.resourceType === 'hah-episodeofcare'
				? { id, identifierValue: `${resource.inputs?.identifierValue ?? id}-${patient.id}` }
				: { id };
		}
		return overrides;
	};
}
