# 🌱 Sprout — early learning for ages 3 to 5

Sprout is a tablet-first learning app for 3 to 5 year olds: phonics, numbers, mark making, movement and feelings. It is built as an installable web app (PWA) that works offline. It has no ads, no accounts and no tracking, and all data stays on the device.

This repository is the **MVP prototype** of the *Early Years Learning App (Ages 3–5) — Product Specification*. It covers the roadmap's MVP scope: phonics stages 0–2, maths to 10 (and beyond for 5-year-olds), Mark Makers tracing, a parent area and offline play.

## Try it

**Full app:** https://jamesrichardson21.github.io/Sprout/ works offline once opened, can be added to a home screen, and lets a grown-up record their own voice. It's rebuilt from `main` on every push (`.github/workflows/pages.yml`). A preview copy inside Claude can't use the microphone.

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
| 🌻 Sound Garden | Sound Safari (who makes this sound?), Rhyme Pairs (memory), Robot Talk (oral blending), Sound to Picture, Picture to Sound, Sound to Letter, Odd One Out, Sound Train (blending to read), My Sound Deck, **Picture Cards** (a picture with its starting letters, *ch* for chair, or the whole word), **Where's the Sound?** (start, middle or end), **Stretch and Say** (finger slider: slow sounds → fast → the word), **Sound Buttons** and **Word Builder** (spelling with a sound frame and letter tiles), **Silly or Real?** (real and alien words), **Tricky Word Tower**, **Say the Sound** and **Read it Aloud** (speaking games) |
| 🏘️ Number Town | Count the Critters, Flash Peek (subitising with dice and ten frames), More or Fewer, Number Match, Block Builder (number bonds), Pattern Train, **Shape Detective** (2D, and 3D at age 5), **Size Line-up** (ordering, heavier and lighter), **Number Line Hop** (one more, one less, to 20), **Bus Driver** (directions; plan the route first at age 5) |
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
- **Every game is open.** Each tile shows the rough age it suits (Age 3+, 4+, 5+; highlighted when it's above the child's age). Sound games use the child's own sounds, or the first sounds (s a t p i n m d) and simple words until they've learned more. Today's Path still only picks games that suit the child now.
- **Tracing engine** (`src/lib/trace.ts`, `src/components/Tracer.tsx`): the child follows each stroke from the green dot in the right order and direction. Support fades over four levels: demo hand and thick track → track with arrows → dotted outline → start dot only. Going off the track pauses progress; it never fails. The track is wider for younger children, and there is a left-handed mode.
- **Everything is spoken**, so a child who can't read can play alone. There is a big 👂 replay button on every screen.
- **Blending slider** (`src/components/BlendSlider.tsx`): the child drags a finger under the word. Each sound plays as the finger passes its letter. Slowly gives *c … a … t*, faster gives *c·a·t*, and a quick swipe says the word. There are also 🐢 slowly, 🐇 quicker and 🚀 word buttons. It's used in Stretch and Say, Picture Cards, Silly or Real and as help in Read it Aloud.
- **Say it games** (`src/games/sayit.tsx`, `src/lib/voice.ts`): the child records themselves and hears their voice next to the model. For whole words, the browser's speech recognition can check the answer. By default it only does this *on the device*, when the browser supports it. A grown-up can allow the browser's online service, or turn checking off. Without a microphone or recognition, a grown-up listens and taps 👍 or 🔁.

### Grown-ups area

Behind a written-number gate that pre-readers can't pass:

