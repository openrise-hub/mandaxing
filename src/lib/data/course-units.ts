import type { WordCategory } from "#lib/data/word-banks";
import type { LabMode } from "#lib/state/tone-lab.svelte";

export type CourseStepKind =
	| "grammar"
	| "tones"
	| "vocabulary"
	| "hanzi"
	| "sentences"
	| "reader";

export const COURSE_STEP_KINDS: readonly CourseStepKind[] = [
	"grammar",
	"tones",
	"vocabulary",
	"hanzi",
	"sentences",
	"reader",
];

export interface GrammarExample {
	hanzi: string;
	pinyin: string;
	en: string;
	es: string;
}

export interface UnitGrammarLesson {
	titleEn: string;
	titleEs: string;
	summaryEn: string;
	summaryEs: string;
	examples: readonly GrammarExample[];
}

export interface CourseUnit {
	id: string;
	order: number;
	level: "HSK 1" | "HSK 1+";
	titleEn: string;
	titleEs: string;
	goalEn: string;
	goalEs: string;
	grammar: UnitGrammarLesson;
	toneMode: LabMode;
	wordBank: WordCategory;
	secondaryWordBanks?: readonly WordCategory[];
	targetCharacters: readonly string[];
	sentenceIds: readonly string[];
	passageId: string;
}

export function makeStepKey(unitId: string, step: CourseStepKind): string {
	return `${unitId}:${step}`;
}

