import ScenarioBrowserApp from './ScenarioBrowserApp.js';

/** 在宅急症（HAH，賽道 4）情境：scenarios/SC1～SC3.yaml */
export const hahScenarioIds = ['SC1', 'SC2', 'SC3'] as const;

export default function HahApp() {
	return <ScenarioBrowserApp showFhirOutput={false} allowedScenarioIds={hahScenarioIds} />;
}
