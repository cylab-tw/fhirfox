import assert from 'node:assert/strict';
import test from 'node:test';

import {
	getBundlePreviewResourceItemsWithDisplays,
	getSourcePreviewResourceItems,
	isLowReadabilityIdentifier,
} from '../src/lib/resource-preview.js';
import {
	createScenarioBrowserJsonViewerExtensionsForValue,
	getSourceResourceLinkTarget,
} from '../src/helpers/scenario-browser/json-viewer-adapter.js';
import { formatSourceResourceType } from '../src/lib/source-resource-display.js';
import { attachScenarioResourceMapping } from '../src/resource-mapping.js';

test('official ACAH card numbering follows each resource type and leaves source IDs intact', () => {
	const orderedResources = [
		{ id: 'episodeofcare-007', __resourceType: 'hah-episodeofcare' },
		{ id: 'admission-encounter-007', __resourceType: 'hah-admission-encounter' },
		{ id: 'visit-encounter-013', __resourceType: 'hah-visit-encounter' },
		{ id: 'condition-086', __resourceType: 'hah-condition' },
		{ id: 'vital-signs-081', __resourceType: 'hah-vital-signs' },
		{ id: 'condition-089', __resourceType: 'hah-condition' },
		{ id: 'vital-signs-084', __resourceType: 'hah-vital-signs' },
		{ id: 'clinicalimpression-017', __resourceType: 'hah-clinicalimpression' },
	];
	const scenario = (records: typeof orderedResources) => ({
		scenarioId: 'SC1',
		resources: {},
		orderedResources: records,
		meta: { directMatchCount: records.length, expandedMatchCount: records.length, totalResources: records.length },
	});
	const initial = getSourcePreviewResourceItems(scenario(orderedResources), {}, 'zh-TW', true);
	assert.deepEqual(initial.map(item => item.displayTitle), [
		'EpisodeOfCare/1', 'Encounter/1', 'Encounter/2', 'Condition/1', 'Observation/1', 'Condition/2', 'Observation/2', 'ClinicalImpression/1',
	]);
	assert.deepEqual(initial.map(item => item.resource.id), orderedResources.map(resource => resource.id));
	assert.equal(getSourcePreviewResourceItems(scenario([orderedResources[5]]), {}, 'zh-TW', true)[0].displayTitle, 'Condition/1');
	assert.equal(getSourcePreviewResourceItems(scenario(orderedResources))[0].displayTitle, undefined);
});

test('ACAH Observation cards tell vital signs and laboratory apart in both languages', () => {
	const orderedResources = [
		{ id: 'vital-signs-001', __resourceType: 'hah-vital-signs' },
		{ id: 'observation-lab-001', __resourceType: 'hah-observation-lab' },
	];
	const scenario = {
		scenarioId: 'SC2',
		resources: {},
		orderedResources,
		meta: { directMatchCount: 2, expandedMatchCount: 2, totalResources: 2 },
	};
	const zh = getSourcePreviewResourceItems(scenario, {}, 'zh-TW', true);
	assert.deepEqual(zh.map(item => [item.displayTitle, item.subtitle]), [
		['Observation/1', '生命徵象'],
		['Observation/2', '檢驗'],
	]);
	const en = getSourcePreviewResourceItems(scenario, {}, 'en', true);
	assert.deepEqual(en.map(item => item.subtitle), ['Vital signs', 'Laboratory']);
});

test('source preview items preserve explicit source mapping keys', () => {
	const result = attachScenarioResourceMapping(
		{
			scenarioId: 'test',
			resources: {
				patient: [{ id: '3', __resourceType: 'patient', name: 'Pat' }],
				encounter: [{ id: '5', __resourceType: 'encounter', status: 'finished' }],
			},
			orderedResources: [
				{ id: '3', __resourceType: 'patient', name: 'Pat' },
				{ id: '5', __resourceType: 'encounter', status: 'finished' },
			],
			meta: {
				directMatchCount: 1,
				expandedMatchCount: 2,
				totalResources: 2,
			},
		},
		{
			orderedSourceKeys: ['patient/3', 'encounter/5'],
			bundleEntrySourceKeys: ['patient/3', 'encounter/5'],
		},
	);

	const items = getSourcePreviewResourceItems(result);

	assert.deepEqual(
		items.map((item) => item.sourceKey),
		['patient/3', 'encounter/5'],
	);
});

