# 🌱 Sprout — early learning for ages 3 to 5

Sprout is a tablet-first learning app for 3 to 5 year olds: phonics, numbers, mark making, movement and feelings. It is built as an installable web app (PWA) that works offline. It has no ads, no accounts and no tracking, and all data stays on the device.

This repository is the **MVP prototype** of the *Early Years Learning App (Ages 3–5) — Product Specification*. It covers the roadmap's MVP scope: phonics stages 0–2, maths to 10 (and beyond for 5-year-olds), Mark Makers tracing, a parent area and offline play.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit + integration tests (Vitest)
npm run build      # production build in dist/ (static files, works from any folder)
npm run preview    # serve the production build
```

Best on a tablet in landscape. Add to home screen to install it. After the first visit it runs fully offline.

## What's in it

**Today's Path:** the daily session from the spec. Hello → warm-up review → learn a new sound card → practise it → a maths game → tracing → a movement break → goodbye with a sticker and an off-screen "Go Do" mission for the grown-up. The session ends on purpose; there is no "one more".

| World | Games |
| --- | --- |
| 🌻 Sound Garden | Sound Safari (who makes this sound?), Rhyme Pairs (memory), Robot Talk (oral blending), Sound to Picture, Picture to Sound, Sound to Letter, Odd One Out, Sound Train (blending to read), My Sound Deck |
| 🏘️ Number Town | Count the Critters, Flash Peek (subitising with dice and ten frames), More or Fewer, Number Match, Block Builder (number bonds), Pattern Train |
| ✏️ Mark Makers | Catch the Fireflies (hand-eye coordination), Pattern Paths, Picture Tracing (house, flower, cat, fish, car…), Number Tracing 0–9, Letter Tracing a–z, Dot-to-Dot, Free Draw with a gallery |
| 💃 Wiggle Room | Wiggle Time movement breaks |
| 🌳 Feelings Forest | Feelings Faces, Bubble Breathing |
| 📚 🔬 🎨 | Story Tree, Wonder Lab and Make Studio are shown as "coming soon" |

### How learning works

- **Phonics sequence** follows the Letters and Sounds phase order. Stage 0 is listening only, with no letters (the default at age 3). Sets 1–5 cover s a t p … ff ll ss. Sets 6–12 cover j v w x … air ure er. New sets unlock when the current set is known. A grown-up can set the stage.
- **Sound cards:** each sound has a grapheme, an anchor picture, an original action, example pictures and a growing-flower state (new → learning → known → mastered).
- **Mastery model** (`src/lib/learner.ts`): a skill is *mastered* only when the child answers correctly on **two separate days in two different games**. Spaced review brings skills back after 1, 3, 7 and 14 days, and practice picks due and weak items first.
- **Scaffolding, never a buzzer:** a first miss replays the prompt and removes the wrong option. A second miss highlights the answer for the child to tap. Praise is for effort.
- **Adaptive difficulty:** 2 options at age 3, up to 5 at age 5. Maths ranges grow with age.
- **Tracing engine** (`src/lib/trace.ts`, `src/components/Tracer.tsx`): the child follows each stroke from the green dot in the right order and direction. Support fades over four levels: demo hand and thick track → track with arrows → dotted outline → start dot only. Going off the track pauses progress; it never fails. The track is wider for younger children, and there is a left-handed mode.
- **Everything is spoken**, so a child who can't read can play alone. There is a big 👂 replay button on every screen.

### Grown-ups area

Behind a written-number gate that pre-readers can't pass:

- **Progress:** sound card tracker for all 12 sets, a skills table, Mark Makers stats and the child's drawings, a school-ready checklist based on the end-of-Reception goals, a daily Talk Together prompt and short "how to help" tips.
- **Settings:** session length, daily limit (shows a "time for a break" screen when reached), phonics stage, UK or US voice, sound on or off, left-handed mode, reduced motion.
- **Children:** up to 6 profiles, delete with confirmation, and export all data as JSON.

## Project structure

```
src/
  data/        curriculum content: sounds, pictures, blend words, tracing paths, missions
  lib/         learner model, curriculum rules, tracing maths, speech, storage, store
  components/  shared UI: ChoiceGame engine, Tracer, GameFrame, Monster, GrownUpGate
  games/       one file per world + registry.tsx (which games exist and who can play them)
  screens/     profiles, home and worlds, Today's Path, grown-ups area
```

Adding a game means writing a component that takes `GameProps` and adding one line to `src/games/registry.tsx`. Most "pick the right one" games only need a `makeRound()` function for `ChoiceGame`.

## Prototype limitations and next steps

- **Phoneme audio:** the prototype speaks through the device's speech synthesiser, which can't make truly pure sounds (it says "tuh", not /t/). For production, record pure sounds with voice actors, put them in `public/audio/sounds/<id>.mp3` and add each id to `RECORDED_SOUNDS` in `src/lib/speech.ts`. Recordings are then used automatically.
- **Art:** pictures are emoji placeholders. A few emoji that are hard to name are kept out of first-sound games (`AMBIGUOUS` in `src/data/pictures.ts`). Illustrated assets should replace them.
- **Not built yet** (from the spec): the speech-recognition "say it" games, the "Meet your Monster" placement game, decodable books and the story library, the remaining three worlds, the educator web dashboard and cloud sync, and printable sound cards.
- **Platform:** the spec proposes Unity. This prototype is React + TypeScript so it can be tested quickly in any browser and installed as a PWA. The learner model, curriculum data and tracing maths are plain TypeScript and can be ported.
- **Safety and compliance:** everything is local, with no third-party SDKs. Any cloud features must go through the COPPA and UK Children's Code work in the spec first.

## Tech

React 19, TypeScript, Vite, vite-plugin-pwa (offline service worker) and the Andika font (designed for early readers; single-storey *a* and *g*, ligatures off). Tests use Vitest and Testing Library. They cover the learner model, the tracing engine, curriculum content integrity, opening every game at every age, and session structure.
