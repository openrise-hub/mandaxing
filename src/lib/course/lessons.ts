import type { CourseUnit } from "#lib/data/course-units";
import passages from "#lib/data/graded-passages.json";
import sentences from "#lib/data/syntax-sentences.json";
import { ALL_WORD_BANK_ITEMS } from "#lib/data/word-banks";
import type { SyntaxSentence } from "#lib/syntax/validator";

const topics: Record<string, [string, string]> = {
	unit_01: ["ma", "你好 我 叫 是 学生 他 不 老师"],
	unit_02: ["ba", "爸爸 妈妈 哥哥 姐姐 医生 有 没 吗"],
	unit_03: ["tian", "今天 明天 早上 点 晚上 学习 学校 睡觉"],
	unit_04: ["he", "喝 吃 水 饭 茶 杯 想 饭店"],
	unit_05: ["che", "在 住 北京 朋友 去 火车 回 家"],
	unit_06: ["shu", "看 书 公司 工作 会 说 汉语 听"],
	unit_07: ["mai", "买 衣服 便宜 商店 苹果 钱 多少 新"],
	unit_08: ["re", "天气 热 冷 一起 电影 都 高兴 下雨"],
	unit_09: ["feng", "春天 夏天 秋天 冬天 暖和 凉快 已经 下雪"],
	unit_10: ["shi", "超市 水果 白色 红色 信用卡 付钱 块 用"],
	unit_11: ["lu", "地铁站 医院 旁边 往 路口 左边 右边 近"],
	unit_12: ["shou", "弟弟 感冒 发烧 头疼 吃药 身体 锻炼 健康"],
	unit_13: ["hui", "会议 重要 同事 帮助 准备 考试 成绩 复习"],
	unit_14: ["chang", "爱好 听音乐 游泳 手机 照相 足球 比赛 公园"],
	unit_15: ["bi", "比 昨天 更 正在 以前 过 暖和 已经"],
	unit_16: ["xi", "虽然 但是 出去 洗手 再 晚饭 咖啡 茶"],
};
const bank = new Map(ALL_WORD_BANK_ITEMS.map((w) => [w.characters, w]));
export function lessonContent(unit: CourseUnit) {
	const topic = topics[unit.id];
	if (!topic) throw new Error(unit.id);
	const [syllable, list] = topic;
	const words = list.split(" ").map((key) => {
		const word = bank.get(key);
		if (!word) throw new Error(key);
		return word;
	});
	const passage = passages.find((item) => item.id === unit.passageId);
	if (!passage) throw new Error(unit.passageId);
	return {
		words,
		syllable,
		passage,
		sentences: sentences.filter((s) =>
			unit.sentenceIds.includes(s.id),
		) as SyntaxSentence[],
	};
}
export type LessonContent = ReturnType<typeof lessonContent>;
export function sound(item: {
	syllables: readonly string[];
	tones: readonly number[];
}) {
	return item.syllables.map((syllable, i) => ({
		syllable,
		tone: item.tones[i] ?? 0,
	}));
}
