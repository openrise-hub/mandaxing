import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const dataDir = join(here, "..", "src", "lib", "data");

const COMMIT_SHA = "aa25ecce7b7fb02757b2c2b8e3c01aa975812edc";
const MANIFEST_URL = `https://data.jsdelivr.com/v1/package/gh/davinfifield/mp3-chinese-pinyin-sound@${COMMIT_SHA}`;
const CDN_BASE_URL = `https://cdn.jsdelivr.net/gh/davinfifield/mp3-chinese-pinyin-sound@${COMMIT_SHA}/mp3`;

const NEUTRAL_TONE_SYLLABLES = new Set(["de", "dei", "le", "ma", "ne"]);
const NEUTRAL_FALLBACK_TONE = {
	men: 2,
	xie: 4,
	qi: 4,
	me: 1,
	shao: 3,
	hou: 4,
	you: 3,
	shang: 4,
	zi: 3,
	ba: 1,
	huan: 1,
	shi: 2,
	fu: 2,
	yi: 2,
	liang: 4,
	si: 1,
	sheng: 1,
	ge: 1,
	jie: 3,
	di: 4,
	mei: 4,
	kuai: 4,
	huo: 2,
};

function resolveSlug(syllable, tone) {
	const normalized = syllable
		.toLowerCase()
		.trim()
		.replace(/ü/g, "uu")
		.replace(/v/g, "uu");
	const toneNumber =
		tone === 0
			? NEUTRAL_TONE_SYLLABLES.has(normalized)
				? 5
				: (NEUTRAL_FALLBACK_TONE[normalized] ?? 1)
			: tone;
	return `${normalized}${toneNumber}`;
}

const isolated = JSON.parse(
	readFileSync(join(dataDir, "isolated-tones.json"), "utf8"),
);
const pairs = JSON.parse(
	readFileSync(join(dataDir, "tone-pairs.json"), "utf8"),
);
const minimal = JSON.parse(
	readFileSync(join(dataDir, "minimal-pairs.json"), "utf8"),
);
const passages = JSON.parse(
	readFileSync(join(dataDir, "graded-passages.json"), "utf8"),
);
const sentences = JSON.parse(
	readFileSync(join(dataDir, "syntax-sentences.json"), "utf8"),
);
const sandhi = JSON.parse(
	readFileSync(join(dataDir, "tone-sandhi.json"), "utf8"),
);
const dialogues = JSON.parse(
	readFileSync(join(dataDir, "dialogues.json"), "utf8"),
);
const banks = [
	"bank-01-pronouns.json",
	"bank-02-questions.json",
	"bank-03-verbs.json",
	"bank-04-logical.json",
	"bank-05-space-time.json",
	"bank-06-numbers-classifiers.json",
	"bank-07-survival-nouns.json",
	"bank-08-polar-adjectives.json",
	"bank-09-greetings-social.json",
	"bank-10-family-people.json",
	"bank-11-food-drink.json",
	"bank-12-places-daily-life.json",
	"bank-13-weather-seasons.json",
	"bank-14-shopping-money.json",
	"bank-15-transport-directions.json",
	"bank-16-health-body.json",
	"bank-17-work-study.json",
	"bank-18-hobbies-media.json",
	"bank-19-grammar-particles.json",
	"bank-20-daily-actions.json",
].flatMap((fileName) =>
	JSON.parse(readFileSync(join(dataDir, fileName), "utf8")),
);

const slugs = new Map();

function add(syllable, tone, label) {
	const key = resolveSlug(syllable, tone);
	if (!slugs.has(key)) {
		slugs.set(key, label);
	}
}

for (const item of isolated) {
	for (const variant of item.tones) {
		add(item.syllable, variant.tone, item.id);
	}
}
for (const item of pairs) {
	item.syllables.forEach((syllable, index) => {
		add(syllable, item.tones[index], `${item.pair} ${item.hanzi}`);
	});
}
for (const item of minimal) {
	add(item.itemA.syllable, item.itemA.tone, item.id);
	add(item.itemB.syllable, item.itemB.tone, item.id);
}
for (const item of banks) {
	item.syllables.forEach((syllable, index) => {
		add(syllable, item.tones[index], `${item.id} ${item.characters}`);
	});
}
for (const passage of passages) {
	for (const sentence of passage.sentences) {
		sentence.syllables.forEach((syllable, index) => {
			add(syllable, sentence.tones[index], `${passage.id}/${sentence.id}`);
		});
	}
}
for (const sentence of sentences) {
	if (Array.isArray(sentence.syllables) && Array.isArray(sentence.tones)) {
		sentence.syllables.forEach((syllable, index) => {
			add(syllable, sentence.tones[index], `syntax/${sentence.id}`);
		});
	}
}
for (const item of sandhi) {
	item.syllables.forEach((syllable, index) => {
		add(syllable, item.spokenTones[index], `sandhi/${item.id}`);
		add(syllable, item.underlyingTones[index], `sandhi-base/${item.id}`);
	});
}
for (const scene of dialogues) {
	for (const turn of scene.turns) {
		if (Array.isArray(turn.syllables) && Array.isArray(turn.tones)) {
			turn.syllables.forEach((syllable, index) => {
				add(syllable, turn.tones[index], `dialogue/${scene.id}/${turn.id}`);
			});
		}
		if (Array.isArray(turn.options)) {
			for (const opt of turn.options) {
				opt.syllables.forEach((syllable, index) => {
					add(
						syllable,
						opt.tones[index],
						`dialogue/${scene.id}/${turn.id}/${opt.id}`,
					);
				});
			}
		}
	}
}

const manifestResponse = await fetch(MANIFEST_URL, {
	signal: AbortSignal.timeout(15_000),
});
if (!manifestResponse.ok) {
	throw new Error(
		`Failed to fetch audio manifest: HTTP ${manifestResponse.status}`,
	);
}
const manifest = await manifestResponse.json();
const mp3Dir = manifest.files.find((entry) => entry.name === "mp3");
if (!mp3Dir) {
	throw new Error("mp3 directory missing from CDN manifest");
}
const availableFiles = new Set(mp3Dir.files.map((entry) => entry.name));

const sentinelResponse = await fetch(`${CDN_BASE_URL}/ma1.mp3`, {
	method: "HEAD",
	signal: AbortSignal.timeout(15_000),
});
if (!sentinelResponse.ok) {
	throw new Error(`CDN sentinel check failed: HTTP ${sentinelResponse.status}`);
}

const missing = [];
let available = 0;

for (const [key, label] of [...slugs.entries()].sort(([a], [b]) =>
	a.localeCompare(b),
)) {
	if (availableFiles.has(`${key}.mp3`)) {
		available++;
	} else {
		missing.push(`${key}.mp3 (${label})`);
	}
}

console.log(
	`Audio catalog reachability: ${available}/${slugs.size} files available`,
);
if (missing.length > 0) {
	console.log("Missing files:");
	for (const entry of missing) {
		console.log(`  - ${entry}`);
	}
	process.exitCode = 1;
} else {
	console.log("All dataset syllables resolve to CDN files.");
}
