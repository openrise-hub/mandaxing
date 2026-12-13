import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	MicPitchTracker,
	MicrophoneUnavailableError,
} from "#lib/audio/pitch-tracker";

const resumeMock = vi.fn(async () => undefined);
const disconnectMock = vi.fn();
const analyserDisconnectMock = vi.fn();
const connectMock = vi.fn();

const mockAudioContext = {
	sampleRate: 48_000,
	state: "suspended" as AudioContextState,
	resume: resumeMock,
	createMediaStreamSource: vi.fn(() => ({
		connect: connectMock,
		disconnect: disconnectMock,
	})),
	createAnalyser: vi.fn(() => ({
		fftSize: 0,
		getFloatTimeDomainData: vi.fn((arr: Float32Array) => {
			arr.fill(0.1);
		}),
		disconnect: analyserDisconnectMock,
	})),
};

vi.mock("#lib/audio/audio-context", () => ({
	getAudioContext: () => mockAudioContext,
	resumeAudioContext: async () => {
		await mockAudioContext.resume();
		return mockAudioContext;
	},
}));

class FakeWorker {
	static instances: FakeWorker[] = [];
	onmessage: ((event: MessageEvent) => void) | null = null;
	onerror: ((event: ErrorEvent) => void) | null = null;
	postMessage = vi.fn();
	terminate = vi.fn();

	constructor() {
		FakeWorker.instances.push(this);
	}
}

function createFakeStream() {
	const stop = vi.fn();
	return {
		stop,
		stream: {
			getTracks: () => [{ stop }],
		} as unknown as MediaStream,
	};
}

beforeEach(() => {
	vi.useFakeTimers();
	FakeWorker.instances = [];
	resumeMock.mockClear();
	disconnectMock.mockClear();
	analyserDisconnectMock.mockClear();
	connectMock.mockClear();
	vi.stubGlobal("Worker", FakeWorker);
});

afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllGlobals();
});

describe("MicPitchTracker lifecycle", () => {
	it("resumes AudioContext, transfers ArrayBuffer, and disconnects source on stop", async () => {
		const fake = createFakeStream();
		vi.stubGlobal("navigator", {
			mediaDevices: {
				getUserMedia: vi.fn(async () => fake.stream),
			},
		});

		const tracker = new MicPitchTracker();
		await tracker.start(() => {});

		expect(resumeMock).toHaveBeenCalledTimes(1);
		const worker = FakeWorker.instances[0];
		expect(worker).toBeDefined();

		vi.advanceTimersByTime(25);
		expect(worker?.postMessage).toHaveBeenCalledTimes(2);
		const secondCall = worker?.postMessage.mock.calls[1];
		expect(Array.isArray(secondCall?.[1])).toBe(true);
		expect(secondCall?.[1]?.[0]).toBeInstanceOf(ArrayBuffer);

		tracker.stop();
		expect(disconnectMock).toHaveBeenCalledTimes(1);
		expect(fake.stop).toHaveBeenCalledTimes(1);
		expect(worker?.terminate).toHaveBeenCalledTimes(1);
	});

	it("stops a MediaStream that resolves after stop() was called", async () => {
		const fake = createFakeStream();
		let resolveMedia!: (stream: MediaStream) => void;
		vi.stubGlobal("navigator", {
			mediaDevices: {
				getUserMedia: vi.fn(
					() =>
						new Promise<MediaStream>((resolve) => {
							resolveMedia = resolve;
						}),
				),
			},
		});

		const tracker = new MicPitchTracker();
		const pending = tracker.start(() => {});
		await Promise.resolve();
		await Promise.resolve();
		tracker.stop();
		resolveMedia(fake.stream);
		await pending;

		expect(fake.stop).toHaveBeenCalledTimes(1);
		expect(tracker.running).toBe(false);
		expect(FakeWorker.instances.length).toBe(0);
	});

	it("tears down previous stream and worker on overlapping start()", async () => {
		const first = createFakeStream();
		const second = createFakeStream();
		const getUserMedia = vi
			.fn()
			.mockResolvedValueOnce(first.stream)
			.mockResolvedValueOnce(second.stream);
		vi.stubGlobal("navigator", { mediaDevices: { getUserMedia } });

		const tracker = new MicPitchTracker();
		await tracker.start(() => {});
		await tracker.start(() => {});

		expect(first.stop).toHaveBeenCalledTimes(1);
		expect(FakeWorker.instances[0]?.terminate).toHaveBeenCalledTimes(1);
		expect(tracker.running).toBe(true);

		tracker.stop();
		expect(second.stop).toHaveBeenCalledTimes(1);
	});

	it("cleans up when worker emits an error", async () => {
		const fake = createFakeStream();
		vi.stubGlobal("navigator", {
			mediaDevices: {
				getUserMedia: vi.fn(async () => fake.stream),
			},
		});

		const onError = vi.fn();
		const tracker = new MicPitchTracker();
		await tracker.start(() => {}, onError);

		const worker = FakeWorker.instances[0];
		expect(worker?.onerror).toBeTypeOf("function");
		worker?.onerror?.({ message: "boom" } as ErrorEvent);

		expect(fake.stop).toHaveBeenCalledTimes(1);
		expect(tracker.running).toBe(false);
		expect(onError).toHaveBeenCalledTimes(1);
	});

	it("throws MicrophoneUnavailableError when navigator.mediaDevices is missing", async () => {
		vi.stubGlobal("navigator", {});
		const tracker = new MicPitchTracker();
		await expect(tracker.start(() => {})).rejects.toBeInstanceOf(
			MicrophoneUnavailableError,
		);
	});
});
