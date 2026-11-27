<div align="center">

<img src="icons/icon.svg" width="96" alt="LearnKit icon">

# LearnKit — Learn & Play

**A learning app for kids aged 4–10, with a buddy that hatches, grows and evolves as they learn.**

10 activities · 10 levels each · adaptive difficulty · read-aloud · works offline · no accounts, no ads, no tracking

<img src="docs/screenshots/home.png" alt="LearnKit home screen with the learning buddy, daily treasure, daily challenge and activity cards" width="860">

</div>

---

## 📚 Contents

- [Quick start](#-quick-start)
- [Activities](#-activities)
- [The learning buddy](#-the-learning-buddy)
- [Adaptive difficulty & mistakes](#-adaptive-difficulty--mistakes)
- [Rewards](#-rewards)
- [Grown-up Zone](#-grown-up-zone)
- [On phones & tablets](#-on-phones--tablets)
- [Tests](#-tests)
- [Project structure](#-project-structure)

---

## 🚀 Quick start

LearnKit has no build step and no dependencies.

```bash
git clone https://github.com/Coldyyy2/LearnKit.git
cd LearnKit
python3 -m http.server 8765   # or: npm start
# open http://localhost:8765
```

You can also double-click `index.html`, since everything works from `file://`. The one exception is installing it as an offline app, because service workers need `http(s)`.

**To publish it,** upload the folder to any static host (GitHub Pages, Netlify, Vercel…). On a phone or tablet, use the browser's **Add to Home Screen** to install it as an app that works offline.

---

## 🎮 Activities

The first time a child opens the app, they type their name, pick their age, and choose a buddy (six animals in eight colours) that starts life as an egg.

<p align="center"><img src="docs/screenshots/onboarding-buddy.png" alt="Choosing a learning buddy during setup" width="720"></p>

| | Activity | What kids practise (level 1 → 10) |
|---|---|---|
| 🔢 | **Math Mania** | Adding with pictures → take-away → times tables → division → brackets & big numbers. Higher levels add a number keypad. |
| 🌻 | **Counting Garden** | Tap-to-count with number badges → count one kind among two → equal groups → "how many more?" |
| 🔤 | **Spell It!** | Hear the word, see the picture, build it from letter tiles. The youngest levels show faint letters to trace. |
| 🪄 | **Word Wizard** | First letters, upper/lower case, missing letters, rhymes, opposites, vowels, ABC order, synonyms, plurals |
| 🧩 | **Pattern Party** | Colour & shape patterns → skip counting → doubling & zig-zags → square numbers & Fibonacci |
| ⏰ | **Clock Quest** | A real analog clock: o'clock → half past → quarters → 5-minute times → "what time in 30 minutes?" |
| 🔷 | **Shapes & Colors** | Colours, 2D shapes, counting sides & corners, colour mixing, 3D shapes |
| 🧠 | **Brain Quiz** | 70 science, animal, space & world questions in three age bands |
| 🃏 | **Memory Match** | Flip cards: same pictures → picture ↔ word → sum ↔ answer |
| 🎨 | **Art Studio** | Brush, rainbow brush, stamps, paint bucket, eraser, undo, letter tracing, save as PNG |

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/math.png" alt="Math question with picture groups"><br><sub><b>Math Mania</b>: young learners count pictures to add</sub></td>
    <td width="50%"><img src="docs/screenshots/math-correct.png" alt="Correct answer feedback"><br><sub>A right answer turns green, earns coins and gets a cheer from the buddy</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/spelling.png" alt="Spelling with letter tiles"><br><sub><b>Spell It!</b>: tap tiles (or type) to build the word</sub></td>
    <td><img src="docs/screenshots/clock.png" alt="Analog clock question"><br><sub><b>Clock Quest</b>: read a real clock face</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/shapes.png" alt="Colour mixing question"><br><sub><b>Shapes & Colors</b>: colour mixing</sub></td>
    <td><img src="docs/screenshots/memory.png" alt="Memory match game"><br><sub><b>Memory Match</b>: match each picture to its word</sub></td>
  </tr>
</table>

<p align="center"><img src="docs/screenshots/art-studio.png" alt="Art Studio with a rainbow drawing and stamps" width="860"><br><sub><b>Art Studio</b>: rainbow brush, stamps, fill, trace letters, save the picture</sub></p>

---

## 🐣 The learning buddy

- **Hatching:** the buddy starts as an **egg that hatches after the first lesson**.
- **Growing up:** it then grows: **Baby → Kid** (Lv 5) **→ Grown-up** (Lv 10) **→ Legendary** (Lv 15, with a glowing aura and sparkles).
- **Hand-drawn:** each buddy is drawn in SVG. It blinks, breathes and wags its tail, and its face changes with its mood (happy, overjoyed, sleepy, sad).
- **Needs:** 🍎 food, 😊 fun and ⚡ energy drop slowly over real time. The buddy never "dies"; it just gets hungry or sleepy.
- **Activities:** **Feed** it with earned coins, **play** a bubble-popping mini game, put it down for a **nap**, or **tap to pet** it.
- **Dress-up shop:** 17 accessories (hats, glasses, scarves, capes…) and 6 rooms. Fancier items unlock at higher buddy levels, and kids see a preview before buying.

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/buddy-room.png" alt="Buddy room with needs and food"><br><sub>The buddy's room: needs, XP, feeding</sub></td>
    <td width="50%"><img src="docs/screenshots/buddy-space.png" alt="Buddy wearing a party hat and scarf in space"><br><sub>Dress-up and room themes</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/shop.png" alt="Buddy shop"><br><sub>The shop shows how each item looks on <i>your</i> buddy</sub></td>
    <td><img src="docs/screenshots/evolution.png" alt="Buddy evolving to Legendary"><br><sub>Growing up moments, all the way to Legendary 👑</sub></td>
  </tr>
</table>

---

## 📈 Adaptive difficulty & mistakes

- **Age groups:** at setup, kids pick Little Learner (4–5), Explorer (6–7) or Champion (8–10). This sets the starting level and lesson length (6, 8 or 10 questions).
- **Automatic levels:** every activity has **10 levels**. **90%+** moves a child up a level and **below 50%** moves them down. Kids can also pick a level with − / +.
- **Mistakes:** a first mistake gets a gentle *"try again"*. After a second miss the app shows the answer with a short explanation, which can also be read aloud.
- **💡 Hints:** a hint removes wrong choices, places the next correct letter, or turns the number keypad into multiple choice.
- **🔊 Read-aloud:** every question can be read aloud, and there's an *always read aloud* option for early readers.

---

## 🏆 Rewards

- **Earning:** 🪙 coins, ⭐ stars and 🔥 answer streaks.
- **Daily:** a 🎁 daily treasure chest and a 🎯 **daily challenge** worth double coins.
- **Badges:** 24 collectable badges.
- **Celebrations:** confetti and cheerful sound effects (made in the browser, so there are no audio files).

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/results.png" alt="Results screen with three stars"><br><sub>Results: stars, coins, level-ups, daily challenge</sub></td>
    <td width="50%"><img src="docs/screenshots/badges.png" alt="Badge collection"><br><sub>Badge collection and personal records</sub></td>
  </tr>
</table>

---

## 👪 Grown-up Zone

A multiplication question keeps kids out. Inside:

- **Last 7 days** of learning time, plus accuracy, level and time spent for each activity.
- **Insights:** strengths and topics that need practice.
- **Manual level control** for any activity.
- **Settings:** sound, voice, read-aloud, automatic difficulty and age group.
- **Daily screen-time limit:** shows a friendly *"time for a break"* screen, with a "+15 minutes today" option.
- **Multiple learners** on one device, plus **backup & restore** to a file.

<p align="center"><img src="docs/screenshots/parent-zone.png" alt="Grown-up Zone with progress, insights and settings" width="760"></p>

> 🔒 **Privacy:** all progress is stored in the browser on the device. LearnKit has no sign-up and sends no data anywhere. The only network request is the Google Fonts stylesheet, and a fallback font is used when offline.

---

## 📱 On phones & tablets

The layout adapts to any screen size and has big touch targets. It can also be used with a keyboard: 1–4 picks an answer, typing letters spells a word, digits + Enter answer number questions.

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/phone-home.png" width="200" alt="Phone home"><br><sub>Home</sub></td>
    <td align="center"><img src="docs/screenshots/phone-counting.png" width="200" alt="Phone counting"><br><sub>Tap to count</sub></td>
    <td align="center"><img src="docs/screenshots/phone-words.png" width="200" alt="Phone word wizard"><br><sub>Rhymes</sub></td>
    <td align="center"><img src="docs/screenshots/phone-buddy.png" width="200" alt="Phone buddy"><br><sub>Buddy</sub></td>
  </tr>
</table>

---

## 🧪 Tests

```bash
npm test               # unit tests for the question generators
npm start              # (in another terminal) static server on :8765
npm run e2e            # plays through the whole app in Chromium (Playwright)
npm run screenshots    # regenerates the images in docs/screenshots/
```

- **Unit tests:** generate over **32,000 questions** across every activity and level. They check that each question has exactly one correct answer among unique choices, that sums are right, that counts match the pictures, that clock times are valid, that spelling tiles contain every needed letter, and that memory decks pair up without ambiguity.
- **End-to-end test:** covers onboarding, every activity, hatching, levelling up and down, hints, the number keypad, memory, feeding, the bubble game, naps, the shop, evolution, the parent gate, the time limit, persistence after reload, Art Studio and phone layouts.

---

## 🗂 Project structure

```
index.html              app shell
css/style.css           all styles (responsive, reduced-motion aware)
js/util.js              DOM helper & utilities
js/content.js           question generators for every activity (pure, unit-tested)
js/pet.js               buddy drawing (SVG), moods, needs, levels
js/store.js             profiles, saving, rewards, badges, shop, adaptive difficulty
js/sound.js             synthesized sound effects + text-to-speech
js/games.js             quiz engine, memory match, art studio
js/app.js               screens & navigation
sw.js                   offline cache (service worker)
manifest.webmanifest    install-to-home-screen metadata
tests/                  unit + end-to-end tests
scripts/screenshots.js  regenerates README screenshots
docs/screenshots/       images used in this README
```
