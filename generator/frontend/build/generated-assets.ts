import {
	assembleBundle,
	attachInternalSourceResourceType,
	convertResource,
	normalizeRuleSet,
	orderFhirResourceFields,
	orderSourceResourceFields,
	readSourceResourceType,
} from '../../converter/src/browser.ts';
import { createHahPatientOverrides, createInMemoryDatasetProvider, isHahPatientScenario, resolveScenario } from '../../dataset/src/index.ts';
import path from 'node:path';
import hahPatients from '../../../dataset/scenarios/hah-patients.json';

import {
	buildSourceFieldDocs,
	loadConverterRows,
	loadPresets,
	loadResourceDefinitions,
	loadScenarioLevelDefinitions,
	loadScenarios,
	toScenarioRecord,
} from './loaders.js';
import { createSourceResourceKey } from '../src/resource-mapping.js';

import type { DatasetProvider, HahPatient, ResolveScenarioOptions, ScenarioDefinition } from '../../dataset/src/index.ts';
import type {
	GeneratedAssetSet,
	ScenarioIndexRecord,
	ScenarioResourceMappingRecord,
	ScenarioResultRecord,
	SourceResource,
} from './types.js';
import type { ConverterRuleSet } from '../../converter/src/browser.ts';

const DATA_BASE_URL = '/data';

export async function buildGeneratedAssets(
	datasetRoot: string,
	appBaseUrl = '/',
	seed = '1234',
): Promise<GeneratedAssetSet> {
	const igName = 'tw.gov.mohw.twcore';
	const igVersion = '1.0.0';
	const generatedAt = new Date().toISOString();
	const resourceTypeDefinitions = await loadResourceDefinitions(`${datasetRoot}/definitions`);
	const presets = await loadPresets(`${datasetRoot}/presets`);
	const converterRows = await loadConverterRows(`${datasetRoot}/converter`, igName);
	const { docs: sourceFieldDocs, order: sourceFieldOrder } = buildSourceFieldDocs(resourceTypeDefinitions, {
		converterRows,
		igName,
		igVersion,
	});
	const sourceCodeDisplayMap = buildSourceCodeDisplayMap(converterRows);
	const levelDefinitions = await loadScenarioLevelDefinitions(`${datasetRoot}/scenarios/levels.json`);
	const scenarios = await loadScenarios(path.join(datasetRoot, '..', 'scenarios'));
	const scenarioRecords = scenarios.map(toScenarioRecord);
	const scenarioSource = scenarios.length > 0 ? 'authored' : 'missing';
	const assets = new Map<string, string>();
	const scenarioIndex: ScenarioIndexRecord = {
		generatedAt,
		scenarioSource,
		levelDefinitions,
		scenarios: scenarioRecords,
	};

	assets.set(`${DATA_BASE_URL}/scenario-index.json`, JSON.stringify(scenarioIndex));
	assets.set(`${DATA_BASE_URL}/source-field-docs.json`, JSON.stringify(sourceFieldDocs));
	assets.set(`${DATA_BASE_URL}/source-code-displays.json`, JSON.stringify(sourceCodeDisplayMap));

	// 每個情境各產生中文、英文兩份 source/bundle——condition.conditionText 這類
	// 自由文字是「建置時」寫進資料本身的，不是渲染時才決定的顯示字串，所以沒辦法
	// 像 sourceCodeDisplayMap 那樣用單一份資料配渲染期的語言切換；mapping.json
	// 只跟資源順序/交叉參照有關，跟文字語言無關，兩種語言共用同一份，不重複產生。
	const LOCALES = ['zh', 'en'] as const;

	if (scenarios.length > 0) {
		const provider = createInMemoryDatasetProvider({
			resourceTypeDefinitions,
			presets,
			codeMappings: converterRows.codeMappings,
		});
		const ruleSet = normalizeRuleSet(converterRows, igName, igVersion);
		ruleSet.sourceFieldOrder = sourceFieldOrder;

		const patientOverrides = createHahPatientOverrides(scenarios, hahPatients);
		async function writeScenario(scenario: ScenarioDefinition, patient?: HahPatient) {
			const encodedScenarioId = encodeURIComponent(scenario.id);
			const assetKey = patient ? `${encodedScenarioId}/patients/${encodeURIComponent(patient.id)}` : encodedScenarioId;
			let mappingWritten = false;
			const fieldOverrides = patient ? patientOverrides(scenario, patient) : undefined;

			for (const locale of LOCALES) {
				const sourceResult = await buildScenarioSourceResult(provider, scenario, ruleSet, { seed, locale, fieldOverrides });
				const { bundle, mapping } = buildScenarioBundle(sourceResult, ruleSet, igName, igVersion);
				assets.set(`${DATA_BASE_URL}/${locale}/scenarios/${assetKey}/source.json`, JSON.stringify(sourceResult));
				assets.set(`${DATA_BASE_URL}/${locale}/scenarios/${assetKey}/bundle.json`, JSON.stringify(bundle));

				if (!mappingWritten) {
					// data source 一律用 zh base 讀 mapping.json（見
					// generated-asset-data-source.ts 的 toScenarioAssetUrl），
					// 這裡要跟那邊的路徑對上。
					assets.set(`${DATA_BASE_URL}/zh/scenarios/${assetKey}/mapping.json`, JSON.stringify(mapping));
					mappingWritten = true;
				}
			}
		}
		for (const scenario of scenarios) {
			await writeScenario(scenario);
			if (isHahPatientScenario(scenario.id)) {
				for (const patient of hahPatients) {
					await writeScenario(scenario, patient);
				}
			}
		}
	}

	return {
		manifest: {
			generatedAt,
			dataSource: {
				kind: 'generated-asset',
				scenarioIndexUrl: toPublicUrl(appBaseUrl, `${DATA_BASE_URL}/scenario-index.json`),
				sourceFieldDocsUrl: toPublicUrl(appBaseUrl, `${DATA_BASE_URL}/source-field-docs.json`),
				sourceCodeDisplayMapUrl: toPublicUrl(appBaseUrl, `${DATA_BASE_URL}/source-code-displays.json`),
				scenarioAssetBaseUrl: {
					zh: toPublicUrl(appBaseUrl, `${DATA_BASE_URL}/zh/scenarios`),
					en: toPublicUrl(appBaseUrl, `${DATA_BASE_URL}/en/scenarios`),
				},
			},
		},
		assets,
	};
}

