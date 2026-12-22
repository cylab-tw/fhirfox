import { useEffect, useMemo, useState } from 'react';
import { isHahPatientScenario } from '@fhirfox-generator/dataset';

import type {
	FhirBundleRecord,
	ScenarioLevelDefinition,
	ScenarioRecord,
	ScenarioResultRecord,
	SourceCodeDisplayMap,
	SourceFieldDocRecord,
} from '../types.js';
import type { ScenarioBrowserDataSource } from '../data-source.js';

interface ScenarioBrowserState {
	scenarioSource: 'authored' | 'backend' | 'missing';
	levelDefinitions: ScenarioLevelDefinition[];
	scenarios: ScenarioRecord[];
	sourceFieldDocs: Record<string, SourceFieldDocRecord>;
	sourceCodeDisplayMap: SourceCodeDisplayMap;
	selectedScenarioId: string;
	selectedScenario: ScenarioRecord | null;
	selectedScenarioResult: ScenarioResultRecord | null;
	selectedBundle: FhirBundleRecord | null;
	scenariosLoading: boolean;
	sourceFieldDocsLoading: boolean;
	scenarioLoading: boolean;
	bundleLoading: boolean;
	scenariosError: string | null;
	sourceFieldDocsError: string | null;
	scenarioError: string | null;
	bundleError: string | null;
	setSelectedScenarioId: (scenarioId: string) => void;
}

