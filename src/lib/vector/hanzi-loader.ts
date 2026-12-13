const CDN_BASE_URL = "https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0.1";
const CACHE_NAME = "mandaxing-hanzi-cache-v1";
export const FETCH_TIMEOUT_MS = 10_000;

const SINGLE_HAN_CHARACTER = /^\p{Script=Han}$/u;

export interface HanziStrokeData {
	strokes: string[];
	medians: number[][][];
}

export class HanziDataUnavailableError extends Error {
	readonly character: string;

	constructor(character: string) {
		super(`Hanzi data unavailable: ${character}`);
		this.name = "HanziDataUnavailableError";
		this.character = character;
	}
}

export function getHanziDataUrl(character: string): string {
	const trimmed = character.trim();
	if (!SINGLE_HAN_CHARACTER.test(trimmed)) {
		throw new HanziDataUnavailableError(character);
	}
	return `${CDN_BASE_URL}/${encodeURIComponent(trimmed)}.json`;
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

function parseMedian(character: string, value: unknown): number[][] {
	if (!Array.isArray(value) || value.length === 0) {
		throw new HanziDataUnavailableError(character);
	}
	return value.map((pair) => {
		if (
			!Array.isArray(pair) ||
			pair.length !== 2 ||
			typeof pair[0] !== "number" ||
			typeof pair[1] !== "number" ||
			!Number.isFinite(pair[0]) ||
			!Number.isFinite(pair[1])
		) {
			throw new HanziDataUnavailableError(character);
		}
		return [pair[0], pair[1]];
	});
}

function parseStrokeData(character: string, payload: unknown): HanziStrokeData {
	if (typeof payload !== "object" || payload === null) {
		throw new HanziDataUnavailableError(character);
	}
	const data = payload as { strokes?: unknown; medians?: unknown };
	if (!Array.isArray(data.strokes) || !Array.isArray(data.medians)) {
		throw new HanziDataUnavailableError(character);
	}
	const strokes = data.strokes.map((stroke) => {
		if (typeof stroke !== "string" || stroke.length === 0) {
			throw new HanziDataUnavailableError(character);
		}
		return stroke;
	});
	const medians = data.medians.map((median) => parseMedian(character, median));
	if (strokes.length === 0 || strokes.length !== medians.length) {
		throw new HanziDataUnavailableError(character);
	}
	return { strokes, medians };
}

export async function fetchHanziData(
	character: string,
	signal?: AbortSignal,
): Promise<HanziStrokeData> {
	const url = getHanziDataUrl(character);
	const cache = await openCache();
	const cached = await safeCacheMatch(cache, url);

	const response =
		cached ??
		(await fetch(url, {
			mode: "cors",
			signal: buildSignal(signal),
		}));
	if (!response.ok) {
		throw new HanziDataUnavailableError(character);
	}

	const rawText = await response.text();
	let payload: unknown;
	try {
		payload = JSON.parse(rawText);
	} catch {
		throw new HanziDataUnavailableError(character);
	}
	const parsed = parseStrokeData(character, payload);

	if (!cached && cache) {
		await safeCachePut(
			cache,
			url,
			new Response(rawText, {
				status: 200,
				headers: { "Content-Type": "application/json" },
			}),
		);
	}

	return parsed;
}