- **Focus areas:** this week at a glance (minutes, days played, answers, % right first time compared with last week) and a 14-day activity chart. Below that are the areas to work on, each in plain English with the evidence ("2 of the last 7 answers right first time"). Each one has **Practise now** (a short targeted session for the child), **Add to Today's Path** (up to 3 areas, one practice game a day, taking turns) and an at-home idea. There's also a list of **sounds that get mixed up** (e.g. d ↔ g) with pair practice, and a "going well" list. An area is flagged when fewer than 6 in 10 recent answers were right first time (after at least 4 tries), or when a skill hasn't settled after 12 tries. The logic lives in `src/lib/insights.ts` and `src/lib/skills.ts`.
- **Progress:** sound card tracker for all 12 sets, a skills table, Mark Makers stats and the child's drawings, a school-ready checklist based on the end-of-Reception goals, a daily Talk Together prompt and short "how to help" tips.
- **My voice:** record your own voice for any sound, word or sentence (or upload files). Your recordings replace the built-in voice. See [Using your own voice](#using-your-own-voice).
- **Settings:** session length, daily limit (shows a "time for a break" screen when reached), phonics stage, UK or US voice, speech checking (device only, online, or off), sound on or off, left-handed mode, reduced motion.
- **Children:** up to 6 profiles, delete with confirmation, and export all data as JSON.

## Project structure

```
src/
  data/        curriculum content: sounds, pictures, blend and alien words, shapes, tracing paths, missions
  lib/         learner model, curriculum rules, tracing maths, speech, storage, store
  components/  shared UI: ChoiceGame engine, Tracer, GameFrame, Monster, GrownUpGate
  games/       one file per world + registry.tsx (which games exist and who can play them)
  screens/     profiles, home and worlds, Today's Path, grown-ups area
```

Adding a game means writing a component that takes `GameProps` and adding one line to `src/games/registry.tsx`. Most "pick the right one" games only need a `makeRound()` function for `ChoiceGame`.

## Audio

Sprout doesn't rely on the device's speech voice, because many phones (especially Android in-app browsers) don't have one. Everything is pre-recorded into two packs in `public/audio/`:

- `voice.mp3` / `voice.json`: about 1,500 clips. This is every spoken line, every word on its own, the 50 phonics sounds and the 40 alien words. The sounds and alien words are rendered straight from IPA so the voice can't spell them out (no "ess ess ess" for /s/).
- `script.json`: the recording list (key, what to say, kind, file name), used by the My voice studio. The same list is in `docs/recording-script.csv`.
- `sfx.mp3` / `sfx.json`: interface sounds (taps, success, sparkle, try again, fanfare…) from [uisfx](https://uisfx.com), CC0 public domain. They use its child-friendly "rubber", "dreamy", "organic" and "arcade" packs. Sound Safari doesn't play fake animal noises: the voice says the noise ("Who says moo, moo?"). Real wildlife recordings can be added later.

Clips play through `<audio>` elements, which work in Android WebViews and ignore the iPhone silent switch. The first tap anywhere unlocks audio. If the browser still blocks it, a "Tap here to turn on sound" banner appears. A line with no recording (such as a child's name) uses the device voice if there is one, otherwise it is stitched together from single-word clips. In the browser console, `sproutMissingAudio` lists any lines that had no recording.

To re-record after changing text:

```bash
npx tsx tools/export-lines.ts          # collect every line from data + code
python3 tools/render-audio.py --piper <piper folder> --voice <model.onnx>
```

This needs `npm install` (for uisfx), the [Piper](https://github.com/rhasspy/piper) TTS binary (release 2023.11.14-2), ffmpeg with libmp3lame, and `pip install onnxruntime numpy`. The packs here use the `en-gb-southern_english_female-low` voice from Piper release v0.0.2.

### Using your own voice

There are two ways to replace the synthetic voice with yours.

**In the app (one device).** Open the Grown-ups area, then **My voice**. Pick **Letter sounds** (or Picture words, Alien words, Sentences) and tap **Record … one by one**. Each letter or word comes up big with its picture: tap 🔈 to hear the app's version, tap the red button and say it (it stops when you go quiet), listen back, then **✓ Keep, next** or **🔁 Record again**. You can also record any single item from the list with 🎤. Recordings are trimmed, levelled and kept on that device. Tick **Use my recordings** to hear them in the games. (Files recorded elsewhere can still be added under *Other ways to add recordings*.)

**Built into the app (every device).** Record one file per clip, named after the `file` column of `docs/recording-script.csv` (any format ffmpeg reads), put them in one folder and run:

```bash
python3 tools/render-audio.py --piper <piper folder> --voice <model.onnx> --recordings <your folder>
```

Your files replace the matching clips; anything you haven't recorded keeps the built-in voice, and files with no matching clip are listed.

Tips: a quiet room with soft furnishings, the phone about a hand's width from your mouth, one clip per file. Say pure sounds, not letter names, with no "uh" after them: "mmm" not "muh", "t" not "tuh". Hold the stretchy ones (sss, mmm, fff). Start with the 50 sounds and the picture words, which children hear most.

**Voice credit:** the Piper voice is trained on the Southern English Female dataset (OpenSLR 83), licensed CC BY-SA 4.0. The voice setting's US option only changes the device-voice fallback; there is no US recording yet.

## Prototype limitations and next steps

- **Voice:** every line is pre-recorded with an open-source synthetic voice (see Audio below). It is clear but robotic. Production should use voice actors, especially for the pure phonics sounds.
- **Art:** pictures are cartoon drawings from [OpenClipart](https://openclipart.org) (CC0 public domain), picked by hand and packed into `public/pics/` by `tools/build-clipart.py` (the list is `tools/clipart-map.json`; credits are in `docs/picture-credits.md`). Small interface icons use Microsoft's Fluent Emoji Flat (MIT). Styles vary between artists, so a commissioned set in one style is the next step. Words with no good drawing were removed rather than shown as emoji, and a test checks every picture a child sees has a drawing.
- **Speech recognition** is only as good as the browser's. On-device recognition is new and not in every browser yet, so the grown-up marking path matters. Recognition is built for adults, so it can miss young children's speech.
- **Not built yet** (from the spec): the "Meet your Monster" placement game, decodable books and the story library, the remaining three worlds, the educator web dashboard and cloud sync, and printable sound cards.
- **Platform:** the spec proposes Unity. This prototype is React + TypeScript so it can be tested quickly in any browser and installed as a PWA. The learner model, curriculum data and tracing maths are plain TypeScript and can be ported.
- **Safety and compliance:** everything is local, with no third-party SDKs. Any cloud features must go through the COPPA and UK Children's Code work in the spec first.

## Tech

React 19, TypeScript, Vite, vite-plugin-pwa (offline service worker) and the Andika font (designed for early readers; single-storey *a* and *g*, ligatures off). Tests use Vitest and Testing Library. They cover the learner model, the tracing engine, curriculum content integrity (including a drawing for every picture), the new games' logic, the My voice studio, opening every game at every age and stage, and session structure.