export function useScenarioBrowser(
	dataSource: ScenarioBrowserDataSource,
	preferredScenarioId?: string | null,
	preferredScenarioSeed?: string | null,
	loadBundle?: boolean,
	allowedScenarioIds?: readonly string[],
	locale: 'zh' | 'en' = 'zh',
	excludedScenarioIds?: readonly string[],
	patientId?: string,
): ScenarioBrowserState {
	const allowedScenarioIdsKey = allowedScenarioIds?.join('\u0000');
	const excludedScenarioIdsKey = excludedScenarioIds?.join('\u0000');
	const [scenarios, setScenarios] = useState<ScenarioRecord[]>([]);
	const [scenarioSource, setScenarioSource] = useState<'authored' | 'backend' | 'missing'>('missing');
	const [levelDefinitions, setLevelDefinitions] = useState<ScenarioLevelDefinition[]>([]);
	const [sourceFieldDocs, setSourceFieldDocs] = useState<Record<string, SourceFieldDocRecord>>({});
	const [sourceCodeDisplayMap, setSourceCodeDisplayMap] = useState<SourceCodeDisplayMap>({});
	const [selectedScenarioId, setSelectedScenarioId] = useState<string>('');
	const selectedPatientId = isHahPatientScenario(selectedScenarioId) ? patientId : undefined;
	const [selectedScenarioResult, setSelectedScenarioResult] = useState<ScenarioResultRecord | null>(null);
	const [selectedBundle, setSelectedBundle] = useState<FhirBundleRecord | null>(null);
	const [scenariosLoading, setScenariosLoading] = useState(true);
	const [sourceFieldDocsLoading, setSourceFieldDocsLoading] = useState(true);
	const [scenarioLoading, setScenarioLoading] = useState(false);
	const [bundleLoading, setBundleLoading] = useState(false);
	const [scenariosError, setScenariosError] = useState<string | null>(null);
	const [sourceFieldDocsError, setSourceFieldDocsError] = useState<string | null>(null);
	const [scenarioError, setScenarioError] = useState<string | null>(null);
	const [bundleError, setBundleError] = useState<string | null>(null);
	const selectedScenario = useMemo(
		() => scenarios.find((scenario) => scenario.id === selectedScenarioId) ?? null,
		[scenarios, selectedScenarioId],
	);

	useEffect(() => {
		let cancelled = false;

		async function loadScenarioIndex() {
			setScenariosLoading(true);
			setScenariosError(null);

			try {
				const index = await dataSource.loadScenarioIndex();

				if (cancelled) {
					return;
				}

				const allowedScenarios = allowedScenarioIdsKey
					? index.scenarios.filter((scenario) => allowedScenarioIdsKey.split('\u0000').includes(scenario.id))
					: index.scenarios;
				const availableScenarios = excludedScenarioIdsKey
					? allowedScenarios.filter((scenario) => !excludedScenarioIdsKey.split('\u0000').includes(scenario.id))
					: allowedScenarios;

				setScenarios(availableScenarios);
				setScenarioSource(index.scenarioSource);
				setLevelDefinitions(index.levelDefinitions);
				setSelectedScenarioId(resolveScenarioId(availableScenarios, preferredScenarioId));
				setScenariosLoading(false);
			} catch (loadError) {
				if (!cancelled) {
					setScenariosError(asMessage(loadError, 'Failed to load scenarios.'));
					setScenariosLoading(false);
				}
			}
		}

		void loadScenarioIndex();

		return () => {
			cancelled = true;
		};
	}, [allowedScenarioIdsKey, excludedScenarioIdsKey, dataSource]);

	useEffect(() => {
		let cancelled = false;

		async function loadCodeDisplayMap() {
			try {
				const displayMap = await dataSource.loadSourceCodeDisplayMap();

				if (cancelled) {
					return;
				}

				setSourceCodeDisplayMap(displayMap);
			} catch {
				if (!cancelled) {
					setSourceCodeDisplayMap({});
				}
			}
		}

		void loadCodeDisplayMap();

		return () => {
			cancelled = true;
		};
	}, [dataSource]);

	useEffect(() => {
		let cancelled = false;

		async function loadDocs() {
			setSourceFieldDocsLoading(true);
			setSourceFieldDocsError(null);

			try {
				const docs = await dataSource.loadSourceFieldDocs();

				if (cancelled) {
					return;
				}

				setSourceFieldDocs(docs);
				setSourceFieldDocsLoading(false);
			} catch (loadError) {
				if (!cancelled) {
					setSourceFieldDocsError(asMessage(loadError, 'Failed to load source field docs.'));
					setSourceFieldDocsLoading(false);
				}
			}
		}

		void loadDocs();

		return () => {
			cancelled = true;
		};
	}, [dataSource]);

	useEffect(() => {
		if (scenarios.length === 0) {
			return;
		}

		const nextScenarioId = resolveScenarioId(scenarios, preferredScenarioId);

		if (nextScenarioId && nextScenarioId !== selectedScenarioId) {
			setSelectedScenarioId(nextScenarioId);
		}
	}, [preferredScenarioId, scenarios, selectedScenarioId]);

	useEffect(() => {
		if (!selectedScenarioId) {
			setSelectedScenarioResult(null);
			setSelectedBundle(null);
			return;
		}

		let cancelled = false;
		setScenarioLoading(true);
		setScenarioError(null);
		setSelectedScenarioResult(null);
		setSelectedBundle(null);

		async function loadScenarioResult() {
			try {
				const scenarioResult = await dataSource.loadScenario(selectedScenarioId, {
					seed: preferredScenarioSeed,
					locale,
					patientId: selectedPatientId,
				});

				if (cancelled) {
					return;
				}

				setSelectedScenarioResult(scenarioResult);
				setScenarioLoading(false);
			} catch (loadError) {
				if (!cancelled) {
					setSelectedScenarioResult(null);
					setScenarioError(asMessage(loadError, 'Failed to resolve the selected scenario.'));
					setScenarioLoading(false);
				}
			}
		}

		setBundleError(null);
		setBundleLoading(false);
		void loadScenarioResult();

		return () => {
			cancelled = true;
		};
	}, [dataSource, preferredScenarioSeed, selectedScenarioId, selectedPatientId, locale]);

	useEffect(() => {
		if (!selectedScenarioId || !loadBundle) {
			return;
		}

		let cancelled = false;
		setBundleLoading(true);
		setBundleError(null);

		async function loadBundleResult() {
			try {
				const bundle = await dataSource.loadFhirBundle(selectedScenarioId, {
					seed: preferredScenarioSeed,
					locale,
					patientId: selectedPatientId,
				});

				if (cancelled) {
					return;
				}

				setSelectedBundle(bundle);
				setBundleLoading(false);
			} catch (loadError) {
				if (!cancelled) {
					setSelectedBundle(null);
					setBundleError(asMessage(loadError, 'Failed to load the FHIR bundle.'));
					setBundleLoading(false);
				}
			}
		}

		void loadBundleResult();

		return () => {
			cancelled = true;
		};
	}, [dataSource, preferredScenarioSeed, selectedScenarioId, selectedPatientId, loadBundle, locale]);

	return {
		scenarioSource,
		levelDefinitions,
		scenarios,
		sourceFieldDocs,
		sourceCodeDisplayMap,
		selectedScenarioId,
		selectedScenario,
		selectedScenarioResult:
			selectedScenarioResult?.scenarioId === selectedScenarioId &&
			(!selectedPatientId || selectedScenarioResult.resources['hah-patient']?.[0]?.id === selectedPatientId)
				? selectedScenarioResult
				: null,
		selectedBundle,
		scenariosLoading,
		sourceFieldDocsLoading,
		scenarioLoading,
		bundleLoading,
		scenariosError,
		sourceFieldDocsError,
		scenarioError,
		bundleError,
		setSelectedScenarioId,
	};
}

function resolveScenarioId(scenarios: ScenarioRecord[], preferredScenarioId?: string | null): string {
	if (preferredScenarioId && scenarios.some((scenario) => scenario.id === preferredScenarioId)) {
		return preferredScenarioId;
	}

	return scenarios[0]?.id ?? '';
}

function asMessage(error: unknown, fallback: string): string {
	return error instanceof Error ? error.message : fallback;
}
