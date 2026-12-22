import assert from 'node:assert/strict';
import { buildGeneratedAssets } from '../build/generated-assets.js';
import path from 'node:path';
import test from 'node:test';
import hahPatients from '../../../dataset/scenarios/hah-patients.json';

const EXPECTED_SCENARIO_COUNTS: Record<string, Record<string, number>> = {
	"IPS_TWCORE-MIX-001": {
		"patient": 1,
		"organization": 1,
		"encounter": 5,
		"practitionerrole": 2,
		"practitioner": 2,
		"condition": 2,
		"observation-laboratory-result": 2,
		"diagnosticreport": 2,
		"medicationrequest": 12,
		"medication": 4
	},
	"IPS_TWCORE-MIX-002": {
		"patient": 1,
		"organization": 1,
		"encounter": 8,
		"practitionerrole": 4,
		"practitioner": 4,
		"condition": 3,
		"observation-laboratory-result": 2,
		"procedure": 1,
		"diagnosticreport": 2,
		"medicationrequest": 21,
		"medication": 9
	},
	"IPS_TWCORE-MIX-003": {
		"patient": 1,
		"organization": 1,
		"encounter": 5,
		"practitionerrole": 1,
		"practitioner": 1,
		"condition": 1,
		"observation-laboratory-result": 3,
		"procedure": 1,
		"diagnosticreport": 3,
		"medicationrequest": 12,
		"medication": 4
	},
	"IPS_TWCORE-OPD-010": {
		"patient": 1,
		"organization": 1,
		"encounter": 5,
		"practitionerrole": 1,
		"practitioner": 1,
		"condition": 2,
		"observation-laboratory-result": 3,
		"diagnosticreport": 3,
		"medicationrequest": 15,
		"medication": 6
	},
	"IPS_TWCORE-OPD-011": {
		"patient": 1,
		"organization": 1,
		"encounter": 7,
		"practitionerrole": 3,
		"practitioner": 3,
		"condition": 3,
		"observation-laboratory-result": 5,
		"diagnosticreport": 5,
		"medicationrequest": 21,
		"medication": 9
	},
	"TWCORE-ER-001": {
		"patient": 1,
		"organization": 1,
		"encounter": 1,
		"practitionerrole": 1,
		"practitioner": 1,
		"condition": 1,
		"observation-vital-signs": 2
	},
	"TWCORE-ER-002": {
		"patient": 1,
		"organization": 1,
		"encounter": 1,
		"practitionerrole": 1,
		"practitioner": 1,
		"condition": 1,
		"observation-vital-signs": 2,
		"observation-laboratory-result": 1,
		"procedure": 1
	},
	"TWCORE-ER-003": {
		"patient": 1,
		"organization": 1,
		"encounter": 1,
		"practitionerrole": 1,
		"practitioner": 1,
		"condition": 1,
		"observation-laboratory-result": 1,
		"procedure": 1,
		"diagnosticreport": 1,
		"imagingstudy": 1,
		"medicationrequest": 1,
		"medication": 1
	},
	"TWCORE-IPD-001": {
		"patient": 1,
		"organization": 1,
		"encounter": 1,
		"practitionerrole": 1,
		"practitioner": 1,
		"condition": 1,
		"procedure": 1
	},
	"TWCORE-IPD-002": {
		"patient": 1,
		"organization": 1,
		"encounter": 1,
		"practitionerrole": 1,
		"practitioner": 1,
		"condition": 1,
		"observation-vital-signs": 3,
		"observation-laboratory-result": 2
	},
	"TWCORE-IPD-003": {
		"patient": 1,
		"organization": 1,
		"encounter": 1,
		"practitionerrole": 1,
		"practitioner": 1,
		"condition": 1,
		"observation-vital-signs": 3,
		"observation-laboratory-result": 3,
		"procedure": 2,
		"diagnosticreport": 2,
		"imagingstudy": 1,
		"medicationrequest": 3,
		"medication": 3
	},
	"TWCORE-OPD-001": {
		"patient": 1,
		"organization": 1,
		"encounter": 1,
		"practitionerrole": 1,
		"practitioner": 1,
		"condition": 1
	},
	"TWCORE-OPD-002": {
		"patient": 1,
		"organization": 1,
		"encounter": 1,
		"practitionerrole": 1,
		"practitioner": 1,
		"condition": 1,
		"allergyintolerance": 1
	},
	"TWCORE-OPD-003": {
		"patient": 1,
		"organization": 1,
		"encounter": 3,
		"practitionerrole": 1,
		"practitioner": 1,
		"condition": 3
	},
	"TWCORE-OPD-004": {
		"patient": 1,
		"organization": 1,
		"encounter": 1,
		"practitionerrole": 1,
		"practitioner": 1,
		"condition": 1,
		"observation-vital-signs": 2,
		"observation-laboratory-result": 1
	},
	"TWCORE-OPD-005": {
		"patient": 1,
		"organization": 1,
		"encounter": 1,
		"practitionerrole": 1,
		"practitioner": 1,
		"condition": 1,
		"observation-vital-signs": 2,
		"observation-laboratory-result": 2
	},
	"TWCORE-OPD-006": {
		"patient": 1,
		"organization": 1,
		"encounter": 3,
		"practitionerrole": 1,
		"practitioner": 1,
		"condition": 1,
		"observation-vital-signs": 3,
		"observation-laboratory-result": 1
	},
	"TWCORE-OPD-007": {
		"patient": 1,
		"organization": 1,
		"encounter": 1,
		"practitionerrole": 1,
		"practitioner": 1,
		"condition": 1,
		"observation-vital-signs": 1,
		"observation-laboratory-result": 1,
		"diagnosticreport": 1,
		"medicationrequest": 1,
		"medication": 1
	},
	"TWCORE-OPD-008": {
		"patient": 1,
		"organization": 1,
		"encounter": 1,
		"practitionerrole": 1,
		"practitioner": 1,
		"condition": 1,
		"allergyintolerance": 1,
		"observation-vital-signs": 1,
		"observation-laboratory-result": 2,
		"diagnosticreport": 1,
		"medicationrequest": 1,
		"medication": 1
	},
	"SC1": {
		"hah-patient": 1,
		"hah-organization": 1,
		"hah-practitioner": 2,
		"hah-practitionerrole": 2,
		"hah-episodeofcare": 1,
		"hah-admission-encounter": 1,
		"hah-visit-encounter": 1,
		"hah-condition": 5,
		"hah-vital-signs": 4,
		"hah-clinicalimpression": 1
	},
	"SC2": {
		"hah-patient": 1,
		"hah-organization": 1,
		"hah-practitioner": 2,
		"hah-practitionerrole": 2,
		"hah-episodeofcare": 1,
		"hah-admission-encounter": 1,
		"hah-visit-encounter": 2,
		"hah-condition": 2,
		"hah-vital-signs": 5,
		"hah-medicationrequest": 5,
		"hah-medicationadministration": 3,
		"hah-procedure": 1,
		"hah-observation-lab": 3,
		"hah-diagnosticreport": 2
	},
	"SC3": {
		"hah-patient": 1,
		"hah-organization": 1,
		"hah-practitioner": 2,
		"hah-practitionerrole": 2,
		"hah-episodeofcare": 1,
		"hah-admission-encounter": 1,
		"hah-visit-encounter": 2,
		"hah-careplan": 2,
		"hah-visit-task": 2,
		"hah-communication": 2
	},
	"TWCORE-OPD-009": {
		"patient": 1,
		"organization": 1,
		"encounter": 3,
		"practitionerrole": 1,
		"practitioner": 1,
		"condition": 2,
		"observation-vital-signs": 3,
		"observation-laboratory-result": 2,
		"diagnosticreport": 1,
		"medicationrequest": 2,
		"medication": 2
	}
};

