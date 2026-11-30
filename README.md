<div align="center">

<img src="icons/icon.svg" width="96" alt="LearnKit icon">

# LearnKit — Learn & Play

**A learning app for kids aged 4–10, with a buddy that hatches, grows and evolves as they learn.**

🇬🇧 English · 🇵🇱 Polski — 11 activities · 10 levels each · adaptive difficulty · an AI buddy that runs on the device · read-aloud · works offline · no accounts, no ads, no tracking

<img src="docs/screenshots/home.png" alt="LearnKit home screen with the learning buddy, daily treasure, daily challenge and activity cards" width="860">

**[📲 Download for Android](https://github.com/Coldyyy2/LearnKit/releases/latest)** · free, no ads, no account

</div>

---

## 📲 Install

<img src="docs/install-qr.png" width="150" align="right" alt="QR code that opens the latest LearnKit release on GitHub">

**On an Android phone or tablet** (Android 7.0 or newer):

1. Open the **[latest release](https://github.com/Coldyyy2/LearnKit/releases/latest)** on the device, or scan the QR code with its camera.
2. Under **Assets**, tap **`LearnKit-x.y.z.apk`** to download it, then open the downloaded file.
3. Android asks to allow installing apps from your browser or Files app: allow it once.
4. LearnKit isn't from the Play Store, so Play Protect may show a warning. Choose **Install anyway**.

**Updating:** install a newer APK from the releases page over the old app. Progress stays, because every release is signed with the same key.

**Other devices:** download the release's **Source code (zip)**, unzip it, and open `index.html` in a browser. Everything works offline. To get it as an app on an iPhone, iPad or computer, host the folder on any website (see [Quick start](#-quick-start)) and use the browser's **Add to Home Screen** or **Install** button.

---

## 📚 Contents

- [Install](#-install)
- [Quick start](#-quick-start)
- [English & Polish](#-languages-english-and-polish)
- [Activities](#-activities)
- [The learning buddy](#-the-learning-buddy)
- [Buddy Brain: an offline AI helper](#-buddy-brain-an-offline-ai-helper)
- [Adaptive difficulty & mistakes](#-adaptive-difficulty--mistakes)
- [Lightning Round & Daily Quests](#-lightning-round-and-daily-quests)
- [Rewards](#-rewards)
- [Grown-up Zone](#-grown-up-zone)
- [On phones & tablets](#-on-phones--tablets)
- [Android app](#-android-app)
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

**On Android** you can also install it as a real app: see [Android app](#-android-app).

---

## 🌍 Languages: English and Polish

The whole app can be switched between **English and Polish** with one tap. The switch is on the welcome screen, on the first setup screen, and in the Grown-up Zone. On first launch, LearnKit picks Polish automatically if the device is set to Polish.

Polish is fully localized, not machine-translated:

- **Menus and the buddy's speech:** all menus, the buddy's chatter, the badges and the shop are in Polish. The text is written **gender-neutrally**, so it works for every child.
- **Spelling:** a separate Polish word list uses real Polish letters (**ą ć ę ł ń ó ś ź ż**) on the letter tiles.
- **Words:** Polish rhymes (*kot – płot*, *lody – schody*), opposites, synonyms, plurals, vowels (incl. **ą, ę, ó, y**) and Polish alphabetical order.
- **Clock:** Polish clock phrases: *„wpół do czwartej”*, *„kwadrans po siódmej”*, *„za kwadrans ósma”*.
- **Grammar:** correct Polish plurals (*1 dzień · 3 dni*, *2 grupy · 5 grup*, *2 monety · 12 monet*).
- **Brain Quiz:** a Polish quiz bank with local questions (the capital of Poland, the Vistula river, the eagle on the national emblem).
- **Read-aloud:** uses a Polish voice when one is installed on the device.
- **Buddy Brain:** the buddy understands questions in Polish too, even typed without Polish letters (*„jak sie pisze zolw”* → **żółw**).

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/pl-home.png" alt="Polish home screen"><br><sub>Home screen in Polish</sub></td>
    <td width="50%"><img src="docs/screenshots/pl-spelling.png" alt="Polish spelling with Polish letters"><br><sub><b>Ułóż Słowo!</b> uses Polish words and letters</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/pl-clock-explain.png" alt="Polish clock explanation"><br><sub>Explanations in natural Polish: „wpół do szóstej”</sub></td>
    <td align="center"><img src="docs/screenshots/pl-phone-words.png" width="220" alt="Polish word wizard on a phone"><br><sub><b>Czarodziej Słów</b> on a phone</sub></td>
  </tr>
</table>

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
| 🧠 | **Brain Quiz** | 70+ science, animal, space & world questions per language, in three age bands |
| 🃏 | **Memory Match** | Flip cards: same pictures → picture ↔ word → sum ↔ answer |
| ⚡ | **Lightning Round** | 60-second speed challenge mixing questions from every game, at the child's own levels |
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

<p align="center"><img src="docs/screenshots/buddy-gallery.png" alt="Six buddies with different colours, patterns, eyes and outfits: a striped cat wizard, a patched puppy with a balloon, a rainbow fairy bunny, a chef bear, a galaxy dragon astronaut and a mint unicorn with a flower garland" width="860"></p>

The buddies are drawn as **chubby 3D cartoon toys**: a big round head on a small body, little arms and feet, glossy shading and soft outlines. They blink, breathe, tilt their heads and wag their tails, and their faces change with their mood (happy, overjoyed, sleepy, sad). The rest of the app uses the same chunky 3D style: raised plastic buttons, extruded shapes, a glossy clock and icon "bubbles".

- **Six kinds:** kitty, puppy, bunny, bear, dragon and unicorn, each with its own ears, tail, muzzle, wings, horns or mane.
- **Hatching:** the buddy starts as an **egg that hatches after the first lesson**.
- **Growing up:** it then grows: **Baby → Kid** (Lv 5) **→ Grown-up** (Lv 10) **→ Legendary** (Lv 15, with a glowing aura and sparkles).
- **Needs:** 🍎 food, 😊 fun and ⚡ energy drop slowly over real time. The buddy never "dies"; it just gets hungry or sleepy.
- **Activities:** **Feed** it with earned coins, **play** a bubble-popping mini game, put it down for a **nap**, or **tap to pet** it.

### ✨ Style Studio

Kids can restyle their buddy as often as they like, and dress it up with things they buy with the coins they earn by learning.

- **Free looks:** 18 body colours, 6 patterns (spots, stripes, patches, hearts, stars) in 6 pattern colours, 5 eye styles in 6 eye colours, and 4 kinds of cheeks. *Gold*, *Rainbow* and *Galaxy* colours unlock at buddy levels 6, 10 and 15.
- **48 things to wear and hold:** 12 hats, 8 glasses, 8 things for the neck, 6 for the back (wings, cape, backpack, jetpack), 8 to hold in a paw (balloon, magic wand, ice cream…), and 6 kinds of animated magic (sparkles, floating hearts, music, bubbles, snow, a rainbow). There are also 8 rooms.
- **Try before you buy:** tapping anything shows it on the buddy straight away. A *Buy* button appears only for things the child can get now; locked things say which buddy level unlocks them.
- **🎲 Surprise me!** gives a random new look from everything the child owns, and *Undo* brings the old look back.
- **📸 Photo** saves a picture of the buddy in its room (in the Android app it goes to *Pictures/LearnKit*).
- **On phones:** the buddy stays pinned at the top while the choices scroll underneath.

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/studio-try.png" alt="Style Studio: trying on a wizard hat before buying it"><br><sub>Trying on a wizard hat: <i>Buy</i> only when the child decides</sub></td>
    <td width="50%"><img src="docs/screenshots/studio-eyes.png" alt="Style Studio: eye styles, eye colours and cheeks"><br><sub>Eye styles, eye colours and cheeks are free to change</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/buddy-room.png" alt="Buddy room with needs and food"><br><sub>The buddy's room: needs, XP, feeding</sub></td>
    <td><img src="docs/screenshots/buddy-space.png" alt="Buddy with fairy wings, a magic wand and sparkles in space"><br><sub>Fairy wings, a magic wand and sparkles in the space room</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/studio-colors.png" alt="Style Studio: 18 body colours"><br><sub>18 colours, including Rainbow and Galaxy to unlock</sub></td>
    <td><img src="docs/screenshots/evolution.png" alt="Buddy evolving to Legendary"><br><sub>Growing up moments, all the way to Legendary 👑</sub></td>
  </tr>
</table>

---

## 🧠 Buddy Brain: an offline AI helper

Kids can tap **💬 Ask Sparky** (or whatever they named their buddy) and type a question. The buddy answers with a **small AI model that runs entirely on the device**. It needs no API keys, no tokens and no internet, and it never talks to other AI services.

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/chat-math.png" alt="Buddy Brain solving 47 + 38 with column steps, spelling giraffe with letter tiles, and solving a word problem"><br><sub>Sums with steps, spelling with letter tiles, word problems</sub></td>
    <td width="50%"><img src="docs/screenshots/chat-quiz.png" alt="Buddy Brain answering a fact about octopuses, finding rhymes, and running a clock quiz"><br><sub>Facts, rhymes and a clock quiz with answer buttons</sub></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/chat-info.png" alt="Info window explaining how the buddy thinks"><br><sub>The ℹ️ button explains, in kid language, how the buddy thinks</sub></td>
    <td align="center"><img src="docs/screenshots/pl-phone-chat.png" width="220" alt="Buddy Brain in Polish on a phone"><br><sub>In Polish on a phone: <i>żółw</i> with tricky letters, and 100 : 7 with steps</sub></td>
  </tr>
</table>

### What the buddy can do

- **Math with steps:** *"47 + 38"*, *"what is 6 times 7"*, *"ile to jest 100 podzielić przez 7"*. The buddy shows the working: carrying and borrowing in columns, splitting a multiplication into easy parts, and short division with a check at the end.
- **Word problems:** *"Sam has 4 apples and gets 3 more…"*. The buddy explains *why* it adds, takes away, multiplies or divides. When the wording is unclear, it asks the child which operation fits instead of guessing.
- **Spelling:** letter tiles with the tricky letters highlighted, plus tips (double letters, silent letters, Polish **ó / ż / rz**). It puts Polish letters back in (*zolw* → **żółw**). For a typo it asks *"Did you mean…?"*, and it never spells a word it doesn't know.
- **Words:** rhymes, opposites and words that mean the same.
- **Facts:** a fact book written for kids, with 158 facts on 65 topics (animals, space, the human body, nature, dinosaurs, Poland…), plus the Brain Quiz questions. If something isn't in the book, the buddy says it doesn't know. It never makes facts up.
- **Quizzes:** *"quiz me on math / spelling / the clock"*. The questions come from the learning games at the child's own level, and right answers earn coins.
- **More:** the time and date, counting, times tables, number facts (even or odd, prime, half, double), short explanations (*"how do I divide?"*), shapes, jokes and riddles.
- **Feelings:** kind, encouraging replies when a child says they're sad, lonely, bored, angry, scared, tired or finding something hard. If a child is hard on themselves (*"I'm so dumb"*, *„jestem do niczego”*), the buddy gently asks them not to talk about themselves that way.
- **Safety:** if a child writes that someone is hurting or bullying them, that they want to hurt themselves, or that they hate themselves or don't want to live, the buddy tells them to talk to a trusted grown-up right away. In Polish it also gives the free children's helpline **116 111**. These phrases are matched by fixed rules, and tests check that everyday sentences (*"my dad beat me at chess"*) don't trigger them.
- **Privacy:** if a child types an email address, a phone number or where they live, the buddy reminds them to keep personal details private.

### How it works

```
message ─► safety & privacy rules ─► math parser ─► neural network ─► skill ─► answer
                                                    "what does the       calculator, dictionary,
                                                     child want?"        fact book, quiz…
```

1. **Rules come first.** Safety, privacy and math expressions are handled by exact rules, so these never depend on a guess.
2. **A tiny neural network works out what the child wants.** It picks one of 36 intents (spelling, rhyme, fact, word problem, feeling sad, joke…). It copes with English or Polish, typos, missing Polish letters and kid spelling such as *"wat rymes with cat"*, *"tel me a jok pls"* or *"jak sie pisze zolw"*.
   - Words, word pairs and groups of three letters are hashed into 2,048 inputs.
   - One hidden layer of 32 neurons feeds a choice between the 36 intents.
   - It has **66,756 parameters** stored as 8-bit numbers, in an **88 KB** file (`js/brain-model.js`).
   - On **294 hand-written messages kept out of its training data**, the network picks the right intent **98.0%** of the time. These messages were also used to check progress while the training data was being built, so real children will trip it up a little more often.
   - When it isn't confident, the buddy says it isn't sure and offers buttons to choose from.
3. **A skill writes the answer.** The network only *chooses* which skill answers. The answer itself comes from tested code: a calculator, a dictionary, a fact book or a quiz. That is why its sums are always right and its facts come only from the fact book.

> **What it isn't:** Buddy Brain is not a general chatbot. It can't chat about anything at all, and it only knows the topics in its fact book. For anything else it says so and suggests something it *can* help with.

### Privacy, built in

- **No tokens, no API keys, no accounts.** There is nothing to sign up for and nothing to pay for.
- **No other AI.** The model is trained by a script in this repository, and its weights ship with the app.
- **No internet.** `index.html` sets the Content-Security-Policy `connect-src 'none'`, so the page *cannot* open a network connection (fetch, XHR, WebSocket, beacons). The end-to-end test checks that chatting makes **zero** network requests, and a unit test scans the code for network calls.
- **Chats are not saved.** They live in memory and are gone when the app is closed.
- **Read-aloud** prefers voices that run on the device.
- Grown-ups can switch the chat off in the Grown-up Zone.

### Training the model yourself

```bash
npm run train      # takes under a minute on an ordinary computer; no GPU needed
```

- **Training data:** `scripts/brain-data.js` builds 14,338 training sentences in English and Polish from templates. It adds kid-style typos, shorthand (*u*, *pls*), stretched letters (*heyyy*) and missing Polish letters.
- **Training:** `scripts/train-brain.js` trains the network with Adam from a fixed random seed, so every run produces exactly the same model. It then tests the model on the hand-written messages in `tests/brain-eval.js` and writes `js/brain-model.js` as 8-bit weights.

---

## 📈 Adaptive difficulty & mistakes

- **Age groups:** at setup, kids pick Little Learner (4–5), Explorer (6–7) or Champion (8–10). This sets the starting level and lesson length (6, 8 or 10 questions).
- **Automatic levels:** every activity has **10 levels**. **90%+** moves a child up a level and **below 50%** moves them down. Kids can also pick a level with − / +.
- **Mistakes:** a first mistake gets a gentle *"try again"*. After a second miss the app shows the answer with a short explanation, which can also be read aloud.
- **💡 Hints:** a hint removes wrong choices, places the next correct letter, or turns the number keypad into multiple choice.
- **🔊 Read-aloud:** every question can be read aloud, and there's an *always read aloud* option for early readers.

---

## ⚡ Lightning Round and Daily Quests

**Lightning Round:** a 3-2-1 countdown, then **60 seconds** of quick-fire questions from every game, each at the child's own level. A countdown ring shows the time left, and there's a score counter, a personal best, stars and coins. Scoring 15 earns the *Speedster* badge.

**Daily Quests:** three small goals each day, for example *"Answer 15 questions right"*, *"Play a Lightning Round"* or *"Feed your buddy"*. Each completed quest pays coins. Finishing all three opens a **bonus chest** and earns the *Quest Master* badge.

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/lightning.png" alt="Lightning Round"><br><sub>⚡ Lightning Round with countdown ring and score</sub></td>
    <td width="50%"><img src="docs/screenshots/quests.png" alt="Daily quests"><br><sub>🗺️ Daily Quests with progress bars and rewards</sub></td>
  </tr>
</table>

---

## 🏆 Rewards

- **Earning:** 🪙 coins, ⭐ stars and 🔥 answer streaks.
- **Daily:** a 🎁 daily treasure chest and a 🎯 **daily challenge** worth double coins.
- **Badges:** 30 collectable badges, including *Bilingual* for finishing lessons in both languages, *Curious Mind* for asking the buddy questions, and *Makeover* and *Collector* for the Style Studio.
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
- **Settings:** language (English / Polski), sound, voice, read-aloud, automatic difficulty, age group, and whether the **Buddy chat (offline AI)** is switched on.
- **Daily screen-time limit:** shows a friendly *"time for a break"* screen, with a "+15 minutes today" option.
- **Multiple learners** on one device, plus **backup & restore** to a file.

<p align="center"><img src="docs/screenshots/parent-zone.png" alt="Grown-up Zone with progress, insights and settings" width="760"></p>

> 🔒 **Privacy:** all progress is stored in the browser on the device. LearnKit has no sign-up and sends no data anywhere. Everything it needs comes with the app (the Fredoka font included), so it loads nothing from other servers, and the page's security policy blocks all network connections from the app's code.

---

## 📱 On phones & tablets

The layout adapts to any screen size and has big touch targets. It can also be used with a keyboard: 1–4 picks an answer, typing letters spells a word, digits + Enter answer number questions.

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/phone-home.png" width="200" alt="Phone home"><br><sub>Home</sub></td>
    <td align="center"><img src="docs/screenshots/phone-counting.png" width="200" alt="Phone counting"><br><sub>Tap to count</sub></td>
    <td align="center"><img src="docs/screenshots/phone-words.png" width="200" alt="Phone word wizard"><br><sub>Rhymes</sub></td>
    <td align="center"><img src="docs/screenshots/phone-buddy.png" width="200" alt="Phone buddy"><br><sub>Buddy</sub></td>
    <td align="center"><img src="docs/screenshots/phone-studio.png" width="200" alt="Style Studio on a phone"><br><sub>Style Studio</sub></td>
  </tr>
</table>

---

## 🤖 Android app

LearnKit also comes as an Android app for phones and tablets with **Android 7.0 or newer**.

**Installing:** download the APK from the [latest release](https://github.com/Coldyyy2/LearnKit/releases/latest) (see [Install](#-install)). Android asks you to allow installing apps from that source (your browser or Files app). Because the app doesn't come from the Play Store, Play Protect may show a warning first.

The app is a small native shell (one Java file) around the same web app, so everything above works the same:

- **One copy of the code:** the web app is copied into the APK when it's built and served from inside the app.
- **No internet permission:** Android itself keeps the app offline. WebView's Safe Browsing lookups and usage metrics are switched off, and progress is never uploaded to cloud backup.
- **Read-aloud:** WebView has no speech API, so the app uses Android's text-to-speech, with voices installed on the device.
- **Saving:** drawings go to *Pictures/LearnKit*, backups to *Download/LearnKit*, and *Restore backup* opens Android's file picker.
- **Back button:** it steps out of lessons and screens, and only leaves the app from the home screen.
- **Layout:** turning the device doesn't restart a game, and the page keeps clear of the status bar, navigation bar and keyboard.
- **Icon:** an adaptive launcher icon, plus a single-colour version for Android 13's themed icons.

### Building the APK

```bash
npm run android    # builds dist/LearnKit-<version>.apk
```

You need JDK 17 or newer and the Android SDK. Android Studio installs both; otherwise set `ANDROID_HOME`. You can also open the `android/` folder in Android Studio.

**Signing:** phones only install signed apps. An update also has to be signed with the **same key** as the version already installed, or Android refuses to install it over the old one (and uninstalling first deletes the progress). Keep the key safe, and never commit it. To create a key:

```bash
keytool -genkeypair -keystore android/keystore/learnkit-release.jks -storetype PKCS12 \
  -alias learnkit -keyalg RSA -keysize 4096 -validity 36500 -dname "CN=LearnKit"
```

Then put its details in `android/keystore.properties`, which git ignores:

```properties
storeFile=keystore/learnkit-release.jks
storePassword=…
keyAlias=learnkit
keyPassword=…
```

The `LEARNKIT_KEYSTORE`, `LEARNKIT_KEYSTORE_PASSWORD`, `LEARNKIT_KEY_ALIAS` and `LEARNKIT_KEY_PASSWORD` environment variables work too, which is handy in CI. For each new release, raise `versionCode` and `versionName` in `android/app/build.gradle.kts`.

---

## 🧪 Tests

```bash
npm test               # unit tests: question generators (EN + PL), translations, Buddy Brain and the buddy's pictures
npm start              # (in another terminal) static server on :8765
npm run e2e            # plays through the whole app in Chromium (Playwright)
npm run screenshots    # regenerates the images in docs/screenshots/
npm run train          # retrains Buddy Brain's neural network
npm run android        # builds the Android app (see above)
```

- **Unit tests:** generate over **40,000 questions** across every activity, level and language. They also check that the Polish translation covers every English key. They check that each question has exactly one correct answer among unique choices, that sums are right, that counts match the pictures, that clock times are valid, that spelling tiles contain every needed letter, and that memory decks pair up without ambiguity.
- **Buddy Brain tests:** check the model's size and its accuracy on hand-written messages in each language. They also check 400 random sums against the real answers, column steps, word problems, spelling with Polish letters, rhymes, facts that must and must not be given, the time, safety replies (without false alarms such as *"my dad beat me at chess"*), privacy reminders, quiz scoring, and that every suggestion button leads to the right skill. A scan of the code makes sure nothing can reach the network.
- **Buddy tests:** draw every kind of buddy at every age, in every mood and colour (over 2,000 pictures), every look option, 300 random outfits, and every item on every kind of buddy. Each picture must be well-formed SVG whose gradients all exist, with no missing values. They also check that old saves are updated and that the Style Studio's rules hold: free looks, colour locks, levels and coins.
- **Android:** the end-to-end test also runs the web app with a stand-in for the Android side and checks every call between them (read-aloud, saving drawings and backups, the back button, no offline cache, nothing loaded from other servers). The Java side is checked with Android lint (`cd android && ./gradlew lintRelease`), which reports no issues.
- **End-to-end test:** covers onboarding, every activity, the Lightning Round, Daily Quests, switching language, a full Polish playthrough, hatching, levelling up and down, hints, the number keypad, memory, feeding, the bubble game, naps, the shop, evolution, the parent gate, the time limit, persistence after reload, the Style Studio (trying on, buying, restyling, *Surprise me* and *Undo*, photos), Art Studio, chatting with the buddy in both languages (with zero network requests) and phone layouts.

---

## 🗂 Project structure

```
index.html              app shell
css/style.css           all styles (responsive, reduced-motion aware)
js/util.js              DOM helper & utilities
js/i18n.js              English & Polish interface translations
js/content.js           question generators + EN/PL word data (pure, unit-tested)
js/brain-core.js        Buddy Brain: text tools, math parser, neural-network runtime
js/brain-kb.js          Buddy Brain: kid-friendly fact book, jokes, rhymes, dictionary
js/brain-model.js       Buddy Brain: the trained network (8-bit weights, generated)
js/brain.js             Buddy Brain: understanding a message and choosing the skill that answers
js/pet.js               buddy drawing (SVG), looks, moods, needs, levels
js/pet-items.js         everything the buddy can wear, hold and show off (SVG)
js/store.js             profiles, saving, rewards, badges, shop, adaptive difficulty
js/sound.js             synthesized sound effects + text-to-speech
js/games.js             quiz engine, lightning round, memory match, art studio
js/app.js               screens & navigation
sw.js                   offline cache (service worker)
fonts/                  Fredoka font (SIL Open Font License), bundled so nothing is downloaded
android/                Android app: a Gradle project with one Java file around the web app
manifest.webmanifest    install-to-home-screen metadata
tests/                  unit + end-to-end tests (brain-eval.js = hand-written messages, never trained on)
scripts/brain-data.js   training sentences for Buddy Brain (EN + PL)
scripts/train-brain.js  trains and compresses the network → js/brain-model.js
scripts/screenshots.js  regenerates README screenshots
scripts/build-android.sh builds the Android APK into dist/
scripts/android-icons.js renders the Android launcher icons from icons/icon.svg
docs/screenshots/       images used in this README
```