export const COURSE_UNITS: readonly CourseUnit[] = [
	{
		id: "unit_01",
		order: 1,
		level: "HSK 1",
		titleEn: "Sounds, Tones, and First Greetings",
		titleEs: "Sonidos, Tonos y Primeros Saludos",
		goalEn:
			"Hear the four Mandarin tones, greet people naturally, and introduce yourself.",
		goalEs:
			"Distingue los cuatro tonos del mandarín, saluda con naturalidad y preséntate.",
		grammar: {
			titleEn: "Tones and Simple Introductions (叫 / 是)",
			titleEs: "Tonos y Presentaciones Simples (叫 / 是)",
			summaryEn:
				"Mandarin pitch changes word meaning. Verbs never conjugate for person or tense: use 我叫 (my name is) and 我是 (I am), and negate 是 with 不 (不是).",
			summaryEs:
				"La entonación cambia el significado de cada sílaba. Los verbos no se conjugan: usa 我叫 (me llamo) y 我是 (soy), y niega 是 con 不 (不是).",
			examples: [
				{
					hanzi: "你好！我叫安娜。",
					pinyin: "Nǐhǎo! Wǒ jiào Ānnà.",
					en: "Hello! My name is Anna.",
					es: "¡Hola! Me llamo Anna.",
				},
				{
					hanzi: "我是学生，他不是老师。",
					pinyin: "Wǒ shì xuésheng, tā bú shì lǎoshī.",
					en: "I am a student; he is not a teacher.",
					es: "Soy estudiante; él no es profesor.",
				},
			],
		},
		toneMode: "single",
		wordBank: "greetings",
		secondaryWordBanks: ["pronouns"],
		targetCharacters: ["你", "好", "我", "是", "叫", "谢"],
		sentenceIds: ["sent_05", "sent_06", "sent_07"],
		passageId: "passage_03",
	},
	{
		id: "unit_02",
		order: 2,
		level: "HSK 1",
		titleEn: "People, Family, and Questions",
		titleEs: "Personas, Familia y Preguntas",
		goalEn:
			"Talk about family members, ask yes/no and who/what questions, and use 有 / 没有.",
		goalEs:
			"Habla de tu familia, formula preguntas con 吗 y 谁/什么, y domina 有 / 没有.",
		grammar: {
			titleEn: "Possession (有 / 没有) and Question Particles (吗)",
			titleEs: "Posesión (有 / 没有) y Partícula 吗",
			summaryEn:
				"Add 吗 to any statement to turn it into a yes/no question without changing word order. Always negate 有 with 没 (没有), never 不.",
			summaryEs:
				"Añade 吗 al final de una afirmación para volverla pregunta sin alterar el orden. Niega 有 siempre con 没 (没有), nunca con 不.",
			examples: [
				{
					hanzi: "你是老师吗？",
					pinyin: "Nǐ shì lǎoshī ma?",
					en: "Are you a teacher?",
					es: "¿Eres profesor?",
				},
				{
					hanzi: "我没有哥哥。",
					pinyin: "Wǒ méi yǒu gēge.",
					en: "I do not have an older brother.",
					es: "No tengo hermano mayor.",
				},
			],
		},
		toneMode: "single",
		wordBank: "family",
		secondaryWordBanks: ["questions"],
		targetCharacters: ["爸", "妈", "家", "人", "有", "谁"],
		sentenceIds: ["sent_08", "sent_09", "sent_10"],
		passageId: "passage_04",
	},
	{
		id: "unit_03",
		order: 3,
		level: "HSK 1",
		titleEn: "Numbers, Dates, and Daily Time",
		titleEs: "Números, Fechas y Horarios",
		goalEn:
			"Count with measure words, tell time, and place time expressions before verbs.",
		goalEs:
			"Cuenta con clasificadores, di la hora y coloca el tiempo antes del verbo.",
		grammar: {
			titleEn: "Big-to-Small Time Order (Subject + Time + Verb)",
			titleEs: "Tiempo de Mayor a Menor (Sujeto + Tiempo + Verbo)",
			summaryEn:
				"Mandarin time flows from largest unit to smallest (年 -> 月 -> 日 -> 早上 -> 八点). Place time right before or after the subject, always before the verb.",
			summaryEs:
				"El tiempo va de lo general a lo específico (年 -> 月 -> 日 -> 早上 -> 八点). Colócalo antes o después del sujeto, siempre antes del verbo.",
			examples: [
				{
					hanzi: "我今天八点学习汉语。",
					pinyin: "Wǒ jīntiān bā diǎn xuéxí Hànyǔ.",
					en: "I study Chinese today at eight o'clock.",
					es: "Estudio chino hoy a las ocho.",
				},
				{
					hanzi: "我们明天早上去学校。",
					pinyin: "Wǒmen míngtiān zǎoshang qù xuéxiào.",
					en: "We go to school tomorrow morning.",
					es: "Vamos a la escuela mañana temprano.",
				},
			],
		},
		toneMode: "pairs",
		wordBank: "numbers",
		secondaryWordBanks: ["spacetime"],
		targetCharacters: ["一", "二", "三", "十", "天", "点"],
		sentenceIds: ["sent_11", "sent_12", "sent_13"],
		passageId: "passage_05",
	},
	{
		id: "unit_04",
		order: 4,
		level: "HSK 1",
		titleEn: "Food, Drink, and Ordering",
		titleEs: "Comida, Bebida y Pedidos",
		goalEn:
			"Order meals and drinks politely using 想, 要, and measure words like 杯 and 个.",
		goalEs: "Pide comidas y bebidas con 想, 要 y clasificadores como 杯 y 个.",
		grammar: {
			titleEn: "Measure Words (Number + Classifier + Noun)",
			titleEs: "Clasificadores (Número + Clasificador + Sustantivo)",
			summaryEn:
				"Always insert a classifier between a number and a noun: 一杯茶 (a cup of tea), 两个苹果 (two apples). Use 两 instead of 二 before classifiers.",
			summaryEs:
				"Coloca siempre un clasificador entre número y sustantivo: 一杯茶 (una taza de té), 两个苹果 (dos manzanas). Usa 两 en lugar de 二 con clasificadores.",
			examples: [
				{
					hanzi: "我想喝一杯茶。",
					pinyin: "Wǒ xiǎng hē yì bēi chá.",
					en: "I want to drink a cup of tea.",
					es: "Quiero beber una taza de té.",
				},
				{
					hanzi: "我不喝水。",
					pinyin: "Wǒ bù hē shuǐ.",
					en: "I do not drink water.",
					es: "No bebo agua.",
				},
			],
		},
		toneMode: "pairs",
		wordBank: "food",
		targetCharacters: ["吃", "喝", "水", "饭", "茶", "杯"],
		sentenceIds: ["sent_01", "sent_04", "sent_14"],
		passageId: "passage_01",
	},
	{
		id: "unit_05",
		order: 5,
		level: "HSK 1+",
		titleEn: "Places, Locations, and Getting Around",
		titleEs: "Lugares, Ubicación y Transporte",
		goalEn:
			"Say where actions happen with 在 + place and describe travel by train or plane.",
		goalEs:
			"Indica dónde ocurren las acciones con 在 + lugar y habla de viajes en tren o avión.",
		grammar: {
			titleEn: "Location Before Action (Subject + 在 + Place + Verb)",
			titleEs: "Lugar Antes del Verbo (Sujeto + 在 + Lugar + Verbo)",
			summaryEn:
				"To say where an action takes place, put 在 + place before the verb (他在饭店吃饭). Transport phrases (坐火车) also precede the destination verb (回家).",
			summaryEs:
				"Para indicar dónde ocurre una acción, pon 在 + lugar antes del verbo (他在饭店吃饭). El transporte (坐火车) también precede al verbo de destino (回家).",
			examples: [
				{
					hanzi: "他在饭店吃饭。",
					pinyin: "Tā zài fàndiàn chī fàn.",
					en: "He eats a meal at the restaurant.",
					es: "Él come en el restaurante.",
				},
				{
					hanzi: "我们明天坐火车回家。",
					pinyin: "Wǒmen míngtiān zuò huǒchē huí jiā.",
					en: "We go home by train tomorrow.",
					es: "Mañana volvemos a casa en tren.",
				},
			],
		},
		toneMode: "pairs",
		wordBank: "places",
		targetCharacters: ["在", "去", "来", "回", "车", "中"],
		sentenceIds: ["sent_02", "sent_15", "sent_16"],
		passageId: "passage_06",
	},
	{
		id: "unit_06",
		order: 6,
		level: "HSK 1+",
		titleEn: "Daily Routines and Core Verbs",
		titleEs: "Rutina Diaria y Verbos Clave",
		goalEn:
			"Combine time, location, and verbs (S + T + L + V + O) and express skills with 会.",
		goalEs:
			"Combina tiempo, lugar y verbos (S + T + L + V + O) y expresa habilidades con 会.",
		grammar: {
			titleEn: "Full Sentence Backbone (S + T + L + V + O) and 会",
			titleEs: "Estructura Completa (S + T + L + V + O) y 会",
			summaryEn:
				"Stack Subject + Time + Location + Verb + Object cleanly in one clause. Use 会 before a verb to express a learned skill like speaking Chinese.",
			summaryEs:
				"Ordena Sujeto + Tiempo + Lugar + Verbo + Objeto en una sola cláusula. Usa 会 antes de un verbo para expresar una habilidad aprendida.",
			examples: [
				{
					hanzi: "我晚上在家看书。",
					pinyin: "Wǒ wǎnshang zài jiā kàn shū.",
					en: "I read books at home in the evening.",
					es: "Por la noche leo libros en casa.",
				},
				{
					hanzi: "我会说汉语。",
					pinyin: "Wǒ huì shuō Hànyǔ.",
					en: "I can speak Chinese.",
					es: "Sé hablar chino.",
				},
			],
		},
		toneMode: "minimal",
		wordBank: "verbs",
		secondaryWordBanks: ["nouns"],
		targetCharacters: ["学", "习", "看", "听", "说", "写"],
		sentenceIds: ["sent_17", "sent_18", "sent_19"],
		passageId: "passage_02",
	},
	{
		id: "unit_07",
		order: 7,
		level: "HSK 1+",
		titleEn: "Shopping, Prices, and Descriptions",
		titleEs: "Compras, Precios y Descripciones",
		goalEn:
			"Ask prices with 多少钱 and describe objects using Subject + 很 + Adjective.",
		goalEs:
			"Pregunta precios con 多少钱 y describe objetos con Sujeto + 很 + Adjetivo.",
		grammar: {
			titleEn: "Adjectives Without 是 (Subject + 很 + Adjective)",
			titleEs: "Adjetivos Sin 是 (Sujeto + 很 + Adjetivo)",
			summaryEn:
				"Never put 是 before an adjective in Mandarin. Link nouns to adjectives with 很 (very / neutral bridge), as in 这衣服很便宜 (these clothes are cheap).",
			summaryEs:
				"Nunca pongas 是 antes de un adjetivo en mandarín. Une sustantivo y adjetivo con 很, como en 这衣服很便宜 (esta ropa es barata).",
			examples: [
				{
					hanzi: "这衣服很便宜。",
					pinyin: "Zhè yīfu hěn piányi.",
					en: "These clothes are very cheap.",
					es: "Esta ropa es muy barata.",
				},
				{
					hanzi: "我们明天买书。",
					pinyin: "Wǒmen míngtiān mǎi shū.",
					en: "We buy books tomorrow.",
					es: "Compramos libros mañana.",
				},
			],
		},
		toneMode: "minimal",
		wordBank: "adjectives",
		secondaryWordBanks: ["nouns"],
		targetCharacters: ["买", "钱", "大", "小", "贵", "新"],
		sentenceIds: ["sent_03", "sent_20", "sent_21"],
		passageId: "passage_07",
	},
	{
		id: "unit_08",
		order: 8,
		level: "HSK 1+",
		titleEn: "Weather, Connectors, and Making Plans",
		titleEs: "Clima, Conectores y Planes",
		goalEn: "Link causes and plans with 因为...所以..., 都, 一起, and 吧.",
		goalEs: "Conecta causas y planes con 因为...所以..., 都, 一起 y 吧.",
		grammar: {
			titleEn: "Cause, Group Adverbs, and Suggestions",
			titleEs: "Causa, Adverbios Grupales y Sugerencias",
			summaryEn:
				"Pair 因为 (because) with 所以 (so) in the same sentence. Place 都 (all) and 一起 (together) directly before the verb, and end suggestions with 吧.",
			summaryEs:
				"Combina 因为 (porque) con 所以 (por eso) en la misma oración. Coloca 都 (todos) y 一起 (juntos) antes del verbo y cierra sugerencias con 吧.",
			examples: [
				{
					hanzi: "我们今天都很高兴。",
					pinyin: "Wǒmen jīntiān dōu hěn gāoxìng.",
					en: "We are all very happy today.",
					es: "Hoy todos estamos muy felices.",
				},
				{
					hanzi: "我们明天一起看电影。",
					pinyin: "Wǒmen míngtiān yìqǐ kàn diànyǐng.",
					en: "We watch a movie together tomorrow.",
					es: "Mañana vemos una película juntos.",
				},
			],
		},
		toneMode: "minimal",
		wordBank: "logical",
		targetCharacters: ["和", "也", "都", "很", "太", "起"],
		sentenceIds: ["sent_22", "sent_23", "sent_24"],
		passageId: "passage_08",
	},
];

export const COURSE_UNIT_BY_ID = new Map<string, CourseUnit>(
	COURSE_UNITS.map((unit) => [unit.id, unit]),
);

export const TOTAL_COURSE_STEPS =
	COURSE_UNITS.length * COURSE_STEP_KINDS.length;
