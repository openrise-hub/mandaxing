import type { CourseStepKind, CourseUnit } from "#lib/data/course-units";
import { appView } from "#lib/state/app-view.svelte";
import { course } from "#lib/state/course.svelte";
import { gradedReader } from "#lib/state/graded-reader.svelte";
import { studio } from "#lib/state/hanzi-studio.svelte";
import { syntaxAssembly } from "#lib/state/syntax-assembly.svelte";
import { lab } from "#lib/state/tone-lab.svelte";
import { wordMatrix } from "#lib/state/word-matrix.svelte";

export function launchCourseStep(unit: CourseUnit, step: CourseStepKind): void {
	course.setActiveStep(unit.id, step);

	if (step === "grammar") {
		appView.set("course");
		return;
	}
	if (step === "tones") {
		lab.setMode(unit.toneMode);
		appView.set("lab");
		return;
	}
	if (step === "vocabulary") {
		wordMatrix.selectedCategory = unit.wordBank;
		wordMatrix.searchQuery = "";
		appView.set("matrix");
		return;
	}
	if (step === "hanzi") {
		const firstChar = unit.targetCharacters[0];
		if (firstChar) {
			void studio.selectCharacter(firstChar);
		}
		appView.set("studio");
		return;
	}
	if (step === "sentences") {
		syntaxAssembly.setUnitFilter(unit.id);
		appView.set("sentences");
		return;
	}
	gradedReader.selectPassageById(unit.passageId);
	appView.set("reader");
}

export function launchUnitCheckpoint(unit: CourseUnit): void {
	course.clearActiveStep();
	course.openCheckpoint(unit.id);
	appView.set("course");
}
