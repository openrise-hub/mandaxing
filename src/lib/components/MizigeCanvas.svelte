<script lang="ts">
	import { onDestroy } from "svelte";
	import { studio as defaultStudio, type HanziStudio } from "#lib/state/hanzi-studio.svelte";
	import {
		HANZI_Y_OFFSET,
		svgToHanziPoint,
		type VectorPoint,
	} from "#lib/vector/stroke-evaluator";

	interface Props {
		studio?: HanziStudio;
		disabled?: boolean | undefined;
		demoPlaying?: boolean | undefined;
		onDemoStop?: () => void;
	}

	let {
		studio = defaultStudio,
		disabled = false,
		demoPlaying = false,
		onDemoStop,
	}: Props = $props();

	const VIEW_SIZE = 1024;
	const STROKE_DURATION_MS = 550;
	const STROKE_PAUSE_MS = 120;

	let svg: SVGSVGElement | null = $state(null);
	let tracing = $state(false);
	let trail = $state<VectorPoint[]>([]);
	let demoStrokeIndex = $state(-1);
	let demoTrail = $state<VectorPoint[]>([]);
	let demoHead = $state<VectorPoint | null>(null);
	let rafId: number | null = null;
	let timerId: ReturnType<typeof setTimeout> | null = null;

	function stopDemoTimers(): void {
		if (rafId !== null) {
			cancelAnimationFrame(rafId);
			rafId = null;
		}
		if (timerId !== null) {
			clearTimeout(timerId);
			timerId = null;
		}
		demoStrokeIndex = -1;
		demoTrail = [];
		demoHead = null;
	}

	onDestroy(() => {
		stopDemoTimers();
	});

	function sampleMedian(median: number[][], progress: number): VectorPoint[] {
		if (median.length === 0) return [];
		const pts = median
			.filter(
				(pair): pair is [number, number] =>
					typeof pair[0] === "number" && typeof pair[1] === "number",
			)
			.map(([x, y]) => ({ x, y }));
		if (pts.length <= 1 || progress >= 1) return pts;
		if (progress <= 0) return [pts[0] as VectorPoint];

		let totalLen = 0;
		const segLens: number[] = [];
		for (let i = 1; i < pts.length; i++) {
			const a = pts[i - 1] as VectorPoint;
			const b = pts[i] as VectorPoint;
			const len = Math.hypot(b.x - a.x, b.y - a.y);
			segLens.push(len);
			totalLen += len;
		}
		if (totalLen === 0) return [pts[0] as VectorPoint];

		const targetLen = totalLen * progress;
		const out: VectorPoint[] = [pts[0] as VectorPoint];
		let acc = 0;
		for (let i = 0; i < segLens.length; i++) {
			const segLen = segLens[i] as number;
			const a = pts[i] as VectorPoint;
			const b = pts[i + 1] as VectorPoint;
			if (acc + segLen <= targetLen) {
				out.push(b);
				acc += segLen;
			} else {
				const t = segLen > 0 ? (targetLen - acc) / segLen : 1;
				out.push({
					x: a.x + (b.x - a.x) * t,
					y: a.y + (b.y - a.y) * t,
				});
				break;
			}
		}
		return out;
	}

	$effect(() => {
		const playing = demoPlaying;
		const medians = studio.strokeData?.medians;
		if (!playing || !medians || medians.length === 0) {
			stopDemoTimers();
			return;
		}

		const prefersReduced =
			typeof window !== "undefined" &&
			window.matchMedia("(prefers-reduced-motion: reduce)").matches;

		let currentIdx = 0;
		let cancelled = false;

		if (prefersReduced) {
			const stepStroke = () => {
				if (cancelled) return;
				if (currentIdx >= medians.length) {
					stopDemoTimers();
					onDemoStop?.();
					return;
				}
				const median = medians[currentIdx] ?? [];
				const sampled = sampleMedian(median, 1);
				demoStrokeIndex = currentIdx;
				demoTrail = sampled;
				demoHead = sampled[sampled.length - 1] ?? null;
				currentIdx += 1;
				timerId = setTimeout(stepStroke, 450);
			};
			stepStroke();
			return () => {
				cancelled = true;
				stopDemoTimers();
			};
		}

		const slotMs = STROKE_DURATION_MS + STROKE_PAUSE_MS;
		const startMs = performance.now();
		const tick = (now: number) => {
			if (cancelled) return;
			const elapsed = now - startMs;
			const strokeIdx = Math.floor(elapsed / slotMs);
			if (strokeIdx >= medians.length) {
				stopDemoTimers();
				onDemoStop?.();
				return;
			}
			const within = elapsed - strokeIdx * slotMs;
			const progress = Math.min(1, within / STROKE_DURATION_MS);
			const median = medians[strokeIdx] ?? [];
			const sampled = sampleMedian(median, progress);
			demoStrokeIndex = strokeIdx;
			demoTrail = sampled;
			demoHead = sampled[sampled.length - 1] ?? null;
			rafId = requestAnimationFrame(tick);
		};
		rafId = requestAnimationFrame(tick);

		return () => {
			cancelled = true;
			stopDemoTimers();
		};
	});

	function toLocalPoint(event: PointerEvent): VectorPoint {
		const element = svg;
		if (!element) return { x: 0, y: 0 };
		const rect = element.getBoundingClientRect();
		if (rect.width === 0 || rect.height === 0) return { x: 0, y: 0 };
		return svgToHanziPoint({
			x: ((event.clientX - rect.left) / rect.width) * VIEW_SIZE,
			y: ((event.clientY - rect.top) / rect.height) * VIEW_SIZE,
		});
	}

	function startTrace(event: PointerEvent): void {
		if (disabled || !studio.strokeData) return;
		if (demoPlaying) {
			onDemoStop?.();
		}
		svg?.setPointerCapture(event.pointerId);
		tracing = true;
		trail = [toLocalPoint(event)];
	}

	function extendTrace(event: PointerEvent): void {
		if (!tracing) return;
		trail = [...trail, toLocalPoint(event)];
	}

	function endTrace(event: PointerEvent): void {
		if (!tracing) return;
		const points = [...trail, toLocalPoint(event)];
		tracing = false;
		trail = [];
		if (points.length >= 2) {
			studio.submitStroke(points);
		}
	}

	function cancelTrace(): void {
		tracing = false;
		trail = [];
	}

	let activeGuide = $derived.by(() => {
		if (disabled || tracing || demoPlaying || !studio.strokeData) return null;
		if (studio.blindMode && !studio.hintActive) return null;
		const medians = studio.strokeData.medians;
		const strokeIdx = studio.completedStrokes;
		if (strokeIdx >= medians.length) return null;
		const median = medians[strokeIdx];
		if (!median || median.length < 2) return null;
		const p0 = median[0];
		const p1 = median[1];
		if (!p0 || !p1) return null;
		const x0 = p0[0];
		const y0 = p0[1];
		const x1 = p1[0];
		const y1 = p1[1];
		if (
			typeof x0 !== "number" ||
			typeof y0 !== "number" ||
			typeof x1 !== "number" ||
			typeof y1 !== "number"
		) {
			return null;
		}

		const angle = Math.atan2(y1 - y0, x1 - x0);
		const dist = Math.hypot(x1 - x0, y1 - y0);
		const arrowLen = Math.max(50, Math.min(100, dist * 0.8));
		const tipX = x0 + Math.cos(angle) * arrowLen;
		const tipY = y0 + Math.sin(angle) * arrowLen;
		const headLen = 22;
		const headAngle = Math.PI / 6;
		const wing1X = tipX - headLen * Math.cos(angle - headAngle);
		const wing1Y = tipY - headLen * Math.sin(angle - headAngle);
		const wing2X = tipX - headLen * Math.cos(angle + headAngle);
		const wing2Y = tipY - headLen * Math.sin(angle + headAngle);

		return {
			x0,
			y0,
			tipX,
			tipY,
			headPoints: `${tipX.toFixed(1)},${tipY.toFixed(1)} ${wing1X.toFixed(1)},${wing1Y.toFixed(1)} ${wing2X.toFixed(1)},${wing2Y.toFixed(1)}`,
		};
	});

	function strokeOpacity(index: number): number {
		if (demoPlaying) {
			if (index < demoStrokeIndex) return 0.55;
			if (index === demoStrokeIndex) return 0.28;
			return 0.08;
		}
		if (index < studio.completedStrokes) return 1;
		if (studio.blindMode) {
			return studio.hintActive && index === studio.completedStrokes ? 0.18 : 0;
		}
		return 0.12;
	}
