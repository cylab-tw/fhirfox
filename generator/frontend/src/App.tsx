import { useState } from 'react';

import ScenarioBrowserApp from './ScenarioBrowserApp.js';

import type { ScenarioRecord } from './types.js';

type TopLevelTab = 'pre-connectathon' | 'connectathon' | 'hah';

const tabs: Array<{ id: TopLevelTab; label: string }> = [
	{ id: 'pre-connectathon', label: 'Pre-Connectathon' },
	{ id: 'connectathon', label: 'Connectathon' },
	{ id: 'hah', label: 'HAH' },
];

/** 在宅急症（HAH）情境：沿用賽道 4 的情境 ID，SC1、SC2、SC3（scenarios/SC*.yaml） */
const isHahScenario = (scenario: ScenarioRecord) => /^SC\d+$/u.test(scenario.id);
const isNotHahScenario = (scenario: ScenarioRecord) => !isHahScenario(scenario);

/** 直接打開 HAH 情境網址（/scenarios/SC1 等）時，預設停在 HAH 分頁 */
function getInitialTab(): TopLevelTab {
	if (typeof window !== 'undefined' && /\/scenarios\/SC\d+(?:$|[/?])/u.test(window.location.pathname)) {
		return 'hah';
	}

	return 'pre-connectathon';
}

export function App() {
	const [activeTab, setActiveTab] = useState<TopLevelTab>(getInitialTab);

	return (
		<div className="flex min-h-dvh flex-col bg-[#f5f7fb] text-slate-800 antialiased xl:h-screen xl:min-h-0">
			<header className="shrink-0 border-b border-slate-200 bg-white/90 backdrop-blur">
				<div className="mx-auto flex max-w-[1680px] items-center justify-between gap-4 px-4 py-2 sm:px-6 lg:px-8">
					<div className="flex items-center gap-2">
						{tabs.map((tab) => (
							<button
								key={tab.id}
								type="button"
								aria-pressed={activeTab === tab.id}
								className={[
									'rounded-lg border px-3 py-1.5 text-xs font-semibold tracking-[0.01em] transition focus-visible:ring-4 focus-visible:ring-sky-100 focus-visible:outline-none',
									activeTab === tab.id
										? 'border-slate-200 bg-slate-200 text-slate-950'
										: 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-950',
								].join(' ')}
								onClick={() => setActiveTab(tab.id)}
							>
								{tab.label}
							</button>
						))}
					</div>
				</div>
			</header>
			<main className="min-h-0 flex-1">
				{activeTab === 'pre-connectathon' ? (
					<ScenarioBrowserApp key="pre-connectathon" scenarioFilter={isNotHahScenario} />
				) : activeTab === 'hah' ? (
					<ScenarioBrowserApp key="hah" scenarioFilter={isHahScenario} hideOutputTabs />
				) : (
					<div className="flex h-full items-center justify-center px-6">
						<p className="text-[18px] font-medium tracking-tight text-slate-500">尚未開放</p>
					</div>
				)}
			</main>
		</div>
	);
}
