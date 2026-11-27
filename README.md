# 🦄 LearnKit — Learn & Play

A learning app for kids aged **4–10**. It mixes short lessons with games, and kids raise a **learning buddy** that hatches, grows and evolves as they learn.

It's an installable web app (PWA) that works offline. It has no accounts, no ads and no tracking: all progress stays on the device.

## ✨ Features

### 10 activities
| Activity | What kids practise |
|---|---|
| 🔢 **Math Mania** | Adding with pictures → subtraction → times tables → division → brackets |
| 🌻 **Counting Garden** | Tap-to-count with number badges, counting one kind, equal groups, "how many more" |
| 🔤 **Spell It!** | Hear the word, see the picture, build it from letter tiles (with tracing guides for little ones) |
| 🪄 **Word Wizard** | First letters, upper/lower case, missing letters, rhymes, opposites, vowels, ABC order, synonyms, plurals |
| 🧩 **Pattern Party** | Shape/colour patterns → skip counting → doubling → squares & Fibonacci |
| ⏰ **Clock Quest** | Analog clock: o'clock → half past → quarters → 5-minute → "what time in 30 minutes?" |
| 🔷 **Shapes & Colors** | Colours, 2D shapes, sides & corners, colour mixing, 3D shapes |
| 🧠 **Brain Quiz** | 70 kid-checked science, animal, space & geography questions in 3 age bands |
| 🃏 **Memory Match** | Flip cards: same pictures → picture↔word → sum↔answer |
| 🎨 **Art Studio** | Brush, rainbow brush, stamps, paint bucket, eraser, undo, letter/number tracing, save as PNG |

### Difficulty that adapts
- Kids pick an age group at setup (Little Learner 4–5, Explorer 6–7, Champion 8–10). This sets the starting level and lesson length (6, 8 or 10 questions).
- Each activity has **10 levels**. Scoring 90%+ moves the level up and scoring below 50% moves it down. Kids can also change the level with − / + before a lesson.
- Grown-ups can set any level by hand or turn automatic difficulty off.

### Kind to mistakes
- A wrong answer gets a gentle "try again". After a second miss the app shows the answer with a short explanation.
- 💡 **Hints** remove wrong choices, place the next correct letter, or turn the number keypad into multiple choice.
- 🔊 Every question can be **read aloud**. There's an "always read aloud" setting for early readers.
- In spelling, correct letters stay in place after a mistake and only the wrong ones go back.

### Learning buddy 🐣
- Six species (kitty, puppy, bunny, bear, dragon, unicorn) in eight colours, all hand-drawn SVG that blinks, wags and breathes.
- It starts as an **egg that hatches after the first lesson**, then grows: Baby → Kid (Lv 5) → Grown-up (Lv 10) → **Legendary** (Lv 15, with a glowing aura).
- It has needs (🍎 food, 😊 fun, ⚡ energy) that slowly drop over time. It never "dies"; it just gets hungry or sleepy.
- **Feed** it snacks bought with coins, **play** a bubble-popping mini game, put it down for a **nap**, or **pet** it (hearts and giggles).
- **Dress-up shop** with 17 accessories (hats, glasses, capes…) and 6 room backgrounds. Fancier items unlock at higher buddy levels, and you see a preview before buying.
- The buddy cheers and gives encouragement during every lesson.

### Motivation
- 🪙 Coins, ⭐ stars, 🔥 answer streaks, a 🎁 daily treasure chest, and a 🎯 **daily challenge** worth double coins.
- 24 collectable **badges**, confetti, sound effects (generated in the browser, no audio files), and a results screen with animated stars.

### 👪 Grown-up Zone (behind a multiplication gate)
- Minutes per day over the last 7 days, accuracy and time per activity, and a list of **strengths / could use practice** by topic.
- Settings: sound, voice, read-aloud, automatic difficulty, age group, and a **daily screen-time limit** that shows a friendly "time for a break" screen (+15 min button available).
- Several learner profiles on one device, plus backup/restore to a JSON file.

### Accessibility & devices
- Large touch targets, keyboard support (1–4 for choices, type letters for spelling, digits + Enter for numbers), visible focus rings and `prefers-reduced-motion` support.
- Responsive layout for phones, tablets and desktops. It's installable to the home screen and works offline (service worker).

## ▶️ Running it

No build step and no dependencies.

```bash
# any static server works, e.g.
python3 -m http.server 8000
# then open http://localhost:8000
```

You can also open `index.html` directly. Everything works from `file://` except offline install, because service workers need http(s).

To publish it, upload the folder to any static host (GitHub Pages, Netlify, Vercel, etc.).

## 🧪 Tests

```bash
npm test          # unit tests: generates 32,000+ questions and checks every answer is correct
npm run e2e       # plays through the entire app in Chromium (needs a server on :8765 and Playwright)
```

The unit tests check that every question at every level has exactly one correct answer among unique choices. They also check that math is right, counts match the pictures, clock times are valid, spelling tiles contain the needed letters, and memory decks pair up without ambiguity.

The end-to-end test covers onboarding, all activities, hatching, level up/down, hints, the number keypad, memory, feeding, the bubble game, naps, the shop, evolution, the parent gate, the time limit, persistence after reload, Art Studio, and phone layouts.

## 📁 Structure

```
index.html            app shell
css/style.css         all styles
js/util.js            DOM helper & utilities
js/content.js         question generators for every activity (pure, unit-tested)
js/pet.js             buddy drawing (SVG), moods, needs, levels
js/store.js           profiles, saving, rewards, badges, shop, adaptive difficulty
js/sound.js           synthesized sound effects + text-to-speech
js/games.js           quiz engine, memory match, art studio
js/app.js             screens & navigation
sw.js                 offline cache
tests/                unit + end-to-end tests
```