</script>

<div
	class="mech-card relative aspect-square w-full max-w-[380px] mx-auto overflow-hidden bg-card"
	class:border-alert={studio.feedback === "rejected"}
>
	<svg
		bind:this={svg}
		viewBox="0 0 {VIEW_SIZE} {VIEW_SIZE}"
		class="h-full w-full touch-none select-none"
		class:cursor-crosshair={!disabled}
		class:cursor-not-allowed={disabled}
		role="img"
		aria-label={studio.current?.character ?? ""}
		onpointerdown={startTrace}
		onpointermove={extendTrace}
		onpointerup={endTrace}
		onpointercancel={cancelTrace}
	>
		<rect
			x="8"
			y="8"
			width="1008"
			height="1008"
			fill="none"
			class="stroke-ink-muted"
			stroke-width="2"
		/>
		<g class="stroke-ink-muted" stroke-width="2" stroke-dasharray="12 12">
			<line x1="512" y1="8" x2="512" y2="1016" />
			<line x1="8" y1="512" x2="1016" y2="512" />
			<line x1="8" y1="8" x2="1016" y2="1016" />
			<line x1="1016" y1="8" x2="8" y2="1016" />
		</g>
		<g transform="scale(1, -1) translate(0, -{HANZI_Y_OFFSET})">
			{#each studio.strokeData?.strokes ?? [] as path, index (index)}
				<path
					d={path}
					class="fill-ink"
					opacity={strokeOpacity(index)}
				/>
			{/each}
			{#if demoPlaying && demoTrail.length > 0}
				<g class="pointer-events-none select-none">
					{#if demoTrail.length > 1}
						<polyline
							points={demoTrail.map((point) => `${point.x},${point.y}`).join(" ")}
							fill="none"
							class="stroke-tone-2-strong"
							stroke-width="18"
							stroke-linecap="round"
							stroke-linejoin="round"
						/>
					{/if}
					{#if demoHead}
						<circle
							cx={demoHead.x}
							cy={demoHead.y}
							r="20"
							class="fill-tone-1 stroke-ink"
							stroke-width="4"
						/>
					{/if}
				</g>
			{/if}
			{#if activeGuide}
				<g class="pointer-events-none select-none">
					<line
						x1={activeGuide.x0}
						y1={activeGuide.y0}
						x2={activeGuide.tipX}
						y2={activeGuide.tipY}
						class="stroke-action"
						stroke-width="8"
						stroke-linecap="round"
					/>
					<polygon
						points={activeGuide.headPoints}
						class="fill-action"
					/>
					<circle
						cx={activeGuide.x0}
						cy={activeGuide.y0}
						r="16"
						class="fill-action stroke-card"
						stroke-width="4"
					/>
				</g>
			{/if}
			{#if trail.length > 1}
				<polyline
					points={trail.map((point) => `${point.x},${point.y}`).join(" ")}
					fill="none"
					class="stroke-action"
					stroke-width="10"
					stroke-linecap="round"
					stroke-linejoin="round"
				/>
			{/if}
		</g>
	</svg>
</div>
