import ScenarioBrowserApp from './ScenarioBrowserApp.js';
import hahPatients from '../../../dataset/scenarios/hah-patients.json';

/** 在宅急症（ACAH，賽道 4）情境：scenarios/SC1～SC3.yaml */
export const hahScenarioIds = ['SC1', 'SC2', 'SC3'] as const;
const patientOptions = hahPatients.map(({ id, name }) => ({ id, name }));

export default function HahApp({ official = false }: { official?: boolean }) {
	return (
		<ScenarioBrowserApp
			showFhirOutput={false}
			allowedScenarioIds={hahScenarioIds}
			patientOptions={official ? patientOptions : undefined}
			scenarioTab={official ? 'official-hah' : undefined} numberTitles
		/>
	);
}
