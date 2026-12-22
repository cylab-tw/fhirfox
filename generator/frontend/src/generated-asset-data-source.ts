import { attachScenarioResourceMapping } from './resource-mapping.js';
import { hydrateScenarioResultResourceTypes } from './source-resource-bridge.js';

import type {
	FhirBundleRecord,
	ScenarioIndexRecord,
	ScenarioResourceMappingRecord,
	ScenarioResultRecord,
	SourceCodeDisplayMap,
	SourceFieldDocRecord,
	StaticAssetDataSourceConfig,
} from './types.js';
import type { ScenarioBrowserDataSource, ScenarioLoadOptions } from './data-source.js';

function resolveLocale(options?: ScenarioLoadOptions): 'zh' | 'en' {
	return options?.locale === 'en' ? 'en' : 'zh';
}

export class GeneratedAssetScenarioBrowserDataSource implements ScenarioBrowserDataSource {
	private readonly cache = new Map<string, Promise<unknown>>();

	constructor(private readonly config: StaticAssetDataSourceConfig) {}

	loadScenarioIndex(): Promise<ScenarioIndexRecord> {
		return this.readJson(this.config.scenarioIndexUrl);
	}

	loadSourceFieldDocs(): Promise<Record<string, SourceFieldDocRecord>> {
		return this.readJson(this.config.sourceFieldDocsUrl);
	}

	loadSourceCodeDisplayMap(): Promise<SourceCodeDisplayMap> {
		return this.readJson(this.config.sourceCodeDisplayMapUrl);
	}

	loadScenario(scenarioId: string, options?: ScenarioLoadOptions): Promise<ScenarioResultRecord> {
		const locale = resolveLocale(options);
		return Promise.all([
			this.readJson<ScenarioResultRecord>(this.toScenarioAssetUrl(scenarioId, 'source.json', locale, options?.patientId)),
			this.readJson<ScenarioResourceMappingRecord>(this.toScenarioAssetUrl(scenarioId, 'mapping.json', 'zh', options?.patientId)),
		]).then(([result, mapping]) => attachScenarioResourceMapping(hydrateScenarioResultResourceTypes(result), mapping));
	}

	loadFhirBundle(scenarioId: string, options?: ScenarioLoadOptions): Promise<FhirBundleRecord> {
		const locale = resolveLocale(options);
		return Promise.all([
			this.readJson<FhirBundleRecord>(this.toScenarioAssetUrl(scenarioId, 'bundle.json', locale, options?.patientId)),
			this.readJson<ScenarioResourceMappingRecord>(this.toScenarioAssetUrl(scenarioId, 'mapping.json', 'zh', options?.patientId)),
		]).then(([bundle, mapping]) => attachScenarioResourceMapping(bundle, mapping));
	}

	private readJson<T>(url: string): Promise<T> {
		const cached = this.cache.get(url);

		if (cached) {
			return cached as Promise<T>;
		}

		const request = fetch(url).then(async (response) => {
			if (!response.ok) {
				throw new Error(`Failed to load ${url}: ${response.status} ${response.statusText}`);
			}

			return (await response.json()) as T;
		});

		this.cache.set(url, request);
		return request;
	}

	private toScenarioAssetUrl(
		scenarioId: string,
		filename: 'source.json' | 'bundle.json' | 'mapping.json',
		locale: 'zh' | 'en',
		patientId?: string,
	): string {
		const patientPath = patientId ? `/patients/${encodeURIComponent(patientId)}` : '';
		return `${this.config.scenarioAssetBaseUrl[locale]}/${encodeURIComponent(scenarioId)}${patientPath}/${filename}`;
	}
}