function buildSourceCodeDisplayMap(
	ruleSetRows: Awaited<ReturnType<typeof loadConverterRows>>,
): Record<string, { zh: string; en: string }> {
	const mappingKeyByField = new Map(
		ruleSetRows.generatorRules.flatMap((row) =>
			row.transformKind === 'code_map' && row.mappingKey ? [[row.path.toLowerCase(), row.mappingKey] as const] : [],
		),
	);
	const displayMap: Record<string, { zh: string; en: string }> = {};

	for (const row of ruleSetRows.codeMappings) {
		// 英文介面要用 target_display，中文介面才用 display_zh_tw——兩者各自
		// 缺值時互相 fallback，避免某個 mapping 只填了一種語言就整個不顯示。
		const zh = row.displayZhTw ?? row.targetDisplay;
		const en = row.targetDisplay ?? row.displayZhTw;

		if (!zh && !en) {
			continue;
		}

		for (const [fieldPath, mappingKey] of mappingKeyByField.entries()) {
			if (mappingKey !== row.mappingKey) {
				continue;
			}

			displayMap[`${fieldPath}:${row.sourceCode}`] = { zh: zh ?? en ?? '', en: en ?? zh ?? '' };
		}
	}

	return displayMap;
}

function toPublicUrl(baseUrl: string, assetPath: string): string {
	const normalizedBaseUrl = normalizeBaseUrl(baseUrl);

	if (normalizedBaseUrl === '/') {
		return assetPath;
	}

	return `${normalizedBaseUrl.replace(/\/$/u, '')}${assetPath}`;
}

function normalizeBaseUrl(baseUrl: string): string {
	if (!baseUrl || baseUrl === '/') {
		return '/';
	}

	const trimmed = baseUrl.trim().replace(/^\/+|\/+$/gu, '');
	return trimmed ? `/${trimmed}/` : '/';
}

async function buildScenarioSourceResult(
	provider: DatasetProvider,
	scenario: ScenarioDefinition,
	ruleSet: ConverterRuleSet,
	options: ResolveScenarioOptions,
): Promise<ScenarioResultRecord> {
	const resolved = await resolveScenario(provider, scenario, options);
	const orderedResources = resolved.resources.map((resource) => {
		const typedResource = attachInternalSourceResourceType(resource.resource, resource.resourceType);
		return attachInternalSourceResourceType(orderSourceResourceFields(typedResource, ruleSet), resource.resourceType);
	});
	const groupedResources = groupSourceResources(orderedResources);

	return {
		scenarioId: scenario.id,
		resources: groupedResources,
		orderedResources,
		graph: resolved.graph,
		warnings: resolved.warnings.length > 0 ? resolved.warnings.map((warning) => warning.message) : undefined,
		meta: {
			directMatchCount: resolved.metadata.stats.explicitResourceCount,
			expandedMatchCount: resolved.metadata.stats.resourceCount,
			totalResources: orderedResources.length,
		},
	};
}

function groupSourceResources(resources: SourceResource[]): Record<string, SourceResource[]> {
	const grouped: Record<string, SourceResource[]> = {};

	for (const resource of resources) {
		const resourceType = readSourceResourceType(resource);
		grouped[resourceType] ??= [];
		grouped[resourceType].push(resource);
	}

	return grouped;
}

function buildScenarioBundle(
	result: ScenarioResultRecord,
	ruleSet: ConverterRuleSet,
	igName: string,
	igVersion: string,
) {
	const sourceKeys = result.orderedResources.map((resource, index) => createSourceResourceKey(resource, index));
	const bundleResources = result.orderedResources.map((resource) =>
		orderFhirResourceFields(
			convertResource(resource, ruleSet, {
				igName,
				igVersion,
			}),
			readSourceResourceType(resource),
			ruleSet,
		),
	);

	const mapping: ScenarioResourceMappingRecord = {
		orderedSourceKeys: sourceKeys,
		bundleEntrySourceKeys: sourceKeys,
	};

	return {
		bundle: assembleBundle(bundleResources, {}),
		mapping,
	};
}
