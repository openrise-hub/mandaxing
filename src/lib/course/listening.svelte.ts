import { onDestroy } from "svelte";
import { AudioPlayer, type SyllableSpec } from "#lib/audio/reference-audio";

export function listening() {
	const player = new AudioPlayer();
	let active = $state("");
	let failed = $state(false);
	let version = 0;
	function stop() {
		version++;
		player.stop();
		active = "";
		failed = false;
	}
	onDestroy(stop);
	return {
		get active() {
			return active;
		},
		get failed() {
			return failed;
		},
		stop,
		async play(key: string, notes: SyllableSpec[]) {
			const wasPlaying = active === key;
			stop();
			if (wasPlaying) return false;
			const request = version;
			active = key;
			try {
				await player.play(notes);
				return request === version;
			} catch {
				if (request === version) failed = true;
				return false;
			} finally {
				if (request === version) active = "";
			}
		},
	};
}
