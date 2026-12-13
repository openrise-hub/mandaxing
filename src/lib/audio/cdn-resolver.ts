const CDN_BASE_URL =
	"https://cdn.jsdelivr.net/gh/davinfifield/mp3-chinese-pinyin-sound@aa25ecce7b7fb02757b2c2b8e3c01aa975812edc/mp3";
const CACHE_NAME = "mandaxing-audio-cache-v1";
export const FETCH_TIMEOUT_MS = 10_000;

const SYLLABLE_PATTERN = /^[a-z]{1,6}$/;

const NEUTRAL_TONE_SYLLABLES = new Set(["de", "dei", "le", "ma", "ne"]);

const NEUTRAL_FALLBACK_TONE: Record<string, number> = {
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

export class AudioUnavailableError extends Error {
	readonly syllable: string;
	readonly tone: number;

	constructor(syllable: string, tone: number) {
		super(`Audio unavailable: ${syllable} (tone ${tone})`);
		this.name = "AudioUnavailableError";
		this.syllable = syllable;
		this.tone = tone;
	}
}

export function resolveAudioSlug(syllable: string, tone: number): string {
	const normalized = syllable
		.toLowerCase()
		.trim()
		.replace(/ü/g, "uu")
		.replace(/v/g, "uu");
	if (!SYLLABLE_PATTERN.test(normalized)) {
		throw new AudioUnavailableError(syllable, tone);
	}
	if (!Number.isInteger(tone) || tone < 0 || tone > 4) {
		throw new AudioUnavailableError(syllable, tone);
	}
	const toneNumber =
		tone === 0
			? NEUTRAL_TONE_SYLLABLES.has(normalized)
				? 5
				: (NEUTRAL_FALLBACK_TONE[normalized] ?? 1)
			: tone;
	return `${normalized}${toneNumber}`;
}

export function getAudioUrl(syllable: string, tone: number): string {
	return `${CDN_BASE_URL}/${resolveAudioSlug(syllable, tone)}.mp3`;
}

async function openCache(): Promise<Cache | undefined> {
	if (typeof caches === "undefined") return undefined;
	try {
		return await caches.open(CACHE_NAME);
	} catch {
		return undefined;
	}
}

async function safeCacheMatch(
	cache: Cache | undefined,
	url: string,
): Promise<Response | undefined> {
	if (!cache) return undefined;
	try {
		return await cache.match(url);
	} catch {
		return undefined;
	}
}

async function safeCachePut(
	cache: Cache | undefined,
	url: string,
	response: Response,
): Promise<void> {
	if (!cache) return;
	try {
		await cache.put(url, response);
	} catch {
		return;
	}
}

function buildSignal(callerSignal?: AbortSignal): AbortSignal {
	const timeoutSignal = AbortSignal.timeout(FETCH_TIMEOUT_MS);
	if (!callerSignal) return timeoutSignal;
	return AbortSignal.any([callerSignal, timeoutSignal]);
}

export async function fetchAudioBuffer(
	audioContext: BaseAudioContext,
	syllable: string,
	tone: number,
	signal?: AbortSignal,
): Promise<AudioBuffer> {
	const url = getAudioUrl(syllable, tone);
	const cache = await openCache();
	const cached = await safeCacheMatch(cache, url);

	const response =
		cached ??
		(await fetch(url, {
			mode: "cors",
			signal: buildSignal(signal),
		}));
	if (!response.ok) {
		throw new AudioUnavailableError(syllable, tone);
	}

	const rawBytes = await response.arrayBuffer();
	const decoded = await audioContext.decodeAudioData(rawBytes.slice(0));

	if (!cached && cache) {
		const contentType = response.headers.get("Content-Type") ?? "audio/mpeg";
		await safeCachePut(
			cache,
			url,
			new Response(rawBytes, {
				status: 200,
				headers: { "Content-Type": contentType },
			}),
		);
	}

	return decoded;
}
