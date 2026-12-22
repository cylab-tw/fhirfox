import ScenarioBrowserApp from './ScenarioBrowserApp.js';
import hahPatients from '../../../dataset/scenarios/hah-patients.json';

/** 在宅急症（ACAH，賽道 4）情境：scenarios/SC1～SC3.yaml */
export const hahScenarioIds = ['SC1', 'SC2', 'SC3'] as const;
/** 參測組織，依序對應 hah-patients.json 的病人（第一個是 MR261）；多出的病人為備用 */
const participantOrganizations = [
	'JINNO',
	'UrDigi',
	'大同醫護股份有限公司',
	'工業技術研究院',
	'中華電信股份有限公司企業客戶分公司',
	'佛教慈濟醫療財團法人',
	'沐恩生醫光電股份有限公司',
	'知書有限公司',
	'花蓮慈濟醫院',
	'慧術科技股份有限公司',
	'浩客資訊科技有限公司',
	'國立陽明交通大學附設醫院',
	'國立臺北護理健康大學 資訊管理系',
	'國家高速網路與計算中心大數據服務平台組',
	'富創數位生活有限公司',
	'睿傳數據股份有限公司',
	'療心智能有限公司',
];
const patientOptions = hahPatients.map(({ id, name }, index) => ({ id, name, organization: participantOrganizations[index] }));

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
