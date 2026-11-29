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

- **Focus areas:** this week at a glance (minutes, days played, answers, % right first time compared with last week) and a 14-day activity chart. Below that are the areas to work on, each in plain English with the evidence ("2 of the last 7 answers right first time"). Each one has **Practise now** (a short targeted session for the child), **Add to Today's Path** (up to 3 areas, one practice game a day, taking turns) and an at-home idea. There's also a list of **sounds that get mixed up** (e.g. d ↔ g) with pair practice, and a "going well" list. An area is flagged when fewer than 6 in 10 recent answers were right first time (after at least 4 tries), or when a skill hasn't settled after 12 tries. The logic lives in `src/lib/insights.ts` and `src/lib/skills.ts`.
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

## Audio

Sprout doesn't rely on the device's speech voice, because many phones (especially Android in-app browsers) don't have one. Everything is pre-recorded into two packs in `public/audio/`:

- `voice.mp3` / `voice.json`: about 1,200 clips. This is every spoken line, every word on its own, and the 50 phonics sounds. The sounds are rendered straight from IPA so the voice can't spell them out (no "ess ess ess" for /s/).
- `sfx.mp3` / `sfx.json`: interface sounds (taps, success, sparkle, try again, fanfare…) from [uisfx](https://uisfx.com), CC0 public domain. They use its child-friendly "rubber", "dreamy", "organic" and "arcade" packs. Sound Safari doesn't play fake animal noises: the voice says the noise ("Who says moo, moo?"). Real wildlife recordings can be added later.

Clips play through `<audio>` elements, which work in Android WebViews and ignore the iPhone silent switch. The first tap anywhere unlocks audio. If the browser still blocks it, a "Tap here to turn on sound" banner appears. A line with no recording (such as a child's name) uses the device voice if there is one, otherwise it is stitched together from single-word clips. In the browser console, `sproutMissingAudio` lists any lines that had no recording.

To re-record after changing text:

```bash
npx tsx tools/export-lines.ts          # collect every line from data + code
python3 tools/render-audio.py --piper <piper folder> --voice <model.onnx>
```

This needs `npm install` (for uisfx), the [Piper](https://github.com/rhasspy/piper) TTS binary (release 2023.11.14-2), ffmpeg with libmp3lame, and `pip install onnxruntime numpy`. The packs here use the `en-gb-southern_english_female-low` voice from Piper release v0.0.2.

**Voice credit:** the Piper voice is trained on the Southern English Female dataset (OpenSLR 83), licensed CC BY-SA 4.0. The voice setting's US option only changes the device-voice fallback; there is no US recording yet.

## Prototype limitations and next steps

- **Voice:** every line is pre-recorded with an open-source synthetic voice (see Audio below). It is clear but robotic. Production should use voice actors, especially for the pure phonics sounds.
- **Art:** pictures are emoji placeholders. A few emoji that are hard to name are kept out of first-sound games (`AMBIGUOUS` in `src/data/pictures.ts`). Illustrated assets should replace them.
- **Not built yet** (from the spec): the speech-recognition "say it" games, the "Meet your Monster" placement game, decodable books and the story library, the remaining three worlds, the educator web dashboard and cloud sync, and printable sound cards.
- **Platform:** the spec proposes Unity. This prototype is React + TypeScript so it can be tested quickly in any browser and installed as a PWA. The learner model, curriculum data and tracing maths are plain TypeScript and can be ported.
- **Safety and compliance:** everything is local, with no third-party SDKs. Any cloud features must go through the COPPA and UK Children's Code work in the spec first.

## Tech

React 19, TypeScript, Vite, vite-plugin-pwa (offline service worker) and the Andika font (designed for early readers; single-storey *a* and *g*, ligatures off). Tests use Vitest and Testing Library. They cover the learner model, the tracing engine, curriculum content integrity, opening every game at every age, and session structure.
