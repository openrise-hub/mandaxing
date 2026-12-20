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
	level: "HSK 1" | "HSK 1+" | "HSK 2";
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
	{
		id: "unit_09",
		order: 9,
		level: "HSK 2",
		titleEn: "Seasons, Weather, and Temperatures",
		titleEs: "Estaciones, Clima y Temperaturas",
		goalEn:
			"Describe seasonal weather changes using 的 modifiers, 已经...了, and 凉快.",
		goalEs:
			"Describe cambios estacionales con modificadores 的, 已经...了 y 凉快.",
		grammar: {
			titleEn: "Weather Modifiers and Change of State (已经...了)",
			titleEs: "Modificadores Climáticos y Cambio de Estado (已经...了)",
			summaryEn:
				"Modify season nouns with places via 的 (北京的夏天) and use 已经...了 when weather transitions into a new state like snowing.",
			summaryEs:
				"Modifica estaciones con lugares mediante 的 (北京的夏天) y usa 已经...了 cuando el clima cambia a un nuevo estado.",
			examples: [
				{
					hanzi: "北京的夏天很热。",
					pinyin: "Běijīng de xiàtiān hěn rè.",
					en: "Summer in Beijing is very hot.",
					es: "El verano en Pekín es muy caluroso.",
				},
				{
					hanzi: "今天外面已经下雪了。",
					pinyin: "Jīntiān wàimiàn yǐjīng xià xuě le.",
					en: "Outside it is already snowing today.",
					es: "Hoy ya está nevando afuera.",
				},
			],
		},
		toneMode: "pairs",
		wordBank: "weather",
		targetCharacters: ["春", "夏", "秋", "冬", "风", "雪"],
		sentenceIds: ["sent_25", "sent_26", "sent_27"],
		passageId: "passage_09",
	},
	{
		id: "unit_10",
		order: 10,
		level: "HSK 2",
		titleEn: "Shopping, Colors, and Payment",
		titleEs: "Compras, Colores y Pagos",
		goalEn:
			"Pair clothing classifiers like 件 with colors and ask payment options using 用.",
		goalEs:
			"Usa clasificadores como 件 con colores y pregunta métodos de pago con 用.",
		grammar: {
			titleEn: "Color Modifiers (的) and Payment Methods (用)",
			titleEs: "Modificadores de Color (的) y Formas de Pago (用)",
			summaryEn:
				"Describe clothing with Classifier + Color + 的 + Noun (这件白色的衬衫). Use 用 + tool before a verb to express means of payment.",
			summaryEs:
				"Describe prendas con Clasificador + Color + 的 + Sustantivo y usa 用 + medio antes del verbo para expresar cómo pagas.",
			examples: [
				{
					hanzi: "这件白色的衬衫不贵。",
					pinyin: "Zhè jiàn báisè de chènshān bù guì.",
					en: "This white shirt is not expensive.",
					es: "Esta camisa blanca no es cara.",
				},
				{
					hanzi: "这里可以用银行卡付钱吗？",
					pinyin: "Zhèlǐ kěyǐ yòng yínhángkǎ fù qián ma?",
					en: "Can I pay with a bank card here?",
					es: "¿Puedo pagar con tarjeta bancaria aquí?",
				},
			],
		},
		toneMode: "pairs",
		wordBank: "shopping",
		targetCharacters: ["超", "市", "块", "元", "找", "用"],
		sentenceIds: ["sent_28", "sent_29", "sent_30"],
		passageId: "passage_10",
	},
	{
		id: "unit_11",
		order: 11,
		level: "HSK 2",
		titleEn: "Transport and Asking Directions",
		titleEs: "Transporte y Direcciones",
		goalEn:
			"Give street directions with 往 + direction and specify rides using 坐 + vehicle.",
		goalEs:
			"Indica direcciones con 往 + dirección y especifica transportes con 坐 + vehículo.",
		grammar: {
			titleEn: "Direction Prepositions (在/往) and Transport (坐)",
			titleEs: "Preposiciones de Dirección (在/往) y Transporte (坐)",
			summaryEn:
				"Locate places with Reference + 旁边/附近. Give turn-by-turn directions with 一直往前走 (go straight) and 在路口左转/右转.",
			summaryEs:
				"Ubica lugares con Referencia + 旁边/附近 y da indicaciones con 一直往前走 y 在路口左转/右转.",
			examples: [
				{
					hanzi: "地铁站在医院旁边。",
					pinyin: "Dìtiězhàn zài yīyuàn pángbiān.",
					en: "The subway station is next to the hospital.",
					es: "La estación de metro está al lado del hospital.",
				},
				{
					hanzi: "我明天早上坐火车去上海。",
					pinyin: "Wǒ míngtiān zǎoshang zuò huǒchē qù Shànghǎi.",
					en: "I take the train to Shanghai tomorrow morning.",
					es: "Mañana por la mañana tomo el tren a Shanghái.",
				},
			],
		},
		toneMode: "pairs",
		wordBank: "transport",
		targetCharacters: ["左", "右", "旁", "近", "路", "车"],
		sentenceIds: ["sent_31", "sent_32", "sent_33"],
		passageId: "passage_11",
	},
	{
		id: "unit_12",
		order: 12,
		level: "HSK 2",
		titleEn: "Body, Health, and Doctor Visits",
		titleEs: "Cuerpo, Salud y Visita Médica",
		goalEn:
			"Describe symptoms, doctor instructions with 让, and healthy habits.",
		goalEs:
			"Describe síntomas, indicaciones médicas con 让 y hábitos saludables.",
		grammar: {
			titleEn: "Pivotal Instructions (让) and Symptom Clauses",
			titleEs: "Instrucciones Pivote (让) y Síntomas",
			summaryEn:
				"Report medical advice using Subject + 让 + Person + Verb (医生让我按时吃药) and stack symptoms naturally.",
			summaryEs:
				"Expresa indicaciones usando Sujeto + 让 + Persona + Verbo (医生让我按时吃药) y encadena síntomas.",
			examples: [
				{
					hanzi: "医生让我按时吃药。",
					pinyin: "Yīshēng ràng wǒ ànshí chī yào.",
					en: "The doctor told me to take medicine on time.",
					es: "El médico me pidió tomar la medicina a tiempo.",
				},
				{
					hanzi: "每天锻炼身体很健康。",
					pinyin: "Měitiān duànliàn shēntǐ hěn jiànkāng.",
					en: "Exercising every day keeps the body healthy.",
					es: "Hacer ejercicio cada día mantiene el cuerpo sano.",
				},
			],
		},
		toneMode: "minimal",
		wordBank: "health",
		targetCharacters: ["身", "体", "头", "手", "脚", "病"],
		sentenceIds: ["sent_34", "sent_35", "sent_36"],
		passageId: "passage_12",
	},
	{
		id: "unit_13",
		order: 13,
		level: "HSK 2",
		titleEn: "Work, Meetings, and Study Habits",
		titleEs: "Trabajo, Reuniones y Estudio",
		goalEn:
			"Coordinate office tasks with 帮, talk about meetings, and discuss exam results.",
		goalEs:
			"Coordina tareas de oficina con 帮, habla de reuniones y notas de examen.",
		grammar: {
			titleEn: "Multi-Noun Modifiers and Helping Actions (帮)",
			titleEs: "Modificadores Encadenados y Ayuda (帮)",
			summaryEn:
				"Link workplace and academic modifiers smoothly (汉语考试成绩) and express assistance with Subject + 帮 + Person + Verb.",
			summaryEs:
				"Encadena modificadores laborales y académicos (汉语考试成绩) y expresa ayuda con Sujeto + 帮 + Persona + Verbo.",
			examples: [
				{
					hanzi: "同事在办公室帮我准备资料。",
					pinyin: "Tóngshì zài bàngōngshì bāng wǒ zhǔnbèi zīliào.",
					en: "The colleague helps me prepare materials at the office.",
					es: "El colega me ayuda a preparar materiales en la oficina.",
				},
				{
					hanzi: "我的汉语考试成绩很好。",
					pinyin: "Wǒ de Hànyǔ kǎoshì chéngjì hěn hǎo.",
					en: "My Chinese exam score was very good.",
					es: "Mi calificación en el examen de chino fue muy buena.",
				},
			],
		},
		toneMode: "pairs",
		wordBank: "work",
		targetCharacters: ["班", "会", "同", "帮", "准", "备"],
		sentenceIds: ["sent_37", "sent_38", "sent_39"],
		passageId: "passage_13",
	},
	{
		id: "unit_14",
		order: 14,
		level: "HSK 2",
		titleEn: "Hobbies, Sports, and Everyday Media",
		titleEs: "Pasatiempos, Deportes y Medios",
		goalEn:
			"Talk about favorite hobbies, frequency with 经常, and media activities.",
		goalEs:
			"Habla de aficiones favoritas, frecuencia con 经常 y medios digitales.",
		grammar: {
			titleEn: "Frequency Adverbs (经常) and Joined Activities (和)",
			titleEs: "Adverbios de Frecuencia (经常) y Actividades (和)",
			summaryEn:
				"Place frequency adverbs like 经常 before the main verb and link parallel activities under 爱好 with 和.",
			summaryEs:
				"Coloca adverbios de frecuencia como 经常 antes del verbo y une actividades con 和.",
			examples: [
				{
					hanzi: "我的爱好是听音乐和游泳。",
					pinyin: "Wǒ de àihào shì tīng yīnyuè hé yóuyǒng.",
					en: "My hobbies are listening to music and swimming.",
					es: "Mis pasatiempos son escuchar música y nadar.",
				},
				{
					hanzi: "周末我们经常看足球比赛。",
					pinyin: "Zhōumò wǒmen jīngcháng kàn zúqiú bǐsài.",
					en: "On weekends we often watch soccer matches.",
					es: "Los fines de semana solemos ver partidos de fútbol.",
				},
			],
		},
		toneMode: "minimal",
		wordBank: "hobbies",
		targetCharacters: ["音", "乐", "唱", "跳", "画", "照"],
		sentenceIds: ["sent_40", "sent_41", "sent_42"],
		passageId: "passage_14",
	},
	{
		id: "unit_15",
		order: 15,
		level: "HSK 2",
		titleEn: "Aspect Particles and Comparisons",
		titleEs: "Partículas de Aspecto y Comparaciones",
		goalEn:
			"Compare with 比 + 更, mark ongoing actions with 正在, and past experience with 过.",
		goalEs:
			"Compara con 比 + 更, expresa acciones en curso con 正在 y experiencia con 过.",
		grammar: {
			titleEn: "Aspect Markers (正在, 过, 得) and Comparisons (比)",
			titleEs: "Marcadores de Aspecto (正在, 过, 得) y Comparación (比)",
			summaryEn:
				"Form comparisons with A 比 B (更) Adj, mark actions in progress with 正在 + Verb, and attach 过 after verbs for life experience.",
			summaryEs:
				"Compara con A 比 B (更) Adj, expresa acciones en curso con 正在 y añade 过 tras el verbo para experiencias pasadas.",
			examples: [
				{
					hanzi: "今天比昨天更暖和。",
					pinyin: "Jīntiān bǐ zuótiān gèng nuǎnhuo.",
					en: "Today is even warmer than yesterday.",
					es: "Hoy hace aún más calor que ayer.",
				},
				{
					hanzi: "你以前去过北京吗？",
					pinyin: "Nǐ yǐqián qù guò Běijīng ma?",
					en: "Have you ever been to Beijing before?",
					es: "¿Alguna vez has ido a Pekín?",
				},
			],
		},
		toneMode: "minimal",
		wordBank: "particles",
		targetCharacters: ["比", "过", "着", "已", "经", "更"],
		sentenceIds: ["sent_43", "sent_44", "sent_45"],
		passageId: "passage_15",
	},
	{
		id: "unit_16",
		order: 16,
		level: "HSK 2",
		titleEn: "Sequential Actions and Contrast",
		titleEs: "Secuencias y Contraste de Ideas",
		goalEn:
			"Master 先...再... sequences, 虽然...但是... contrast, and 还是 choice questions.",
		goalEs:
			"Domina secuencias 先...再..., contrastes 虽然...但是... y preguntas con 还是.",
		grammar: {
			titleEn: "Correlative Connectors (先...再..., 虽然...但是..., 还是)",
			titleEs: "Conectores Correlativos (先...再..., 虽然...但是..., 还是)",
			summaryEn:
				"Order routines cleanly with 先 + Action 1 + 再 + Action 2, contrast concessions with 虽然...但是..., and present question options with 还是.",
			summaryEs:
				"Ordena rutinas con 先 + Acción 1 + 再 + Acción 2, contrasta con 虽然...但是... y ofrece opciones con 还是.",
			examples: [
				{
					hanzi: "先洗手再吃晚饭。",
					pinyin: "Xiān xǐ shǒu zài chī wǎnfàn.",
					en: "Wash your hands first, then eat dinner.",
					es: "Lávate las manos primero y luego cena.",
				},
				{
					hanzi: "你想喝咖啡还是喝热茶？",
					pinyin: "Nǐ xiǎng hē kāfēi háishi hē rè chá?",
					en: "Do you want to drink coffee or hot tea?",
					es: "¿Quieres beber café o té caliente?",
				},
			],
		},
		toneMode: "pairs",
		wordBank: "actions",
		targetCharacters: ["洗", "穿", "关", "开", "拿", "放"],
		sentenceIds: ["sent_46", "sent_47", "sent_48"],
		passageId: "passage_16",
	},
];

export const COURSE_UNIT_BY_ID = new Map<string, CourseUnit>(
	COURSE_UNITS.map((unit) => [unit.id, unit]),
);

export const TOTAL_COURSE_STEPS =
	COURSE_UNITS.length * COURSE_STEP_KINDS.length;
