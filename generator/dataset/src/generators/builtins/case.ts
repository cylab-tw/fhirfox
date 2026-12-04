import type { GeneratorContext, GeneratorFunction } from '#/generators/types.js';

/** Maps a scenario input or generated value to a field value through a case table. */
export const caseGenerator: GeneratorFunction = (args, context) => {
	const options = readOptions(args);
	return readCaseValue(options, context) ?? options.default;
};

export function readCaseValue(options: Record<string, unknown>, context: GeneratorContext): unknown {
	const selector = readSelector(options, context);
	const cases = isRecord(options.cases) ? options.cases : {};
	const entry = selector === undefined ? undefined : cases[String(selector)];
	const field = typeof options.field === 'string' ? options.field : context.field;

	// { zh, en } 是一個完整的雙語文字值，要整個交回去讓呼叫端依語言挑一種
	// （見 resolution/materialize.ts 的 resolveBilingualText）；不能被底下
	// 「一個 case 項目包多個輸出欄位、依 field 名稱各自取值」這個機制誤認成
	// 多欄位記錄，去取不存在的 entry[field]（例如 entry.reportText）。
	// 兩者剛好都是 plain object，只能靠形狀（恰好只有 zh/en 兩個 key）分辨。
	if (isBilingualText(entry)) {
		return entry;
	}

	if (isRecord(entry) && field) {
		return entry[field];
	}

	return entry;
}

function isBilingualText(value: unknown): value is { zh: string; en: string } {
	if (!isRecord(value)) {
		return false;
	}

	const keys = Object.keys(value);
	return keys.length === 2 && typeof value.zh === 'string' && typeof value.en === 'string';
}

function readSelector(options: Record<string, unknown>, context: GeneratorContext): unknown {
	if ('value' in options) {
		return options.value;
	}

	const source = typeof options.source === 'string' ? options.source : context.field;
	if (!source) {
		return undefined;
	}

	return context.inputs[source] ?? context.values[source];
}

function readOptions(args: unknown[]): Record<string, unknown> {
	return args.reduce<Record<string, unknown>>((options, arg) => (isRecord(arg) ? { ...options, ...arg } : options), {});
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}
