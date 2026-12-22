import { useState } from 'react';

import HahApp, { hahScenarioIds } from './HahApp.js';
import PlugathonApp from './PlugathonApp.js';
import ScenarioBrowserApp from './ScenarioBrowserApp.js';
import { I18nProvider, useI18n } from './i18n.js';

const tabs = [
	{ id: 'pre-connectathon', label: 'Pre-Connectathon' },
	{ id: 'connectathon', label: 'Connectathon' },
	{ id: 'plugathon', label: 'Plugathon' },
	{ id: 'hah', label: 'pre-connecathon-acah' },
	{ id: 'official-hah', label: '正式ACAH聯測' },
] as const;
type TopLevelTab = (typeof tabs)[number]['id'];

/** 直接打開 HAH 情境網址（/scenarios/SC1 等）時，預設停在 HAH 分頁 */
function getInitialTab(): TopLevelTab {
	if (typeof window === 'undefined') return 'pre-connectathon';
	if (new URLSearchParams(window.location.search).get('tab') === 'official-hah') return 'official-hah';
	if (/\/scenarios\/SC\d+(?:$|[/?])/u.test(window.location.pathname)) {
		return 'hah';
	}

	return 'pre-connectathon';
}

export function App() {
	return (
		<I18nProvider>
			<AppContent />
		</I18nProvider>
	);
}

function AppContent() {
	const [activeTab, setActiveTab] = useState<TopLevelTab>(getInitialTab);
	const { locale, setLocale, t } = useI18n();

	return (
		<div className="flex min-h-dvh flex-col bg-[#f5f7fb] text-slate-800 antialiased xl:h-screen xl:min-h-0">
			<header className="shrink-0 border-b border-slate-200 bg-white/90 backdrop-blur">
				<div className="mx-auto flex max-w-[1680px] items-center justify-between gap-4 px-4 py-2 sm:px-6 lg:px-8">
					<div className="flex flex-wrap items-center gap-2">
						{tabs.map(({ id, label }) => (
							<button
								key={id}
								type="button"
								aria-pressed={activeTab === id}
								className={[
									'rounded-lg border px-3 py-1.5 text-xs font-semibold tracking-[0.01em] transition focus-visible:ring-4 focus-visible:ring-sky-100 focus-visible:outline-none',
									activeTab === id
										? 'border-slate-200 bg-slate-200 text-slate-950'
										: 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-950',
								].join(' ')}
								onClick={() => setActiveTab(id)}
							>
								{label}
							</button>
						))}
					</div>
					<div className="inline-flex shrink-0 rounded-lg border border-slate-200 bg-slate-100 p-0.5" aria-label={t('language')}>
						{(['zh-TW', 'en'] as const).map((value) => (
							<button
								key={value}
								type="button"
								aria-pressed={locale === value}
								className={[
									'rounded-md px-2.5 py-1 text-xs font-semibold transition',
									locale === value ? 'bg-white text-slate-950 shadow-sm' : 'text-slate-500 hover:text-slate-900',
								].join(' ')}
								onClick={() => setLocale(value)}
							>
								{value === 'zh-TW' ? t('traditionalChinese') : t('english')}
							</button>
						))}
					</div>
				</div>
			</header>
			<main className="min-h-0 flex-1">
				{activeTab === 'pre-connectathon' && <ScenarioBrowserApp excludedScenarioIds={hahScenarioIds} />}
				{activeTab === 'connectathon' && (
					<div className="flex h-full items-center justify-center px-6">
						<p className="text-[18px] font-medium tracking-tight text-slate-500">{t('comingSoon')}</p>
					</div>
				)}
				{activeTab === 'plugathon' && <PlugathonApp />}
				{activeTab === 'hah' && <HahApp key="hah" />}
				{activeTab === 'official-hah' && <HahApp key="official-hah" official />}
			</main>
		</div>
	);
}
