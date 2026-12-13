import { en } from "#lib/i18n/locales/en";
import { es } from "#lib/i18n/locales/es";

export type SyntaxRole =
	| "subject"
	| "time"
	| "location"
	| "negation"
	| "verb"
	| "object";

export interface SyntaxWord {
	id: string;
	characters: string;
	pinyin: string;
	role: SyntaxRole;
	en: string;
	es: string;
}

export interface SyntaxSentence {
	id: string;
	unitId?: string | undefined;
	promptEn: string;
	promptEs: string;
	targetCharacters: string;
	targetOrder: string[];
	allowedAlternatives?: string[][];
	grammarNoteEn?: string | undefined;
	grammarNoteEs?: string | undefined;
	syllables?: string[] | undefined;
	tones?: number[] | undefined;
	wordPool: SyntaxWord[];
}

export type ValidationMessageKey =
	| "empty"
	| "correct"
	| "correctAlternative"
	| "partialValid"
	| "mismatch";

export type RoleOrderReasonKey =
	| "validOrder"
	| "validCanonical"
	| "validTimeFronted"
	| "timeBeforeVerb"
	| "locationBeforeVerb"
	| "defaultOrder";

export interface ValidationResult {
	valid: boolean;
	completed: boolean;
	messageKey: ValidationMessageKey;
	messageEn: string;
	messageEs: string;
	mismatchIndex?: number;
}

function buildRoleResult(valid: boolean, reasonKey: RoleOrderReasonKey) {
	return {
		valid,
		reasonKey,
		reasonEn: en.sentenceBuilder.validation[reasonKey],
		reasonEs: es.sentenceBuilder.validation[reasonKey],
	};
}

function buildValidationResult(
	valid: boolean,
	completed: boolean,
	messageKey: ValidationMessageKey,
	mismatchIndex?: number,
): ValidationResult {
	const result: ValidationResult = {
		valid,
		completed,
		messageKey,
		messageEn: en.sentenceBuilder.validation[messageKey],
		messageEs: es.sentenceBuilder.validation[messageKey],
	};
	if (mismatchIndex !== undefined) {
		result.mismatchIndex = mismatchIndex;
	}
	return result;
}

export function validateRoleOrdering(roles: SyntaxRole[]): {
	valid: boolean;
	reasonKey: RoleOrderReasonKey;
	reasonEn: string;
	reasonEs: string;
} {
	if (roles.length <= 1) {
		return buildRoleResult(true, "validOrder");
	}

	const roleOrderCanonical: Record<SyntaxRole, number> = {
		subject: 1,
		time: 2,
		location: 3,
		negation: 4,
		verb: 5,
		object: 6,
	};

	const roleOrderTimeFronted: Record<SyntaxRole, number> = {
		time: 0,
		subject: 1,
		location: 3,
		negation: 4,
		verb: 5,
		object: 6,
	};

	const isMonotonic = (arr: number[]) =>
		arr.every((val, idx) => idx === 0 || val >= (arr[idx - 1] ?? 0));

	const canonicalRanks = roles.map((r) => roleOrderCanonical[r]);
	if (isMonotonic(canonicalRanks)) {
		return buildRoleResult(true, "validCanonical");
	}

	const timeFrontedRanks = roles.map((r) => roleOrderTimeFronted[r]);
	if (isMonotonic(timeFrontedRanks)) {
		return buildRoleResult(true, "validTimeFronted");
	}

	const verbIdx = roles.indexOf("verb");
	const timeIdx = roles.indexOf("time");
	const locIdx = roles.indexOf("location");

	if (verbIdx !== -1 && timeIdx !== -1 && timeIdx > verbIdx) {
		return buildRoleResult(false, "timeBeforeVerb");
	}

	if (verbIdx !== -1 && locIdx !== -1 && locIdx > verbIdx) {
		return buildRoleResult(false, "locationBeforeVerb");
	}

	return buildRoleResult(false, "defaultOrder");
}

function matchedPrefixLength(
	placedIds: readonly string[],
	candidate: readonly string[],
): number {
	let matched = 0;
	while (
		matched < placedIds.length &&
		matched < candidate.length &&
		placedIds[matched] === candidate[matched]
	) {
		matched += 1;
	}
	return matched;
}

export function validateSentenceAssembly(
	placedIds: string[],
	sentence: SyntaxSentence,
): ValidationResult {
	if (placedIds.length === 0) {
		return buildValidationResult(false, false, "empty");
	}

	const isTargetMatch = (target: string[]) =>
		placedIds.length === target.length &&
		placedIds.every((id, idx) => id === target[idx]);

	if (isTargetMatch(sentence.targetOrder)) {
		return buildValidationResult(true, true, "correct");
	}

	if (sentence.allowedAlternatives) {
		for (const alt of sentence.allowedAlternatives) {
			if (isTargetMatch(alt)) {
				return buildValidationResult(true, true, "correctAlternative");
			}
		}
	}

	const isPrefix = (target: string[]) =>
		placedIds.length < target.length &&
		placedIds.every((id, idx) => id === target[idx]);

	if (isPrefix(sentence.targetOrder)) {
		return buildValidationResult(true, false, "partialValid");
	}

	if (sentence.allowedAlternatives) {
		for (const alt of sentence.allowedAlternatives) {
			if (isPrefix(alt)) {
				return buildValidationResult(true, false, "partialValid");
			}
		}
	}

	const candidates = [
		sentence.targetOrder,
		...(sentence.allowedAlternatives ?? []),
	];
	let bestPrefix = 0;
	for (const candidate of candidates) {
		const prefix = matchedPrefixLength(placedIds, candidate);
		if (prefix > bestPrefix) {
			bestPrefix = prefix;
		}
	}

	return buildValidationResult(
		false,
		placedIds.length === sentence.targetOrder.length,
		"mismatch",
		bestPrefix,
	);
}
