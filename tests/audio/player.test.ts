import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	AudioPlayer,
	playSequence,
	SEQUENCE_GAP_MS,
} from "#lib/audio/reference-audio";

function createFakeAudioContext() {
	const sources: Array<{
		buffer: AudioBuffer | null;
		playbackRate: { value: number };
		connect: ReturnType<typeof vi.fn>;
		disconnect: ReturnType<typeof vi.fn>;
		start: ReturnType<typeof vi.fn>;
		stop: ReturnType<typeof vi.fn>;
	}> = [];
	const context = {
		currentTime: 0,
		destination: {},
		createBufferSource: vi.fn(() => {
			const source = {
				buffer: null as AudioBuffer | null,
				playbackRate: { value: 1 },
				connect: vi.fn(),
				disconnect: vi.fn(),
				start: vi.fn(),
				stop: vi.fn(),
			};
			sources.push(source);
			return source;
		}),
	} as unknown as AudioContext;
	return { context, sources };
}

beforeEach(() => {
	vi.useFakeTimers();
});

afterEach(() => {
	vi.useRealTimers();
});

describe("playSequence and AudioPlayer", () => {
	it("scales duration by playbackRate and avoids trailing gap", async () => {
		const { context, sources } = createFakeAudioContext();
		const buffers = [
			{ duration: 0.4 } as AudioBuffer,
			{ duration: 0.6 } as AudioBuffer,
		];

		const promise = playSequence(context, buffers, { playbackRate: 0.5 });
		await vi.advanceTimersByTimeAsync(2500);
		const totalMs = await promise;

		expect(sources).toHaveLength(2);
		expect(sources[0]?.playbackRate.value).toBe(0.5);
		expect(sources[1]?.playbackRate.value).toBe(0.5);
		expect(Math.round(totalMs)).toBe(2000 + SEQUENCE_GAP_MS);
	});

	it("cancels active playback cleanly when stop() is called", async () => {
		const { context, sources } = createFakeAudioContext();
		const player = new AudioPlayer(() => context);
		const buffers = [{ duration: 1.0 } as AudioBuffer];

		const playPromise = player.playBuffers(buffers);
		expect(player.playing).toBe(true);
		player.stop();
		await playPromise;

		expect(player.playing).toBe(false);
		expect(sources[0]?.stop).toHaveBeenCalledTimes(1);
		expect(sources[0]?.disconnect).toHaveBeenCalledTimes(1);
	});
});