test('FHIR reference docs resolve through normalized converter paths', () => {
	const link = getSourceResourceLinkTarget(
		'reference',
		['root', 'subject', 'reference'],
		'urn:uuid:9a9f5cf1-bf55-4f7b-a8c4-d04c9fbf7e7b',
		{ reference: 'urn:uuid:9a9f5cf1-bf55-4f7b-a8c4-d04c9fbf7e7b' },
		'encounter',
		{
			'encounter.subject.reference': {
				description: 'Subject reference',
				reference: 'patient',
			},
		},
	);

	assert.equal(link, 'patient/urn:uuid:9a9f5cf1-bf55-4f7b-a8c4-d04c9fbf7e7b');
});

test('field docs show one relevant FHIR path and required metadata', () => {
	const extensions = createScenarioBrowserJsonViewerExtensionsForValue({
		value: {
			resourceType: 'Patient',
			identifier: [{ value: 'MR123' }],
		},
		sourceFieldDocs: {
			'patient.identifier.value': {
				description: '病歷號。',
				required: true,
				fhirMapping:
					'Patient.identifier[0].value, Patient.identifier[0].use, Patient.identifier[0].type.coding[0].system',
			},
		},
		sourceCodeDisplayMap: {},
		docsEnabled: true,
		showCodeDisplayValues: false,
	});

	const doc = extensions.resolveFieldDoc?.({
		keyName: 'value',
		keys: ['root', 'identifier', 0, 'value'],
		value: 'MR123',
		parentValue: { value: 'MR123' },
	} as never);

	assert.deepEqual(doc, {
		description: '病歷號。',
		metadata: [
			{ label: 'FHIR', value: 'Patient.identifier[0].value' },
			{ label: '必填', value: '是' },
		],
	});
});

test('FHIR bundle reference annotations show target resource names for urn fullUrls', () => {
	const extensions = createScenarioBrowserJsonViewerExtensionsForValue({
		value: {
			resourceType: 'Bundle',
			type: 'collection',
			entry: [
				{
					fullUrl: 'urn:uuid:9a9f5cf1-bf55-4f7b-a8c4-d04c9fbf7e7b',
					resource: { resourceType: 'Patient' },
				},
			],
		},
		sourceFieldDocs: {},
		sourceCodeDisplayMap: {},
		docsEnabled: true,
		showCodeDisplayValues: false,
	});

	const annotations = extensions.resolveAnnotations?.({
		keyName: 'reference',
		keys: ['root', 'entry', 1, 'resource', 'subject', 'reference'],
		value: 'urn:uuid:9a9f5cf1-bf55-4f7b-a8c4-d04c9fbf7e7b',
		parentValue: { reference: 'urn:uuid:9a9f5cf1-bf55-4f7b-a8c4-d04c9fbf7e7b' },
	} as never);

	assert.deepEqual(annotations, [
		{
			type: 'text',
			text: 'Patient',
			title: 'Patient',
			key: 'fhir-reference:Patient:urn:uuid:9a9f5cf1-bf55-4f7b-a8c4-d04c9fbf7e7b',
		},
	]);
});

test('bundle preview items follow explicit source-key ordering', () => {
	const bundle = attachScenarioResourceMapping(
		{
			resourceType: 'Bundle',
			type: 'collection',
			entry: [
				{ resource: { resourceType: 'Encounter', id: '5', status: 'finished' } },
				{ resource: { resourceType: 'Patient', id: '3', gender: 'male' } },
				{ resource: { resourceType: 'Encounter', id: '6', status: 'finished' } },
			],
		},
		{
			orderedSourceKeys: ['patient/3', 'encounter/5', 'encounter/6'],
			bundleEntrySourceKeys: ['encounter/5', 'patient/3', 'encounter/6'],
		},
	);

	const items = getBundlePreviewResourceItemsWithDisplays(bundle);

	assert.deepEqual(
		items.map((item) => item.sourceKey),
		['patient/3', 'encounter/5', 'encounter/6'],
	);
	assert.deepEqual(
		items.map((item) => item.resourceType),
		['Patient', 'Encounter', 'Encounter'],
	);
});

