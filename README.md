# Mandaxing

Local-first, bilingual (English / Spanish) Mandarin Chinese study studio built with SvelteKit, Svelte 5, Tailwind CSS, Dexie (IndexedDB), `ts-fsrs`, Web Audio + YIN pitch tracking, and MakeMeAHanzi vector stroke data.

## Features

- **Pinyin and Tones**: Syllable dictionary, 20 two-syllable tone pair combinations, phonetic minimal pairs, blind ear training, and real-time voice pitch contour comparison in a Web Worker.
- **Hanzi Studio**: Upright MakeMeAHanzi stroke order guides on a mǐzìgé grid with bidirectional path validation and radical/phonetic breakdowns.
- **Daily Review**: Local FSRS spaced repetition scheduler covering all 8 vocabulary banks and mastered characters, with category filtering and daily new-card pacing.
- **Vocabulary Matrix**: 8 grammatical word banks with diacritic-insensitive search, Flashcards, Multiple-Choice Learn mode, and Speed Match pairing.
- **Sentence Builder**: Mandarin word-order assembly drills (`S + T + L + V + O` and time-fronted variations).
- **Graded Reader**: HSK 1 passages with synchronized audio speed controls (`0.75x` / `1.0x`), aligned per-character pinyin, and character lookup with direct launch into Hanzi Studio.
- **Local-First Backup**: JSON export and schema-validated import stored strictly in IndexedDB with self-hosted fonts and no tracking or required accounts.

## Tech Stack

- SvelteKit 3 + Svelte 5 (runes mode, static adapter)
- Tailwind CSS 4 + self-hosted `@fontsource` typography
- Dexie (IndexedDB) + `ts-fsrs`
- Web Audio API + `pitchfinder` (YIN in a dedicated Web Worker)
- Vitest + `fake-indexeddb` + Playwright + Biome

## Commands

```bash
pnpm install
pnpm dev
pnpm lint
pnpm check
pnpm test
pnpm verify:audio
pnpm build
pnpm test:e2e
```