test('migrated dataset scenarios resolve to explicit fixture counts', async () => {
	const repoRoot = path.resolve(import.meta.dirname, '../../..');
	const assets = await buildGeneratedAssets(path.join(repoRoot, 'dataset'));
	const scenarioIndex = JSON.parse(assets.assets.get('/data/scenario-index.json') ?? '{}') as {
		scenarios?: Array<{ id: string }>;
	};
	const scenarioIds = scenarioIndex.scenarios?.map((scenario) => scenario.id).sort() ?? [];

	assert.deepEqual(scenarioIds, Object.keys(EXPECTED_SCENARIO_COUNTS).sort());

	for (const [scenarioId, expectedCounts] of Object.entries(EXPECTED_SCENARIO_COUNTS)) {
		const sourceAsset = assets.assets.get(`/data/zh/scenarios/${encodeURIComponent(scenarioId)}/source.json`);

		assert.ok(sourceAsset, `missing source asset for ${scenarioId}`);

		const sourceResult = JSON.parse(sourceAsset) as {
			resources: Record<string, unknown[]>;
			warnings?: string[];
		};
		const actualCounts = Object.fromEntries(
			Object.entries(sourceResult.resources).map(([resourceType, resources]) => [resourceType, resources.length]),
		);

		assert.deepEqual(actualCounts, expectedCounts, scenarioId);
		assert.equal(sourceResult.warnings, undefined, scenarioId);
	}
});

