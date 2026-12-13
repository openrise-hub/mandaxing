import isolatedTones from "#lib/data/isolated-tones.json";
import type { IsolatedToneItem, ToneVariant } from "#lib/types/catalogs";

export interface PinyinChartCell {
	initial: string;
	final: string;
	syllable: string;
	display: string;
	tones: ToneVariant[];
}

export type PinyinArticulationGroupId =
	| "all"
	| "jqx"
	| "zhchshr"
	| "zcs"
	| "umlaut"
	| "nasals";

export interface PinyinArticulationGuide {
	id: PinyinArticulationGroupId;
	labelEn: string;
	labelEs: string;
	tipEn: string;
	tipEs: string;
	matchesInitial: (initial: string) => boolean;
	matchesFinal: (final: string) => boolean;
}

export const PINYIN_INITIALS: readonly string[] = [
	"",
	"b",
	"p",
	"m",
	"f",
	"d",
	"t",
	"n",
	"l",
	"g",
	"k",
	"h",
	"j",
	"q",
	"x",
	"zh",
	"ch",
	"sh",
	"r",
	"z",
	"c",
	"s",
	"y",
	"w",
];

export const PINYIN_FINALS: readonly string[] = [
	"a",
	"o",
	"e",
	"er",
	"i",
	"u",
	"ü",
	"ai",
	"ei",
	"ao",
	"ou",
	"an",
	"en",
	"ang",
	"eng",
	"ong",
	"ia",
	"ie",
	"iao",
	"iu",
	"ian",
	"in",
	"iang",
	"ing",
	"iong",
	"ua",
	"uo",
	"uai",
	"ui",
	"uan",
	"un",
	"uang",
	"üe",
	"üan",
	"ün",
];

const isolatedBySyllable = new Map<string, IsolatedToneItem>(
	(isolatedTones as IsolatedToneItem[]).map((item) => [item.syllable, item]),
);

const PALATAL_OR_Y = new Set(["j", "q", "x", "y"]);
const U_GROUP_FINALS = new Set([
	"u",
	"ua",
	"uo",
	"uai",
	"ui",
	"uan",
	"un",
	"uang",
]);
const UMLAUT_FINALS = new Set(["ü", "üe", "üan", "ün"]);

const Y_MAPPINGS: Record<string, string> = {
	i: "yi",
	ia: "ya",
	ie: "ye",
	iao: "yao",
	iu: "you",
	ian: "yan",
	in: "yin",
	iang: "yang",
	ing: "ying",
	iong: "yong",
	ü: "yu",
	üe: "yue",
	üan: "yuan",
	ün: "yun",
};

const W_MAPPINGS: Record<string, string> = {
	u: "wu",
	ua: "wa",
	uo: "wo",
	uai: "wai",
	ui: "wei",
	uan: "wan",
	un: "wen",
	uang: "wang",
	eng: "weng",
};

function candidateSyllableKey(
	initial: string,
	final: string,
): { key: string; display: string } | null {
	if (initial === "") {
		if (
			final === "er" ||
			final === "a" ||
			final === "o" ||
			final === "e" ||
			final === "ai" ||
			final === "ei" ||
			final === "ao" ||
			final === "ou" ||
			final === "an" ||
			final === "en" ||
			final === "ang" ||
			final === "eng"
		) {
			return { key: final, display: final };
		}
		return null;
	}
	if (final === "er") return null;

	if (initial === "y") {
		const mapped = Y_MAPPINGS[final];
		return mapped ? { key: mapped, display: mapped } : null;
	}
	if (initial === "w") {
		const mapped = W_MAPPINGS[final];
		return mapped ? { key: mapped, display: mapped } : null;
	}

	if (PALATAL_OR_Y.has(initial)) {
		if (U_GROUP_FINALS.has(final)) return null;
		if (UMLAUT_FINALS.has(final)) {
			const clean = final.replace("ü", "u");
			const key = `${initial}${clean}`;
			return { key, display: key };
		}
	}

	if (UMLAUT_FINALS.has(final)) {
		if (initial !== "n" && initial !== "l") return null;
		const key = `${initial}${final.replace("ü", "uu")}`;
		const display = `${initial}${final}`;
		return { key, display };
	}

	const key = `${initial}${final}`;
	return { key, display: key };
}