test('source preview subtitles prefer display text and dedupe repeated values', () => {
	const result = attachScenarioResourceMapping(
		{
			scenarioId: 'test',
			resources: {
				patient: [{ id: '3', __resourceType: 'patient', name: 'Pat', gender: 'male', birthday: '1980-01-01' }],
				encounter: [
					{ id: '5', __resourceType: 'encounter', serviceType: 'emergency', class: 'EMER', status: 'finished' },
				],
			},
			orderedResources: [
				{ id: '3', __resourceType: 'patient', name: 'Pat', gender: 'male', birthday: '1980-01-01' },
				{ id: '5', __resourceType: 'encounter', serviceType: 'emergency', class: 'EMER', status: 'finished' },
			],
			meta: {
				directMatchCount: 1,
				expandedMatchCount: 2,
				totalResources: 2,
			},
		},
		{
			orderedSourceKeys: ['patient/3', 'encounter/5'],
			bundleEntrySourceKeys: ['patient/3', 'encounter/5'],
		},
	);

	const items = getSourcePreviewResourceItems(result, {
		'patient.gender:male': { zh: '男性', en: '男性' },
		'encounter.serviceType:emergency': { zh: '急診', en: '急診' },
		'encounter.class:EMER': { zh: '急診', en: '急診' },
		'encounter.status:finished': { zh: '已完成', en: '已完成' },
	});

	assert.equal(items[0]?.title, '3');
	assert.equal(items[0]?.subtitle, 'Pat · 男性 · 1980-01-01');
	assert.equal(items[1]?.title, '5');
	assert.equal(items[1]?.subtitle, '急診 · 已完成');
});

test('source preview titles format multiword FHIR resource types', () => {
	assert.equal(formatSourceResourceType('practitionerrole'), 'PractitionerRole');
	assert.equal(formatSourceResourceType('medicationrequest'), 'MedicationRequest');
	assert.equal(formatSourceResourceType('diagnosticreport'), 'DiagnosticReport');
	assert.equal(formatSourceResourceType('imagingstudy'), 'ImagingStudy');
	assert.equal(formatSourceResourceType('allergyintolerance'), 'AllergyIntolerance');
});

test('source preview subtitles cover medication and report resources', () => {
	const result = attachScenarioResourceMapping(
		{
			scenarioId: 'test',
			resources: {
				medication: [{ id: 'med-1', __resourceType: 'medication', code: 'Med-0001', display: 'Acetaminophen 500 mg' }],
				medicationrequest: [
					{
						id: 'rx-1',
						__resourceType: 'medicationrequest',
						dosageText: 'Take one tablet daily',
						doseValue: 1,
						doseCode: '{tbl}',
						status: 'active',
					},
				],
				diagnosticreport: [
					{
						id: 'rep-1',
						__resourceType: 'diagnosticreport',
						reportCode: 'Rep-0007',
						categoryCode: 'RAD',
						status: 'final',
					},
				],
				imagingstudy: [
					{
						id: 'img-1',
						__resourceType: 'imagingstudy',
						studyDescription: 'Chest X-ray',
						modalityCode: 'DX',
						status: 'available',
					},
				],
			},
			orderedResources: [
				{ id: 'med-1', __resourceType: 'medication', code: 'Med-0001', display: 'Acetaminophen 500 mg' },
				{
					id: 'rx-1',
					__resourceType: 'medicationrequest',
					dosageText: 'Take one tablet daily',
					doseValue: 1,
					doseCode: '{tbl}',
					status: 'active',
				},
				{
					id: 'rep-1',
					__resourceType: 'diagnosticreport',
					reportCode: 'Rep-0007',
					categoryCode: 'RAD',
					status: 'final',
				},
				{
					id: 'img-1',
					__resourceType: 'imagingstudy',
					studyDescription: 'Chest X-ray',
					modalityCode: 'DX',
					status: 'available',
				},
			],
			meta: {
				directMatchCount: 4,
				expandedMatchCount: 4,
				totalResources: 4,
			},
		},
		{
			orderedSourceKeys: ['medication/med-1', 'medicationrequest/rx-1', 'diagnosticreport/rep-1', 'imagingstudy/img-1'],
			bundleEntrySourceKeys: [
				'medication/med-1',
				'medicationrequest/rx-1',
				'diagnosticreport/rep-1',
				'imagingstudy/img-1',
			],
		},
	);

	const items = getSourcePreviewResourceItems(result, {
		'medication.code:Med-0001': { zh: 'Acetaminophen 500 mg', en: 'Acetaminophen 500 mg' },
		'medicationrequest.doseCode:{tbl}': { zh: 'tablet', en: 'tablet' },
		'medicationrequest.status:active': { zh: 'Active', en: 'Active' },
		'diagnosticreport.reportCode:Rep-0007': { zh: 'Chest imaging report', en: 'Chest imaging report' },
		'diagnosticreport.categoryCode:RAD': { zh: 'Radiology', en: 'Radiology' },
		'diagnosticreport.status:final': { zh: 'Final', en: 'Final' },
		'imagingstudy.modalityCode:DX': { zh: 'Digital Radiography', en: 'Digital Radiography' },
		'imagingstudy.status:available': { zh: 'Available', en: 'Available' },
	});

	assert.equal(items[0]?.subtitle, 'Acetaminophen 500 mg');
	assert.equal(items[1]?.subtitle, 'Take one tablet daily · 1 tablet · Active');
	assert.equal(items[2]?.subtitle, 'Chest imaging report · Radiology · Final');
	assert.equal(items[3]?.subtitle, 'Chest X-ray · Digital Radiography · Available');
});