test('SC1 through SC3 use the selected HAH patient and retain shared clinical IDs', async () => {
	const { assets } = await buildGeneratedAssets(path.resolve(import.meta.dirname, '../../../dataset'));
	assert.equal(new Set(hahPatients.map(({ id }) => id)).size, 20);

	const visitIds = new Set<string>();
	const episodeIdentifiers = new Set<string>();
	const carePlanIds = new Set<string>();
	for (const { id } of hahPatients) {
		const sharedTypes = ['hah-patient', 'hah-episodeofcare', 'hah-admission-encounter', 'hah-visit-encounter', 'hah-condition', 'hah-vital-signs'];
		const sharedIds: Record<string, string[]>[] = [];
		for (const scenario of ['SC1', 'SC2', 'SC3']) {
			const base = `/data/zh/scenarios/${scenario}/patients/${id}`;
			const sourceJson = assets.get(`${base}/source.json`);
			const bundleJson = assets.get(`${base}/bundle.json`);
			assert.ok(sourceJson && bundleJson, `${scenario}/${id}`);
			const source = JSON.parse(sourceJson);
			const bundle = JSON.parse(bundleJson);
			assert.equal(source.scenarioId, scenario);
			assert.deepEqual(source.resources['hah-patient'].map((patient: { id: string }) => patient.id), [id]);
			for (const records of Object.values(source.resources) as Array<Array<Record<string, unknown>>>) {
				for (const record of records) {
					if ('patientId' in record) assert.equal(record.patientId, id);
				}
			}
			const conditions = source.resources['hah-condition'] ?? [];
			const visits = new Set<string>(source.resources['hah-visit-encounter'].map((visit: { id: string }) => visit.id));
			for (const visitId of visits) assert.match(visitId, /^visit-encounter-\d{3,}$/u);
			for (const condition of conditions) assert.ok(visits.has(condition.encounterId));
			const patient = bundle.entry.find((entry: { resource: { resourceType: string } }) => entry.resource.resourceType === 'Patient');
			assert.ok(patient);
			if (scenario === 'SC3') {
				const plans = source.resources['hah-careplan'];
				const episode = source.resources['hah-episodeofcare'][0];
				const planIds = new Set(plans.map((plan: { id: string }) => plan.id));
				assert.equal(planIds.size, 2);
				for (const plan of plans) {
					carePlanIds.add(plan.id);
					assert.equal(plan.episodeId, episode.id);
					assert.ok(visits.has(plan.encounterId));
				}
				for (const handover of source.resources['hah-communication']) assert.ok(planIds.has(handover.basedOnId));
				for (const task of source.resources['hah-visit-task']) assert.ok(planIds.has(task.focusId));
				for (const entry of bundle.entry) {
					if (['CarePlan', 'Communication'].includes(entry.resource.resourceType)) {
						assert.equal(entry.resource.subject.reference, patient.fullUrl);
					}
					if (entry.resource.resourceType === 'Task') assert.equal(entry.resource.for.reference, patient.fullUrl);
				}
			} else {
				const condition = bundle.entry.find((entry: { resource: { resourceType: string } }) => entry.resource.resourceType === 'Condition');
				assert.ok(condition);
				assert.equal(condition.resource.subject.reference, patient.fullUrl);
			}
			sharedIds.push(Object.fromEntries(sharedTypes.map((type) => [
				type,
				(source.resources[type] ?? []).map((resource: { id: string }) => resource.id),
			])));
			if (scenario === 'SC1') {
				visitIds.add(conditions[0].encounterId);
				episodeIdentifiers.add(source.resources['hah-episodeofcare'][0].identifierValue);
			}
		}
		const [initial, followup, handover] = sharedIds;
		for (const type of sharedTypes) {
			const sharedCount = Math.min(initial[type].length, followup[type].length);
			assert.deepEqual(initial[type].slice(0, sharedCount), followup[type].slice(0, sharedCount), `${id}: ${type}`);
			if (handover[type].length) assert.deepEqual(handover[type], followup[type], `${id} SC3: ${type}`);
		}
	}
	assert.equal(visitIds.size, 20);
	assert.equal(episodeIdentifiers.size, 20);
	assert.equal(carePlanIds.size, 40);
});