export const PINYIN_CHART_MATRIX: Map<string, PinyinChartCell> = (() => {
	const map = new Map<string, PinyinChartCell>();
	for (const initial of PINYIN_INITIALS) {
		for (const final of PINYIN_FINALS) {
			const candidate = candidateSyllableKey(initial, final);
			if (!candidate) continue;
			const found = isolatedBySyllable.get(candidate.key);
			if (!found) continue;
			map.set(`${initial}|${final}`, {
				initial,
				final,
				syllable: found.syllable,
				display: candidate.display,
				tones: found.tones,
			});
		}
	}
	return map;
})();

export function getPinyinChartCell(
	initial: string,
	final: string,
): PinyinChartCell | null {
	return PINYIN_CHART_MATRIX.get(`${initial}|${final}`) ?? null;
}

export const PINYIN_ARTICULATION_GROUPS: readonly PinyinArticulationGuide[] = [
	{
		id: "all",
		labelEn: "All",
		labelEs: "Todo",
		tipEn:
			"Click any cell to hear the syllable in the selected tone, or switch tones above to compare T1-T4.",
		tipEs:
			"Pulsa cualquier celda para oír la sílaba en el tono elegido, o cambia arriba entre T1-T4 para comparar.",
		matchesInitial: () => true,
		matchesFinal: () => true,
	},
	{
		id: "jqx",
		labelEn: "j / q / x",
		labelEs: "j / q / x",
		tipEn:
			"Palatals: press the flat middle of your tongue against the hard palate with lips gently spread, like smiling on 'ee'.",
		tipEs:
			"Palatales: apoya el dorso plano de la lengua contra el paladar duro con los labios algo estirados.",
		matchesInitial: (initial) =>
			initial === "j" || initial === "q" || initial === "x",
		matchesFinal: (final) => final.startsWith("i") || final.startsWith("ü"),
	},
	{
		id: "zhchshr",
		labelEn: "zh / ch / sh / r",
		labelEs: "zh / ch / sh / r",
		tipEn:
			"Retroflexes: curl the tongue tip slightly back behind the gum ridge; zh is unaspirated, ch bursts air, r is voiced.",
		tipEs:
			"Retroflejas: curva la punta de la lengua atrás de los alvéolos; zh sin aire, ch con ráfaga y r sonora.",
		matchesInitial: (initial) =>
			initial === "zh" ||
			initial === "ch" ||
			initial === "sh" ||
			initial === "r",
		matchesFinal: () => true,
	},
	{
		id: "zcs",
		labelEn: "z / c / s",
		labelEs: "z / c / s",
		tipEn:
			"Dentals: keep the tongue tip flat behind your upper teeth; z/c sound like crisp ds/ts without curling back.",
		tipEs:
			"Dentales: mantén la lengua plana tras los dientes superiores; z/c suenan como ds/ts nítidas sin curvar.",
		matchesInitial: (initial) =>
			initial === "z" || initial === "c" || initial === "s",
		matchesFinal: () => true,
	},
	{
		id: "umlaut",
		labelEn: "ü / ju / yu",
		labelEs: "ü / ju / yu",
		tipEn:
			"Say 'ee' with the tongue while rounding your lips tightly like 'oo'. Dots drop after j, q, x, y, but remain on nü and lü.",
		tipEs:
			"Pronuncia 'i' con la lengua mientras redondeas los labios como 'u'. Los puntos se omiten tras j, q, x, y, pero siguen en nü y lü.",
		matchesInitial: (initial) =>
			initial === "n" ||
			initial === "l" ||
			initial === "j" ||
			initial === "q" ||
			initial === "x" ||
			initial === "y",
		matchesFinal: (final) => UMLAUT_FINALS.has(final),
	},
	{
		id: "nasals",
		labelEn: "-n vs -ng",
		labelEs: "-n vs -ng",
		tipEn:
			"Front -n finishes with the tongue tip touching behind your upper teeth; back -ng resonates from the soft palate with mouth slightly open.",
		tipEs:
			"La -n frontal termina tocando detrás de los dientes; la -ng posterior resuena en el velo del paladar con la boca abierta.",
		matchesInitial: () => true,
		matchesFinal: (final) => final.endsWith("n") || final.endsWith("ng"),
	},
];
