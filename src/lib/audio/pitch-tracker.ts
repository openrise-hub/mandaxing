import { resumeAudioContext } from "./audio-context";
import type {
	PitchFrameMessage,
	PitchWorkerCommand,
	PitchWorkerResponse,
} from "./pitch-protocol";
import { FRAME_SIZE, HOP_SIZE_MS } from "./yin";

export type PitchFrameListener = (frame: PitchFrameMessage) => void;
export type PitchErrorListener = (error: Error) => void;

export class MicrophoneUnavailableError extends Error {
	constructor(message = "Microphone API unavailable") {
		super(message);
		this.name = "MicrophoneUnavailableError";
	}
}

export class MicPitchTracker {
	private worker: Worker | null = null;
	private stream: MediaStream | null = null;
	private source: MediaStreamAudioSourceNode | null = null;
	private analyser: AnalyserNode | null = null;
	private frame: Float32Array<ArrayBuffer> | null = null;
	private timer: ReturnType<typeof setInterval> | null = null;
	private listener: PitchFrameListener | null = null;
	private sessionId = 0;

	async start(
		onFrame: PitchFrameListener,
		onError?: PitchErrorListener,
	): Promise<void> {
		this.stop();
		const activeSession = this.sessionId;

		if (
			typeof navigator === "undefined" ||
			!navigator.mediaDevices ||
			typeof navigator.mediaDevices.getUserMedia !== "function"
		) {
			throw new MicrophoneUnavailableError();
		}

		const context = await resumeAudioContext();
		if (activeSession !== this.sessionId) return;

		const stream = await navigator.mediaDevices.getUserMedia({
			audio: {
				echoCancellation: false,
				noiseSuppression: false,
				autoGainControl: false,
				channelCount: 1,
			},
		});

		if (activeSession !== this.sessionId) {
			for (const track of stream.getTracks()) {
				track.stop();
			}
			return;
		}

		this.stream = stream;
		this.listener = onFrame;

		const worker = new Worker(
			new URL("../workers/pitch.worker.ts", import.meta.url),
			{
				type: "module",
			},
		);
		worker.onmessage = (event: MessageEvent<PitchWorkerResponse>) => {
			if (activeSession !== this.sessionId) return;
			if (event.data.status === "PITCH_FRAME") {
				this.listener?.(event.data);
			}
		};
		worker.onerror = (event: ErrorEvent) => {
			if (activeSession !== this.sessionId) return;
			this.stop();
			onError?.(new Error(event.message || "Pitch worker failed"));
		};
		worker.postMessage({
			command: "INIT",
			sampleRate: context.sampleRate,
		} satisfies PitchWorkerCommand);
		this.worker = worker;

		const source = context.createMediaStreamSource(stream);
		const analyser = context.createAnalyser();
		analyser.fftSize = FRAME_SIZE;
		source.connect(analyser);
		this.source = source;
		this.analyser = analyser;

		this.frame = new Float32Array(FRAME_SIZE);
		this.timer = setInterval(() => this.processFrame(), HOP_SIZE_MS);
	}

	get running(): boolean {
		return this.timer !== null;
	}

	stop(): void {
		this.sessionId += 1;
		if (this.timer !== null) {
			clearInterval(this.timer);
			this.timer = null;
		}
		if (this.worker) {
			this.worker.onmessage = null;
			this.worker.onerror = null;
			this.worker.terminate();
			this.worker = null;
		}
		if (this.source) {
			this.source.disconnect();
			this.source = null;
		}
		if (this.analyser) {
			this.analyser.disconnect();
			this.analyser = null;
		}
		for (const track of this.stream?.getTracks() ?? []) {
			track.stop();
		}
		this.stream = null;
		this.frame = null;
		this.listener = null;
	}

	private processFrame(): void {
		if (!this.analyser || !this.frame || !this.worker) return;
		this.analyser.getFloatTimeDomainData(this.frame);
		const copy = this.frame.slice();
		this.worker.postMessage(
			{
				command: "PROCESS",
				buffer: copy,
			} satisfies PitchWorkerCommand,
			[copy.buffer],
		);
	}
}