test('bundle preview subtitles prefer display text for scalar coded fields', () => {
	const bundle = attachScenarioResourceMapping(
		{
			resourceType: 'Bundle',
			type: 'collection',
			entry: [
				{ resource: { resourceType: 'Patient', id: '3', gender: 'male', birthDate: '1980-01-01' } },
				{
					resource: {
						resourceType: 'Encounter',
						id: '5',
						status: 'finished',
						class: { code: 'EMER', display: '急診' },
						serviceType: { coding: [{ code: 'emergency', display: '急診' }] },
					},
				},
			],
		},
		{
			orderedSourceKeys: ['patient/3', 'encounter/5'],
			bundleEntrySourceKeys: ['patient/3', 'encounter/5'],
		},
	);

	const items = getBundlePreviewResourceItemsWithDisplays(bundle, {
		'patient.gender:male': { zh: '男性', en: '男性' },
		'encounter.status:finished': { zh: '已完成', en: '已完成' },
	});

	assert.equal(items[0]?.title, '3');
	assert.equal(items[0]?.subtitle, '男性 · 1980-01-01');
	assert.equal(items[1]?.title, '5');
	assert.equal(items[1]?.subtitle, '急診 · 已完成');
});

test('bundle preview titles use primary identifier when resource id is omitted', () => {
	const bundle = {
		resourceType: 'Bundle' as const,
		type: 'collection' as const,
		entry: [
			{
				resource: {
					resourceType: 'Patient',
					identifier: [
						{ value: '1', system: 'https://www.tph.mohw.gov.tw' },
						{ value: 'M139140596', system: 'http://www.moi.gov.tw' },
					],
				},
			},
			{ resource: { resourceType: 'Observation' } },
		],
	};

	const items = getBundlePreviewResourceItemsWithDisplays(bundle);

	assert.equal(items[0]?.title, '1');
	assert.equal(items[1]?.title, '');
});

test('preview titles suppress UUID-like identifiers for readability', () => {
	const uuid = '9a9f5cf1-bf55-4f7b-a8c4-d04c9fbf7e7b';
	const result = attachScenarioResourceMapping(
		{
			scenarioId: 'test',
			resources: {
				patient: [{ id: uuid, __resourceType: 'patient', name: 'Pat' }],
			},
			orderedResources: [{ id: uuid, __resourceType: 'patient', name: 'Pat' }],
			meta: {
				directMatchCount: 1,
				expandedMatchCount: 1,
				totalResources: 1,
			},
		},
		{
			orderedSourceKeys: [`patient/${uuid}`],
			bundleEntrySourceKeys: [`patient/${uuid}`],
		},
	);

	const sourceItems = getSourcePreviewResourceItems(result);
	assert.equal(sourceItems[0]?.title, '');
	assert.equal(sourceItems[0]?.subtitle, 'Pat');

	const bundleItems = getBundlePreviewResourceItemsWithDisplays({
		resourceType: 'Bundle',
		type: 'collection',
		entry: [
			{
				resource: {
					resourceType: 'Patient',
					id: uuid,
					identifier: [{ value: 'P-001', system: 'https://www.tph.mohw.gov.tw' }],
					name: [{ text: 'Pat' }],
				},
			},
		],
	});
	assert.equal(bundleItems[0]?.title, 'P-001');
});

test('low readability identifier detection covers UUID forms only', () => {
	assert.equal(isLowReadabilityIdentifier('9a9f5cf1-bf55-4f7b-a8c4-d04c9fbf7e7b'), true);
	assert.equal(isLowReadabilityIdentifier('urn:uuid:9a9f5cf1-bf55-4f7b-a8c4-d04c9fbf7e7b'), true);
	assert.equal(isLowReadabilityIdentifier('9a9f5cf1bf554f7ba8c4d04c9fbf7e7b'), true);
	assert.equal(isLowReadabilityIdentifier('patient-001'), false);
	assert.equal(isLowReadabilityIdentifier('P-001'), false);
});
