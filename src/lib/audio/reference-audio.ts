import { getAudioContext, resumeAudioContext } from "./audio-context";
import { fetchAudioBuffer } from "./cdn-resolver";
import { analyzeContour, type ContourPoint } from "./yin";

export interface SyllableSpec {
	syllable: string;
	tone: number;
}

export interface PlaySequenceOptions {
	playbackRate?: number | undefined;
	signal?: AbortSignal | undefined;
}

export const SEQUENCE_GAP_MS = 60;

export async function fetchSequence(
	audioContext: BaseAudioContext,
	specs: SyllableSpec[],
	signal?: AbortSignal,
): Promise<AudioBuffer[]> {
	return Promise.all(
		specs.map(({ syllable, tone }) =>
			fetchAudioBuffer(audioContext, syllable, tone, signal),
		),
	);
}

export function sequenceDurationMs(
	buffers: AudioBuffer[],
	playbackRate = 1,
): number {
	const rate = playbackRate > 0 ? playbackRate : 1;
	const speechMs = buffers.reduce(
		(total, buffer) => total + (buffer.duration / rate) * 1000,
		0,
	);
	const gapMs = Math.max(0, buffers.length - 1) * SEQUENCE_GAP_MS;
	return speechMs + gapMs;
}

export async function playSequence(
	audioContext: BaseAudioContext,
	buffers: AudioBuffer[],
	options: PlaySequenceOptions = {},
): Promise<number> {
	if (buffers.length === 0 || options.signal?.aborted) {
		return 0;
	}
	const rate =
		options.playbackRate && options.playbackRate > 0 ? options.playbackRate : 1;
	const startAt = audioContext.currentTime + 0.05;
	let cursor = startAt;
	const sources: AudioBufferSourceNode[] = [];

	for (let index = 0; index < buffers.length; index++) {
		const buffer = buffers[index];
		if (!buffer) continue;
		const source = audioContext.createBufferSource();
		source.buffer = buffer;
		source.playbackRate.value = rate;
		source.connect(audioContext.destination);
		source.start(cursor);
		sources.push(source);
		cursor += buffer.duration / rate;
		if (index < buffers.length - 1) {
			cursor += SEQUENCE_GAP_MS / 1000;
		}
	}

	const totalMs = (cursor - startAt) * 1000;

	const stopSources = () => {
		for (const source of sources) {
			try {
				source.stop();
			} catch {
				source.disconnect();
				continue;
			}
			source.disconnect();
		}
	};

	await new Promise<void>((resolve) => {
		const cleanup = () => {
			options.signal?.removeEventListener("abort", onAbort);
		};
		const onAbort = () => {
			clearTimeout(timer);
			stopSources();
			cleanup();
			resolve();
		};
		const timer = setTimeout(() => {
			cleanup();
			for (const source of sources) {
				source.disconnect();
			}
			resolve();
		}, totalMs);
		if (options.signal?.aborted) {
			onAbort();
			return;
		}
		options.signal?.addEventListener("abort", onAbort, { once: true });
	});

	return totalMs;
}

export class AudioPlayer {
	private controller: AbortController | null = null;
	private isPlaying = false;
	private readonly contextProvider: () => BaseAudioContext;

	constructor(contextProvider: () => BaseAudioContext = getAudioContext) {
		this.contextProvider = contextProvider;
	}

	get playing(): boolean {
		return this.isPlaying;
	}

	stop(): void {
		if (this.controller) {
			this.controller.abort();
			this.controller = null;
		}
		this.isPlaying = false;
	}

	async playBuffers(
		buffers: AudioBuffer[],
		options: { playbackRate?: number | undefined } = {},
	): Promise<void> {
		this.stop();
		const controller = new AbortController();
		this.controller = controller;
		this.isPlaying = true;
		try {
			const context = this.contextProvider();
			await playSequence(context, buffers, {
				playbackRate: options.playbackRate,
				signal: controller.signal,
			});
		} finally {
			if (this.controller === controller) {
				this.controller = null;
				this.isPlaying = false;
			}
		}
	}

	async play(
		specs: SyllableSpec[],
		options: { playbackRate?: number | undefined } = {},
	): Promise<void> {
		if (specs.length === 0) return;
		this.stop();
		const controller = new AbortController();
		this.controller = controller;
		this.isPlaying = true;
		try {
			await resumeAudioContext();
			if (controller.signal.aborted) return;
			const context = this.contextProvider();
			const buffers = await fetchSequence(context, specs, controller.signal);
			if (controller.signal.aborted) return;
			await playSequence(context, buffers, {
				playbackRate: options.playbackRate,
				signal: controller.signal,
			});
		} finally {
			if (this.controller === controller) {
				this.controller = null;
				this.isPlaying = false;
			}
		}
	}
}

export function extractReferenceContour(
	buffers: AudioBuffer[],
): ContourPoint[] {
	const points: ContourPoint[] = [];
	let offsetMs = 0;

	for (const buffer of buffers) {
		const contour = analyzeContour(buffer.getChannelData(0), buffer.sampleRate);
		for (const point of contour) {
			points.push({
				timeMs: point.timeMs + offsetMs,
				frequency: point.frequency,
			});
		}
		offsetMs += buffer.duration * 1000 + SEQUENCE_GAP_MS;
	}

	return points;
}
