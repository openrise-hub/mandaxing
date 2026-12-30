<script lang="ts">
	import { lessonContent } from "#lib/course/lessons";
	import type { CourseUnit } from "#lib/data/course-units";
	import { syllableToTonePinyin } from "#lib/data/pinyin";

	let { unit }: { unit: CourseUnit } = $props();
	let syllable = $derived(lessonContent(unit).syllable);
	const paths = [
		"M14 26H174",
		"M14 90Q78 89 174 57",
		"M14 112C78 128 86 165 132 121Q155 102 174 101",
		"M14 154C77 163 95 195 174 189",
	];
</script>

<svg viewBox="0 0 240 210" aria-hidden="true" class="w-full">
	{#each paths as path, i}
		<path d={path} fill="none" stroke="var(--color-tone-{i + 1})" stroke-width="6" stroke-linecap="round" />
		<text x="205" y={32+50*i} text-anchor="middle" font-size={syllable.length>3 ? 15:19} font-weight="700">{syllableToTonePinyin(syllable, i + 1)}</text>
	{/each}
</svg>

<style>
	svg {
		background-color: #fffcf6;
		background-image:
			linear-gradient(to right, #e8d7c5 1px, transparent 1px),
			linear-gradient(to bottom, #e8d7c5 1px, transparent 1px);
		background-size: 7.14% 8.33%;
		border: 1px solid #e8d7c5;
	}
</style>
