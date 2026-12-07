import React from 'react';
import ReactDOM from 'react-dom/client';

import './styles.css';
import { App } from './App.js';
import { restoreRedirectedScenarioPath } from './lib/scenario-route.js';

// 404.html 轉回首頁後，要在第一次 render 前還原原本的網址
restoreRedirectedScenarioPath();

ReactDOM.createRoot(document.getElementById('root')!).render(
	<React.StrictMode>
		<App />
	</React.StrictMode>,
);
