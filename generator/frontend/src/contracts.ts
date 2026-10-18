import type { SourceResource } from '@fhirfox/converter/browser';
import type { ResourceRelationGraph } from '@fhirfox-generator/dataset';

export type ScenarioLevel = number;

export interface ScenarioLevelDefinition {
	level: ScenarioLevel;
	label: string;
	title: string;
	englishTitle?: string;
	description?: string;
}

export interface SourceFieldDocRecord {
	description?: string;
	cardinality?: string;
	required?: boolean;
	fhirMapping?: string;
	reference?: string | string[];
}

export interface SourceCodeDisplayEntry {
	zh: string;
	en: string;
}

export type SourceCodeDisplayMap = Record<string, SourceCodeDisplayEntry>;

export interface ScenarioRecord {
	id: string;
	displayName: string;
	type: string;
	summary?: string;
	details?: string;
	level?: ScenarioLevel;
	resources: Record<string, Record<string, unknown> | Array<Record<string, unknown>>>;
}

export interface ScenarioResultRecord {
	scenarioId: string;
	resources: Record<string, SourceResource[]>;
	orderedResources: SourceResource[];
	graph: ResourceRelationGraph;
	warnings?: string[];
	meta: {
		directMatchCount: number;
		expandedMatchCount: number;
		totalResources: number;
	};
}

export interface ScenarioResourceMappingRecord {
	orderedSourceKeys: string[];
	bundleEntrySourceKeys: string[];
}

export interface ScenarioIndexRecord {
	generatedAt: string;
	scenarioSource: 'authored' | 'backend' | 'missing';
	levelDefinitions: ScenarioLevelDefinition[];
	scenarios: ScenarioRecord[];
}

export interface BackendDataSourceConfig {
	kind: 'backend';
	apiBaseUrl: string;
	defaultSeed?: string;
}

export interface StaticAssetDataSourceConfig {
	kind: 'generated-asset';
	scenarioIndexUrl: string;
	sourceFieldDocsUrl: string;
	sourceCodeDisplayMapUrl: string;
	/** Per-language base URL for per-scenario source/bundle assets (`mapping.json` is locale-independent and always read from `zh`). */
	scenarioAssetBaseUrl: { zh: string; en: string };
}

export type AppDataSourceConfig = BackendDataSourceConfig | StaticAssetDataSourceConfig;

export interface AppManifest {
	generatedAt: string;
	dataSource: AppDataSourceConfig;
}
