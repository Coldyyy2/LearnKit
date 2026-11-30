/* LearnKit – interface translations (English / Polish).
 * t(key, vars): looks up the current language, falls back to English, then to the key.
 * Values are strings with {placeholders}, functions (for plurals), or arrays (random lines).
 * Polish strings are written gender-neutrally so they fit every child. */
(function (root) {
  'use strict';
  const LK = (root.LK = root.LK || {});
  const pl = (n, one, few, many) => {
    n = Math.abs(n);
    if (n === 1) return one;
    const d = n % 10, t = n % 100;
    return d >= 2 && d <= 4 && (t < 12 || t > 14) ? few : many;
  };

  const EN = {
    'lang.name': 'English', 'lang.label': 'Language',
    'nav.home': 'Learn', 'nav.pet': 'Buddy', 'nav.shop': 'Style', 'nav.badges': 'Badges', 'nav.grownups': 'Grown-ups',
    'top.switch': 'Switch learner', 'top.streak': 'Days in a row', 'top.stars': 'Stars', 'top.coins': 'Coins', 'back': 'Back', 'ok': 'OK', 'cancel': 'Cancel', 'save': 'Save',

    'welcome.who': "Who's learning today?", 'welcome.add': 'Add learner', 'reason.add': 'add a new learner', 'reason.limit': 'change the time limit', 'reason.default': 'open the grown-up area',

    'ob.hi': 'Hi there! 👋', 'ob.name': "What's your name?", 'ob.namePh': 'Type your name', 'ob.pic': 'Pick your picture:', 'ob.next': 'Next →', 'ob.back': '← Back', 'ob.cancel': 'Cancel',
    'ob.meet': 'Nice to meet you, {name}!', 'ob.age': 'How old are you?', 'ob.ages': 'Ages {a}', 'ob.ageHint': "Don't worry — the games get easier or harder by themselves as you play!",
    'ob.buddy': 'Choose your learning buddy!', 'ob.buddySub': 'Your buddy grows up as you learn.', 'ob.petName': 'Name your buddy',
    'ob.egg': 'Your buddy is still inside its egg! Finish your first lesson to help it hatch. 🥚', 'ob.ideas': 'Ideas:', 'ob.go': "Let's go! 🎉",
    'ob.welcomeT': 'Welcome, {name}!', 'ob.welcomeB': '{pet} is waiting inside the egg. Pick any game and finish a lesson to hatch your buddy!', 'ob.learn': "Let's learn!",
    'names': ['Sparky', 'Biscuit', 'Pip', 'Mochi', 'Noodle', 'Ziggy', 'Pebble', 'Waffles', 'Bubbles', 'Sunny', 'Coco', 'Pickle', 'Luna', 'Blue', 'Taco', 'Jellybean'],

    'tier.1': 'Little Learner', 'tier.2': 'Explorer', 'tier.3': 'Champion',
    'sp.cat': 'Kitty', 'sp.pup': 'Puppy', 'sp.bunny': 'Bunny', 'sp.bear': 'Bear', 'sp.dragon': 'Dragon', 'sp.unicorn': 'Unicorn',
    'stage.egg': 'Egg', 'stage.baby': 'Baby', 'stage.kid': 'Kid', 'stage.grown': 'Grown-up', 'stage.legend': 'Legendary',

    'home.morning': 'Good morning', 'home.afternoon': 'Good afternoon', 'home.evening': 'Good evening', 'home.greet': '{part}, {name}! {icon}',
    'lv': 'Lv {n}', 'home.eggHint': 'Finish a lesson to hatch me!', 'home.visit': 'Visit {name} →', 'home.seeEgg': 'See my egg →',
    'home.chest': 'Daily treasure!', 'home.chestSub': 'Tap to open · {days}', 'days': (v) => `${v.n} day${v.n === 1 ? '' : 's'} in a row`,
    'home.chestGot': (v) => `+${v.n} coins!`, 'home.chestTomorrow': 'Come back tomorrow for more',
    'home.challenge': "🎯 Today's challenge", 'home.challengeDone': 'Completed! ✓', 'home.double': 'Double coins today!',
    'home.what': 'What do you want to learn?', 'home.free': 'Free play', 'home.best': 'Best {n}',

    'act.math': 'Math Mania', 'act.math.b': 'Add, take away, times & more',
    'act.count': 'Counting Garden', 'act.count.b': 'Count, group & compare',
    'act.spell': 'Spell It!', 'act.spell.b': 'Build words letter by letter',
    'act.words': 'Word Wizard', 'act.words.b': 'Letters, rhymes & opposites',
    'act.patterns': 'Pattern Party', 'act.patterns.b': 'What comes next?',
    'act.clock': 'Clock Quest', 'act.clock.b': 'Learn to tell the time',
    'act.shapes': 'Shapes & Colors', 'act.shapes.b': 'Shapes, sides & color mixing',
    'act.quiz': 'Brain Quiz', 'act.quiz.b': 'Animals, space & science',
    'act.memory': 'Memory Match', 'act.memory.b': 'Flip cards, find pairs',
    'act.art': 'Art Studio', 'act.art.b': 'Draw, paint & stamp',
    'act.lightning': 'Lightning Round', 'act.lightning.b': '60 seconds — how many can you get?',
    'act.chat': 'Ask {pet}', 'act.chat.b': 'Your buddy answers questions — offline!',
    'chat.placeholder': 'Ask me something…', 'chat.send': 'Send', 'chat.offline': '🔒 Offline brain · chats are not saved', 'chat.thinking': '{pet} is thinking…',
    'chat.hear': 'Read aloud', 'chat.infoT': 'How does {pet} think?', 'chat.info': ['A tiny neural network that lives on this device (just {n} numbers!) reads your question and works out what you mean — in English or Polish.',
      'Then a skill answers: a math solver that shows the steps, spelling, rhymes, a fact book written for kids, quizzes, jokes and more.',
      'It never makes facts up: if it doesn\'t know, it says so. No internet, no other AI, no accounts — and chats are not saved.'],
    'chat.you': 'You', 'chat.chip': '🧠 Offline AI', 'home.talk': '💬 Talk', 'pet.talk': 'Talk',
    's.chat': ['Buddy chat (offline AI)', 'A small brain on this device answers questions. No internet, chats are not saved.'], 'q.chat': 'Ask your buddy 3 questions',

    'lvl.math': ['Adding to 5', 'Adding to 10', 'Add & take away to 10', 'Add & take away to 20', 'Up to 50 + comparing', 'Up to 100 + ×2 ×5 ×10', 'Times tables + missing numbers', 'Times & dividing', 'Bigger numbers & ÷', 'Brackets & big times'],
    'lvl.count': ['Count to 5', 'Count to 7', 'Count to 10', 'Count to 12', 'Count one kind', 'Count to 20', 'Equal groups', 'Bigger groups', 'Groups & how many more', 'Counting champion'],
    'lvl.spell': ['3 letters with helper', '3 letters with helper', '3–4 letters', '4 letters', '4–5 letters', '5 letters', '5–6 letters', '6–7 letters', '7–8 letters', 'Giant words!'],
    'lvl.words': ['Letters & ABC', 'Letters & ABC', 'First letters & rhymes', 'Missing letters & rhymes', 'Rhymes, opposites & vowels', 'Rhymes, opposites & vowels', 'Opposites & ABC order', 'Same meanings & ABC order', 'Plurals & same meanings', 'Word master'],
    'lvl.patterns': ['AB patterns', 'AB patterns', 'Tricky shape patterns', 'Tricky shape patterns', 'Count by 1s, 2s, 5s, 10s', 'Count up & back', 'Doubling & zig-zags', 'Doubling & zig-zags', 'Squares & Fibonacci', 'Pattern genius'],
    'lvl.clock': ["O'clock", "O'clock", "O'clock", 'Half past', 'Half past', 'Quarter past & to', 'Quarter past & to', '5-minute times', '5-minute times', 'Any time + time later'],
    'lvl.shapes': ['Colors & shapes', 'Colors & shapes', 'More shapes', 'More shapes', 'Sides & color mixing', 'Sides & color mixing', '3D shapes', '3D shapes', 'Sides, corners & 3D', 'Shape master'],
    'lvl.quiz': ['Everyday science', 'Everyday science', 'Everyday science', 'Animals & space', 'Animals & space', 'Animals & space', 'Science & world', 'Science & world', 'Science & world', 'Science & world'],
    'lvl.memory': ['3 pairs', '3 pairs', '4 pairs', '4 pairs', '6 pairs: picture ↔ word', '6 pairs', '6 pairs: picture ↔ word', '8 pairs: sums', '8 pairs: sums & times', '10 pairs: sums & times'],

    'intro.level': 'LEVEL', 'intro.easier': 'Easier', 'intro.harder': 'Harder', 'intro.daily': '🎯 Daily challenge — double coins!', 'intro.auto': '✨ Levels go up automatically when you do great!',
    'intro.start': '▶ Start!', 'intro.played': 'Played {n}× · accuracy {a}% · best ', 'intro.playedMem': 'Played {n}× · best ',
    'intro.buddyHi': "Let's do {act}! I believe in you!", 'intro.buddyEgg': 'Finish this lesson to hatch me! 🥚',

    'game.leave': 'Leave lesson', 'game.leaveT': 'Leave this lesson?', 'game.leaveB': "Your buddy will miss you! Progress in this lesson won't be saved.", 'game.keep': 'Keep playing', 'game.leaveBtn': 'Leave',
    'game.readMe': 'Read it to me', 'game.hint': '💡 Hint', 'game.try': 'Not quite — try again! 💪', 'game.answerIs': 'The answer is {a}. ', 'game.hear': '🔊 Hear it', 'game.next': 'Next ▶',
    'game.hintSay': "Here's a little help! 💡", 'game.hearWord': '🔊 Hear word', 'game.clear': '↺ Clear', 'game.inRow': 'Answers in a row',
    'praise': ['Great job!', 'Correct!', 'Awesome!', 'You got it!', 'Super!', 'Brilliant!', 'Yes!'], 'praise5': "You're on fire! 🔥", 'praise10': 'LEGENDARY! 🌟',
    'say.gt': 'greater than', 'say.lt': 'less than', 'say.eq': 'equal to',
    'mem.title': '🃏 Memory Match', 'mem.moves': 'Moves: {n}', 'mem.leaveT': 'Leave Memory Match?', 'mem.leaveB': "This game won't be saved.", 'mem.find': 'Find the matching pairs!',
    'mem.tipSame': 'Match the same pictures!', 'mem.tipWord': 'Match each picture to its word!', 'mem.tipSum': 'Match each sum to its answer!', 'mem.hidden': 'Hidden card', 'mem.showing': 'Card showing {x}',

    'art.title': '🎨 Art Studio', 'art.undo': '↶ Undo', 'art.new': '🗑️ New', 'art.save': '💾 Save', 'art.newT': 'Start a new picture?', 'art.newB': 'This will clear your drawing.', 'art.keep': 'Keep it', 'art.clear': 'Clear',
    'art.brush': '🖌️ Brush', 'art.stamps': '⭐ Stamps', 'art.fill': '🪣 Fill', 'art.eraser': '🧽 Eraser', 'art.trace': '✏️ Trace', 'art.saved': 'Saved your masterpiece! 🖼️',
    'art.traceSay': 'Trace {x}', 'art.traceStar': 'Trace the star', 'art.traceHeart': 'Trace the heart', 'art.by': 'by {name} · LearnKit', 'art.file': 'drawing',

    'res.amazing': 'Amazing! 🌟', 'res.great': 'Great job! 🎉', 'res.good': 'Good try! 👍', 'res.keep': 'Keep practicing! 💪',
    'res.memLine': 'You found all {n} pairs in {m} moves!', 'res.line': 'You got {c} of {t} right on the first try!',
    'res.levelUp': '⬆️ Level up! {act} is now level {n}', 'res.levelDown': "Let's practice a bit more at level {n}", 'res.daily': '🎯 Daily challenge complete — double coins!',
    'res.petLv': '🐾 {pet} reached level {n}!', 'res.again': '🔁 Play again', 'res.home': '🏠 Home', 'res.cheer': "You're amazing, {name}!", 'res.together': "We'll get better together!",

    'hatch.happening': 'Something is happening…', 'hatch.meet': 'Meet {pet}! 🐣', 'hatch.text': '{pet} hatched! Feed, play and learn together to help {pet} grow.', 'hatch.hooray': 'Hooray! 🎉',
    'evo.title': '{pet} grew up!', 'evo.kid': '{pet} is now a Kid! 🌟', 'evo.grown': '{pet} is now a Grown-up! 🌟', 'evo.legend': '{pet} is now LEGENDARY! 🐉✨', 'evo.wow': 'Wow! ✨',

    'pet.rename': 'Rename buddy', 'pet.petIt': 'Pet your buddy', 'pet.xp': '{a} / {b} XP · learn to earn XP!', 'pet.hatchHint': 'Finish any lesson to hatch your egg! 🥚', 'pet.grows': 'Grows into {stage} at level {n}', 'pet.level': ' · Level {n}',
    'need.food': '🍎 Food', 'need.fun': '😊 Fun', 'need.energy': '⚡ Energy',
    'pet.feed': 'Feed', 'pet.play': 'Play', 'pet.nap': 'Nap', 'pet.dress': 'Dress up', 'pet.snack': '🍽️ Snack time! Pick a food:', 'pet.needCoins': "We need more coins! Let's learn to earn some! 🪙",
    'pet.stillEgg': "I'm still in my egg!", 'pet.wardrobe': '👗 Dress-up: tap to wear or take off', 'pet.getMore': 'Get more', 'pet.loveRoom': 'Ooh, I love it here!',
    'pet.looks': ['How do I look? 😎', 'So stylish!', 'I feel fancy!'], 'pet.notSleepy': "I'm not sleepy! Let's play!", 'pet.greatNow': '*yawn* I feel great now! ⚡',
    'pet.tooTired': "I'm too tired to play… nap time? 😴", 'pet.popped': 'Wheee! You popped {n} bubbles! 🫧', 'pet.funDone': 'That was fun!', 'pet.shh': 'Shh… zzz…',
    'pet.renameT': 'Rename your buddy', 'pet.napping': '{pet} is napping…', 'pet.wake': '⏰ Wake up early',
    'chat.egg': ['*wiggle wiggle* Finish a lesson to help me hatch!', "I'm almost ready… keep learning, {n}!", '*tap tap* Is it time yet?'],
    'chat.sleep': ['Zzz… zzz…', '*snore* …numbers… zzz'],
    'chat.sleepy': ["I'm sooo sleepy… can I take a nap?", '*yawn* Bedtime for me?'],
    'chat.hungry': ['My tummy is rumbling! Got a snack?', "I'm hungry, {n}! Can we eat?"],
    'chat.bored': ["Let's play! Pleeease?", "I'm bored… let's pop some bubbles?"],
    'chat.happy': ["Hi {n}! Let's learn something cool!", "You're my best friend, {n}!", 'I feel super today!', 'Learning with you is the best!', 'Ready for an adventure?'],
    'chat.ok': ['Hi {n}! What should we do?', "Let's learn together!"],
    'chat.correct': ['Yay! You got it!', 'Woohoo! 🎉', 'Super smart!', 'Awesome job!', 'You rock!', 'Amazing!', 'Brain power! 🧠', 'Fantastic!'],
    'chat.wrong': ['Oops! Try again — you can do it!', 'Almost! Have another go!', "That's okay, mistakes help us learn!", 'Hmm, think again!'],
    'chat.reveal': ["Now we know! We'll get the next one!", 'Good try! Learning is all about practice.'],
    'chat.fed': ['Yum yum! Thank you!', 'Nom nom nom! 😋', 'Delicious!'],
    'chat.full': ['I\'m so full I could pop! 🎈', 'No more, my tummy is full!'],
    'chat.pet': ['Hehe, that tickles!', 'I love you too! 💖', '*happy wiggle*', 'Purr-fect!'],

    'shop.title': '✨ Style Studio', 'shop.tipEgg': 'Tip: hatch your egg first so your buddy can try things on!', 'shop.tip': 'Tap anything to try it on! Earn coins by learning; higher buddy levels unlock fancier things.',
    'shop.hat': '🎩 Hats', 'shop.glasses': '👓 Glasses', 'shop.neck': '🎀 Neck', 'shop.room': '🏠 Rooms',
    'shop.using': '✓ Using', 'shop.wearing': '✓ Wearing', 'shop.use': 'Use', 'shop.wear': 'Wear', 'shop.locked': '🔒 Buddy Lv {n}',
    'shop.poorT': 'Not enough coins yet', 'shop.poorB': 'You need {n} more coins. Play a lesson to earn more!', 'shop.buyT': 'Buy {item}?', 'shop.buyB': 'It costs {p} coins. You have {c}.',
    'shop.buyBtn': 'Buy for 🪙 {p}', 'shop.notNow': 'Not now', 'shop.got': '{pet} got the {item}! 🎉',
    'item.party': 'Party Hat', 'item.bow': 'Big Bow', 'item.flower': 'Flower', 'item.cap': 'Cool Cap', 'item.beanie': 'Cozy Beanie', 'item.tophat': 'Top Hat', 'item.wizard': 'Wizard Hat', 'item.crown': 'Royal Crown',
    'item.round': 'Smart Specs', 'item.hearts': 'Heart Eyes', 'item.shades': 'Sunglasses', 'item.stars': 'Star Glasses',
    'item.bowtie': 'Bow Tie', 'item.scarf': 'Snug Scarf', 'item.necklace': 'Candy Beads', 'item.medal': 'Gold Medal', 'item.cape': 'Hero Cape',
    'item.meadow': 'Sunny Meadow', 'item.beach': 'Beach Day', 'item.candy': 'Candy Land', 'item.ocean': 'Under the Sea', 'item.space': 'Outer Space', 'item.castle': 'Magic Castle',
    'item.chef': 'Chef Hat', 'item.headphones': 'Headphones', 'item.pirate': 'Pirate Hat', 'item.astronaut': 'Space Helmet',
    'item.goggles': 'Swim Goggles', 'item.mask': 'Hero Mask', 'item.3d': '3D Glasses', 'item.monocle': 'Fancy Monocle',
    'item.bandana': 'Bandana', 'item.bell': 'Jingle Bell', 'item.tie': 'Smart Tie', 'item.lei': 'Flower Garland',
    'item.backpack': 'Backpack', 'item.fairy': 'Fairy Wings', 'item.butterfly': 'Butterfly Wings', 'item.angel': 'Angel Wings', 'item.jetpack': 'Jetpack',
    'item.balloon': 'Balloon', 'item.lollipop': 'Lollipop', 'item.flowers': 'Flowers', 'item.icecream': 'Ice Cream', 'item.book': 'Favorite Book', 'item.flag': 'Flag', 'item.wand': 'Magic Wand', 'item.trophy': 'Trophy',
    'item.bubbles': 'Bubbles', 'item.notes': 'Music', 'item.lovehearts': 'Floating Hearts', 'item.snow': 'Snowflakes', 'item.sparkles': 'Sparkles', 'item.rainbow': 'Rainbow',
    'item.forest': 'Green Forest', 'item.winter': 'Winter Wonderland',
    'shop.color': '🎨 Color', 'shop.pattern': '🐾 Pattern', 'shop.eyes': '👀 Face', 'shop.back': '🎒 Back', 'shop.hand': '🎈 Hold', 'shop.fx': '✨ Magic',
    'studio.none': 'None', 'studio.trying': 'Trying on: {item}', 'studio.buy': 'Buy for 🪙 {p}', 'studio.needLvl': '🔒 Unlocks when {pet} reaches level {n}', 'studio.poor': 'You need 🪙 {n} more',
    'studio.surprise': '🎲 Surprise me!', 'studio.undo': '↶ Undo', 'studio.photo': '📸 Photo', 'studio.photoSaved': 'Photo saved! 📸',
    'studio.patternColor': 'Pattern color', 'studio.eyes': 'Eyes', 'studio.eyeColor': 'Eye color', 'studio.cheeks': 'Cheeks', 'studio.colorLocked': '🔒 This color unlocks at buddy level {n}', 'studio.free': 'Free!', 'studio.owned': 'Yours',
    'color.pink': 'Pink', 'color.blue': 'Blue', 'color.green': 'Green', 'color.purple': 'Purple', 'color.orange': 'Orange', 'color.yellow': 'Yellow', 'color.teal': 'Teal', 'color.red': 'Red',
    'color.peach': 'Peach', 'color.lime': 'Lime', 'color.mint': 'Mint', 'color.lilac': 'Lilac', 'color.cocoa': 'Cocoa', 'color.snow': 'Snow White', 'color.midnight': 'Midnight', 'color.gold': 'Gold', 'color.rainbow': 'Rainbow', 'color.galaxy': 'Galaxy',
    'pattern.none': 'Plain', 'pattern.spots': 'Spots', 'pattern.stripes': 'Stripes', 'pattern.patches': 'Patches', 'pattern.hearts': 'Hearts', 'pattern.stars': 'Stars',
    'pcolor.auto': 'Matching', 'pcolor.white': 'White', 'pcolor.pink': 'Pink', 'pcolor.gold': 'Gold', 'pcolor.brown': 'Brown', 'pcolor.purple': 'Purple',
    'eyes.round': 'Bright', 'eyes.sparkle': 'Sparkly', 'eyes.lashes': 'Lashes', 'eyes.button': 'Button', 'eyes.cat': 'Cat eyes',
    'ecolor.brown': 'Brown', 'ecolor.blue': 'Blue', 'ecolor.green': 'Green', 'ecolor.purple': 'Purple', 'ecolor.pink': 'Pink', 'ecolor.gold': 'Gold',
    'cheeks.blush': 'Rosy', 'cheeks.hearts': 'Hearts', 'cheeks.freckles': 'Freckles', 'cheeks.none': 'None',
    'pet.looksNew': ['Ooh, I love it! 💖', 'Look at me now!', 'So stylish! ✨', 'Do I look cool?'],
    'food.apple': 'Apple', 'food.carrot': 'Carrot', 'food.sandwich': 'Sandwich', 'food.pizza': 'Pizza', 'food.cookie': 'Cookie', 'food.icecream': 'Ice Cream',

    'badges.title': '🏅 My Badges', 'badge.new': 'New badge!', 'stat.badges': 'Badges', 'stat.lessons': 'Lessons', 'stat.right': 'Right answers', 'stat.run': 'Best run', 'stat.dayStreak': 'Best day streak', 'stat.stars': 'Stars', 'stat.lightning': 'Lightning best',
    'b.first': ['First Steps', 'Finish your first lesson'], 'b.hatch': ['Hatched!', 'Hatch your buddy'], 'b.perfect': ['Perfect!', 'Get every answer right in a lesson'],
    'b.streak5': ['On Fire', '5 right answers in a row'], 'b.streak15': ['Unstoppable', '15 right answers in a row'], 'b.lessons10': ['Bookworm', 'Finish 10 lessons'],
    'b.lessons50': ['Super Scholar', 'Finish 50 lessons'], 'b.explorer': ['Explorer', 'Try every activity'], 'b.days3': ['Three in a Row', 'Learn 3 days in a row'],
    'b.days7': ['Week Warrior', 'Learn 7 days in a row'], 'b.chef': ['Top Chef', 'Feed your buddy 10 times'], 'b.friend': ['Best Friends', 'Play with your buddy 20 times'],
    'b.stylist': ['Stylist', 'Dress up your buddy'], 'b.kid': ['Growing Up', 'Buddy reaches Kid stage'], 'b.grown': ['All Grown Up', 'Buddy reaches Grown-up stage'],
    'b.legend': ['Legendary', 'Buddy becomes Legendary'], 'b.level5': ['Level 5', 'Reach level 5 in any activity'], 'b.level10': ['Max Level', 'Reach level 10 in any activity'],
    'b.rich': ['Treasure Chest', 'Have 200 coins at once'], 'b.artist': ['Artist', 'Save a drawing in Art Studio'], 'b.memory': ['Elephant Memory', 'Win Memory Match with 3 stars'],
    'b.daily': ['Challenge Accepted', 'Complete a daily challenge'], 'b.answers100': ['100 Right Answers', 'Answer 100 questions correctly'], 'b.answers500': ['500 Right Answers', 'Answer 500 questions correctly'],
    'b.curious': ['Curious Mind', 'Ask your buddy 10 questions'], 'b.makeover': ['Makeover', 'Change how your buddy looks'], 'b.collector': ['Collector', 'Own 15 things for your buddy'], 'b.quests': ['Quest Master', 'Finish all daily quests in one day'], 'b.speedster': ['Speedster', 'Score 15 in a Lightning Round'], 'b.bilingual': ['Bilingual', 'Finish lessons in English and Polish'],

    'gate.title': 'Grown-ups only', 'gate.ask': 'To {reason}, please answer:', 'gate.wrong': "That's not right. Try again.", 'gate.help': 'Ask a grown-up for help!',

    'parent.title': '👪 Grown-up Zone', 'parent.sub': '{tier} · buddy {pet} ({stage}{lvl})', 'parent.lvl': ', level {n}',
    'p.today': 'Today', 'p.min': '{n} min', 'p.streak': 'Day streak', 'p.accuracy': 'Accuracy', 'p.coins': 'Coins', 'p.last7': 'Last 7 days (minutes)', 'p.chartLabel': 'Minutes learned in the last 7 days: {list}',
    'p.progress': 'Progress by activity', 'p.th': ['Activity', 'Level', 'Lessons', 'Accuracy', 'Time'], 'p.progNote': 'Accuracy counts first-try answers. Use − / + to set the level manually.',
    'p.lower': 'lower level', 'p.raise': 'raise level',
    'p.insights': 'Insights', 'p.strengths': '💪 Strengths', 'p.practice': '🌱 Could use practice', 'p.noStrengths': 'Play a few more lessons to see strengths.', 'p.noPractice': 'Nothing stands out — great work!',
    'p.settings': 'Settings', 's.sound': ['Sound effects', 'Cheerful beeps and boops'], 's.voice': ['Voice', 'Allow reading words and questions aloud'],
    's.read': ['Read every question aloud', 'Great for early readers'], 's.auto': ['Automatic difficulty', 'Level up after 90%+, step down below 50%'],
    's.limit': 'Daily time limit', 's.used': 'Used today: {n} min', 's.extra': ' (+{n} extra granted)', 's.noLimit': 'No limit', 's.minutes': '{n} minutes', 's.add15': '+15 minutes today',
    's.age': ['Age group', 'Sets starting levels & lesson length'], 's.ageOpt': '{tier} (ages {a})', 's.lang': ['Language', 'Menus, voice and learning content'], 's.noTts': 'Note: this browser does not support read-aloud.',
    'p.limitSaved': 'Time limit saved', 'p.added15': 'Added 15 minutes for today', 'p.ageT': 'Change age group?', 'p.ageB': 'Also reset every activity to the starting level for {tier}?',
    'p.ageReset': 'Change & reset levels', 'p.ageOnly': 'Change only', 'p.learners': 'Learners & data', 'p.addLearner': '➕ Add learner', 'p.backup': '⬇️ Back up progress', 'p.restore': '⬆️ Restore backup',
    'p.delete': '🗑️ Delete {name}', 'p.privacy': 'LearnKit keeps all progress on this device only. No accounts, no ads, no tracking.',
    'p.deleteT': 'Delete {name}?', 'p.deleteB': "All of {name}'s progress, coins and their buddy {pet} will be removed from this device. This can't be undone.", 'p.keep': 'Keep', 'p.deleteForever': 'Delete forever',
    'p.removed': 'Learner removed', 'p.backupDone': 'Backup downloaded', 'p.restoreT': 'Restore this backup?', 'p.restoreB': 'It has {n} learner(s). This replaces the progress on this device.', 'p.restoreBtn': 'Restore',
    'p.restored': 'Backup restored', 'p.badFileT': "Hmm, that file didn't work", 'p.badFileB': 'Please choose a LearnKit backup file (.json).',

    'break.title': 'Time for a break! 🌙', 'break.text': "You learned so much today, {name}! {pet} is resting too. Let's play again tomorrow!", 'break.ideas': 'Ideas: stretch like a cat 🐱, drink some water 💧, or draw on paper ✏️',

    'quest.title': '🗺️ Daily Quests', 'quest.claim': 'Claim', 'quest.done': 'Done ✓', 'quest.bonus': 'All quests done — bonus chest!', 'quest.bonusClaim': 'Open 🎁', 'quest.bonusGot': 'Bonus: +{n} 🪙',
    'q.correct': 'Answer {n} questions right', 'q.activities': 'Finish lessons in {n} different games', 'q.stars3': 'Get 3 stars in a lesson', 'q.feed': 'Feed your buddy',
    'q.play': 'Pop bubbles with your buddy', 'q.streak': 'Get {n} right in a row', 'q.lightning': 'Play a Lightning Round', 'q.daily': "Complete today's challenge",

    'light.title': '⚡ Lightning Round', 'light.intro': 'Answer as many questions as you can in 60 seconds. Mixed topics at your level!', 'light.go': 'GO!',
    'light.score': 'Score', 'light.best': 'Best: {n}', 'light.newBest': '🏆 New record!', 'light.result': 'You answered {n} right in 60 seconds!', 'light.leaveT': 'Stop the Lightning Round?', 'light.leaveB': "This round won't be saved.",

    'topic.addition': 'addition', 'topic.subtraction': 'subtraction', 'topic.multiplication': 'multiplication', 'topic.division': 'division', 'topic.comparing': 'comparing numbers',
    'topic.missing': 'missing numbers', 'topic.mixed': 'brackets', 'topic.counting': 'counting', 'topic.groups': 'equal groups', 'topic.compare_count': 'how many more',
    'topic.len': '{n}-letter words', 'topic.firstletter': 'first letters', 'topic.case': 'upper & lower case', 'topic.missingletter': 'missing letters', 'topic.rhyme': 'rhyming',
    'topic.opposite': 'opposites', 'topic.synonym': 'same meaning', 'topic.vowel': 'vowels', 'topic.plural': 'plurals', 'topic.abc': 'ABC order', 'topic.shapepattern': 'shape patterns',
    'topic.numberpattern': 'number patterns', 'topic.time': 'telling time', 'topic.colors': 'colors', 'topic.shapes': 'shapes', 'topic.sides': 'sides & corners', 'topic.mixing': 'color mixing',
    'topic.solids': '3D shapes', 'topic.trivia1': 'everyday science', 'topic.trivia2': 'animals & space', 'topic.trivia3': 'science & world',
  };

  const PL = {
    'lang.name': 'Polski', 'lang.label': 'Język',
    'nav.home': 'Nauka', 'nav.pet': 'Pupil', 'nav.shop': 'Wygląd', 'nav.badges': 'Odznaki', 'nav.grownups': 'Rodzice',
    'top.switch': 'Zmień gracza', 'top.streak': 'Dni z rzędu', 'top.stars': 'Gwiazdki', 'top.coins': 'Monety', 'back': 'Wstecz', 'ok': 'OK', 'cancel': 'Anuluj', 'save': 'Zapisz',

    'welcome.who': 'Kto dziś się uczy?', 'welcome.add': 'Dodaj gracza', 'reason.add': 'dodać nowego gracza', 'reason.limit': 'zmienić limit czasu', 'reason.default': 'otworzyć strefę rodzica',

    'ob.hi': 'Cześć! 👋', 'ob.name': 'Jak masz na imię?', 'ob.namePh': 'Wpisz swoje imię', 'ob.pic': 'Wybierz swój obrazek:', 'ob.next': 'Dalej →', 'ob.back': '← Wstecz', 'ob.cancel': 'Anuluj',
    'ob.meet': 'Miło cię poznać, {name}!', 'ob.age': 'Ile masz lat?', 'ob.ages': '{a} lat', 'ob.ageHint': 'Spokojnie — gry same robią się łatwiejsze albo trudniejsze, gdy grasz!',
    'ob.buddy': 'Wybierz swojego pupila!', 'ob.buddySub': 'Twój pupil rośnie razem z tobą, gdy się uczysz.', 'ob.petName': 'Nadaj imię pupilowi',
    'ob.egg': 'Twój pupil jest jeszcze w jajku! Ukończ pierwszą lekcję, żeby pomóc mu się wykluć. 🥚', 'ob.ideas': 'Pomysły:', 'ob.go': 'Zaczynamy! 🎉',
    'ob.welcomeT': 'Witaj, {name}!', 'ob.welcomeB': '{pet} czeka w jajku. Wybierz dowolną grę i ukończ lekcję, żeby pupil się wykluł!', 'ob.learn': 'Do nauki!',
    'names': ['Iskierka', 'Pączek', 'Pestka', 'Mochi', 'Kluska', 'Ziggy', 'Kamyczek', 'Gofrik', 'Bąbelek', 'Słonko', 'Koko', 'Ogórek', 'Luna', 'Fistaszek', 'Żelka', 'Psotka'],

    'tier.1': 'Mały Uczeń', 'tier.2': 'Odkrywca', 'tier.3': 'Mistrz',
    'sp.cat': 'Kotek', 'sp.pup': 'Piesek', 'sp.bunny': 'Króliczek', 'sp.bear': 'Miś', 'sp.dragon': 'Smok', 'sp.unicorn': 'Jednorożec',
    'stage.egg': 'Jajko', 'stage.baby': 'Maluszek', 'stage.kid': 'Dzieciak', 'stage.grown': 'Dorosły', 'stage.legend': 'Legendarny',

    'home.morning': 'Dzień dobry', 'home.afternoon': 'Cześć', 'home.evening': 'Dobry wieczór', 'home.greet': '{part}, {name}! {icon}',
    'lv': 'Poz. {n}', 'home.eggHint': 'Ukończ lekcję — wtedy się wykluję!', 'home.visit': 'Odwiedź: {name} →', 'home.seeEgg': 'Zobacz jajko →',
    'home.chest': 'Codzienny skarb!', 'home.chestSub': 'Dotknij, by otworzyć · {days}', 'days': (v) => `${v.n} ${pl(v.n, 'dzień', 'dni', 'dni')} z rzędu`,
    'home.chestGot': (v) => `+${v.n} ${pl(v.n, 'moneta', 'monety', 'monet')}!`, 'home.chestTomorrow': 'Wróć jutro po więcej',
    'home.challenge': '🎯 Wyzwanie dnia', 'home.challengeDone': 'Ukończone! ✓', 'home.double': 'Dziś podwójne monety!',
    'home.what': 'Czego chcesz się dziś uczyć?', 'home.free': 'Swobodna zabawa', 'home.best': 'Rekord {n}',

    'act.math': 'Matematyka', 'act.math.b': 'Dodawanie, odejmowanie, mnożenie i więcej',
    'act.count': 'Ogród Liczenia', 'act.count.b': 'Liczenie, grupy i porównania',
    'act.spell': 'Ułóż Słowo!', 'act.spell.b': 'Układaj słowa litera po literze',
    'act.words': 'Czarodziej Słów', 'act.words.b': 'Litery, rymy i przeciwieństwa',
    'act.patterns': 'Wzorki', 'act.patterns.b': 'Co będzie dalej?',
    'act.clock': 'Zegarowa Wyprawa', 'act.clock.b': 'Naucz się odczytywać godziny',
    'act.shapes': 'Kształty i Kolory', 'act.shapes.b': 'Kształty, boki i mieszanie kolorów',
    'act.quiz': 'Quiz Mądrali', 'act.quiz.b': 'Zwierzęta, kosmos i nauka',
    'act.memory': 'Memory', 'act.memory.b': 'Odkrywaj karty i szukaj par',
    'act.art': 'Pracownia Plastyczna', 'act.art.b': 'Rysuj, maluj i stempluj',
    'act.lightning': 'Błyskawica', 'act.lightning.b': '60 sekund — ile zdążysz?',
    'act.chat': 'Zapytaj: {pet}', 'act.chat.b': 'Pupil odpowiada na pytania — offline!',
    'chat.placeholder': 'Zapytaj mnie o coś…', 'chat.send': 'Wyślij', 'chat.offline': '🔒 Mózg offline · bez zapisu rozmów', 'chat.thinking': '{pet} myśli…',
    'chat.hear': 'Przeczytaj na głos', 'chat.infoT': 'Jak myśli {pet}?', 'chat.info': ['Malutka sieć neuronowa, która mieszka na tym urządzeniu (to tylko {n} liczb!), czyta twoje pytanie i rozpoznaje, o co chodzi — po polsku albo po angielsku.',
      'Potem odpowiada umiejętność: kalkulator, który pokazuje kroki, pisownia, rymy, księga ciekawostek dla dzieci, quizy, żarty i więcej.',
      'Niczego nie zmyśla: jeśli czegoś nie wie, mówi o tym. Bez internetu, bez innych AI, bez kont — a rozmowy nie są zapisywane.'],
    'chat.you': 'Ty', 'chat.chip': '🧠 AI offline', 'home.talk': '💬 Pogadaj', 'pet.talk': 'Pogadaj',
    's.chat': ['Rozmowa z pupilem (AI offline)', 'Mały mózg na tym urządzeniu odpowiada na pytania. Bez internetu, rozmowy nie są zapisywane.'], 'q.chat': 'Zadaj pupilowi 3 pytania',

    'lvl.math': ['Dodawanie do 5', 'Dodawanie do 10', 'Dodawanie i odejmowanie do 10', 'Dodawanie i odejmowanie do 20', 'Do 50 + porównywanie', 'Do 100 + ×2 ×5 ×10', 'Tabliczka mnożenia + brakujące liczby', 'Mnożenie i dzielenie', 'Większe liczby i dzielenie', 'Nawiasy i duże mnożenie'],
    'lvl.count': ['Liczenie do 5', 'Liczenie do 7', 'Liczenie do 10', 'Liczenie do 12', 'Liczenie jednego rodzaju', 'Liczenie do 20', 'Równe grupy', 'Większe grupy', 'Grupy i „o ile więcej”', 'Mistrz liczenia'],
    'lvl.spell': ['3 litery z podpowiedzią', '3 litery z podpowiedzią', '3–4 litery', '4 litery', '4–5 liter', '5 liter', '5–6 liter', '6–7 liter', '7–8 liter', 'Wielkie słowa!'],
    'lvl.words': ['Litery i alfabet', 'Litery i alfabet', 'Pierwsze litery i rymy', 'Brakujące litery i rymy', 'Rymy, przeciwieństwa i samogłoski', 'Rymy, przeciwieństwa i samogłoski', 'Przeciwieństwa i alfabet', 'Synonimy i alfabet', 'Liczba mnoga i synonimy', 'Mistrz słów'],
    'lvl.patterns': ['Wzory AB', 'Wzory AB', 'Trudniejsze wzory', 'Trudniejsze wzory', 'Liczenie co 1, 2, 5, 10', 'Liczenie w przód i w tył', 'Podwajanie i zygzaki', 'Podwajanie i zygzaki', 'Kwadraty i Fibonacci', 'Geniusz wzorów'],
    'lvl.clock': ['Pełne godziny', 'Pełne godziny', 'Pełne godziny', 'Wpół do', 'Wpół do', 'Kwadrans po i za kwadrans', 'Kwadrans po i za kwadrans', 'Co 5 minut', 'Co 5 minut', 'Każda godzina + „za ile minut”'],
    'lvl.shapes': ['Kolory i kształty', 'Kolory i kształty', 'Więcej kształtów', 'Więcej kształtów', 'Boki i mieszanie kolorów', 'Boki i mieszanie kolorów', 'Bryły', 'Bryły', 'Boki, wierzchołki i bryły', 'Mistrz kształtów'],
    'lvl.quiz': ['Wiedza o świecie', 'Wiedza o świecie', 'Wiedza o świecie', 'Zwierzęta i kosmos', 'Zwierzęta i kosmos', 'Zwierzęta i kosmos', 'Nauka i świat', 'Nauka i świat', 'Nauka i świat', 'Nauka i świat'],
    'lvl.memory': ['3 pary', '3 pary', '4 pary', '4 pary', '6 par: obrazek ↔ słowo', '6 par', '6 par: obrazek ↔ słowo', '8 par: dodawanie', '8 par: dodawanie i mnożenie', '10 par: dodawanie i mnożenie'],

    'intro.level': 'POZIOM', 'intro.easier': 'Łatwiej', 'intro.harder': 'Trudniej', 'intro.daily': '🎯 Wyzwanie dnia — podwójne monety!', 'intro.auto': '✨ Poziom rośnie sam, gdy świetnie ci idzie!',
    'intro.start': '▶ Start!', 'intro.played': 'Zagrano {n}× · trafność {a}% · najlepiej ', 'intro.playedMem': 'Zagrano {n}× · najlepiej ',
    'intro.buddyHi': 'Gramy: {act}! Wierzę w ciebie!', 'intro.buddyEgg': 'Ukończ tę lekcję, a się wykluję! 🥚',

    'game.leave': 'Wyjdź z lekcji', 'game.leaveT': 'Wyjść z lekcji?', 'game.leaveB': 'Twój pupil będzie tęsknić! Postęp w tej lekcji nie zostanie zapisany.', 'game.keep': 'Gram dalej', 'game.leaveBtn': 'Wyjdź',
    'game.readMe': 'Przeczytaj mi', 'game.hint': '💡 Podpowiedź', 'game.try': 'Prawie! Spróbuj jeszcze raz! 💪', 'game.answerIs': 'Odpowiedź to {a}. ', 'game.hear': '🔊 Posłuchaj', 'game.next': 'Dalej ▶',
    'game.hintSay': 'Mała podpowiedź! 💡', 'game.hearWord': '🔊 Posłuchaj słowa', 'game.clear': '↺ Wyczyść', 'game.inRow': 'Dobre odpowiedzi z rzędu',
    'praise': ['Świetnie!', 'Dobrze!', 'Super!', 'Brawo!', 'Ekstra!', 'Rewelacja!', 'Tak jest!'], 'praise5': 'Ale passa! 🔥', 'praise10': 'LEGENDARNIE! 🌟',
    'say.gt': 'większe niż', 'say.lt': 'mniejsze niż', 'say.eq': 'równe',
    'mem.title': '🃏 Memory', 'mem.moves': 'Ruchy: {n}', 'mem.leaveT': 'Wyjść z gry Memory?', 'mem.leaveB': 'Ta gra nie zostanie zapisana.', 'mem.find': 'Znajdź pasujące pary!',
    'mem.tipSame': 'Dopasuj takie same obrazki!', 'mem.tipWord': 'Dopasuj obrazek do słowa!', 'mem.tipSum': 'Dopasuj działanie do wyniku!', 'mem.hidden': 'Zakryta karta', 'mem.showing': 'Karta: {x}',

    'art.title': '🎨 Pracownia', 'art.undo': '↶ Cofnij', 'art.new': '🗑️ Nowy', 'art.save': '💾 Zapisz', 'art.newT': 'Zacząć nowy obrazek?', 'art.newB': 'To wyczyści twój rysunek.', 'art.keep': 'Zostaw', 'art.clear': 'Wyczyść',
    'art.brush': '🖌️ Pędzel', 'art.stamps': '⭐ Stemple', 'art.fill': '🪣 Wiadro', 'art.eraser': '🧽 Gumka', 'art.trace': '✏️ Ślad', 'art.saved': 'Twoje dzieło jest zapisane! 🖼️',
    'art.traceSay': 'Narysuj po śladzie: {x}', 'art.traceStar': 'Narysuj gwiazdkę po śladzie', 'art.traceHeart': 'Narysuj serduszko po śladzie', 'art.by': 'autor: {name} · LearnKit', 'art.file': 'rysunek',

    'res.amazing': 'Niesamowite! 🌟', 'res.great': 'Świetna robota! 🎉', 'res.good': 'Dobra próba! 👍', 'res.keep': 'Ćwicz dalej! 💪',
    'res.memLine': 'Wszystkie pary ({n}) znalezione w {m} ruchach!', 'res.line': 'Za pierwszym razem dobrze: {c} z {t}!',
    'res.levelUp': '⬆️ Awans! {act} – teraz poziom {n}', 'res.levelDown': 'Poćwiczmy jeszcze trochę na poziomie {n}', 'res.daily': '🎯 Wyzwanie dnia ukończone — podwójne monety!',
    'res.petLv': '🐾 {pet} – poziom {n}!', 'res.again': '🔁 Jeszcze raz', 'res.home': '🏠 Start', 'res.cheer': 'Super ci poszło, {name}!', 'res.together': 'Razem będzie coraz lepiej!',

    'hatch.happening': 'Coś się dzieje…', 'hatch.meet': 'Poznaj: {pet}! 🐣', 'hatch.text': 'Twój pupil {pet} jest już na świecie! Karm go, baw się z nim i uczcie się razem, żeby rósł.', 'hatch.hooray': 'Hura! 🎉',
    'evo.title': 'Twój pupil {pet} urósł!', 'evo.kid': 'Teraz to Dzieciak! 🌟', 'evo.grown': 'Teraz to Dorosły! 🌟', 'evo.legend': 'Teraz jest LEGENDARNY! 🐉✨', 'evo.wow': 'Łał! ✨',

    'pet.rename': 'Zmień imię pupila', 'pet.petIt': 'Pogłaszcz pupila', 'pet.xp': '{a} / {b} XP · ucz się, by zdobywać XP!', 'pet.hatchHint': 'Ukończ dowolną lekcję, żeby wykluć jajko! 🥚', 'pet.grows': 'Na poziomie {n} zmieni się w: {stage}', 'pet.level': ' · Poziom {n}',
    'need.food': '🍎 Jedzenie', 'need.fun': '😊 Zabawa', 'need.energy': '⚡ Energia',
    'pet.feed': 'Nakarm', 'pet.play': 'Zabawa', 'pet.nap': 'Drzemka', 'pet.dress': 'Przebierz', 'pet.snack': '🍽️ Czas na przekąskę! Wybierz jedzenie:', 'pet.needCoins': 'Potrzebujemy więcej monet! Pouczmy się, żeby je zdobyć! 🪙',
    'pet.stillEgg': 'Jestem jeszcze w jajku!', 'pet.wardrobe': '👗 Przebieranki: dotknij, by założyć lub zdjąć', 'pet.getMore': 'Więcej', 'pet.loveRoom': 'Ojej, ale tu fajnie!',
    'pet.looks': ['Jak wyglądam? 😎', 'Ale stylowo!', 'Czuję się wyjątkowo!'], 'pet.notSleepy': 'Nie chce mi się spać! Pobawmy się!', 'pet.greatNow': '*ziew* Teraz czuję się świetnie! ⚡',
    'pet.tooTired': 'Brak mi sił na zabawę… może drzemka? 😴', 'pet.popped': 'Hura! Przebite bańki: {n}! 🫧', 'pet.funDone': 'Ale było fajnie!', 'pet.shh': 'Ciii… zzz…',
    'pet.renameT': 'Zmień imię pupila', 'pet.napping': '{pet} ucina sobie drzemkę…', 'pet.wake': '⏰ Obudź wcześniej',
    'chat.egg': ['*wierci się* Ukończ lekcję, a się wykluję!', 'Już prawie… ucz się dalej, {n}!', '*puk puk* Czy to już?'],
    'chat.sleep': ['Zzz… zzz…', '*chrr* …liczby… zzz'],
    'chat.sleepy': ['Strasznie chce mi się spać… może drzemka?', '*ziew* Czas spać?'],
    'chat.hungry': ['Burczy mi w brzuszku! Masz przekąskę?', 'Chce mi się jeść, {n}! Coś przekąsimy?'],
    'chat.bored': ['Pobawmy się! Proszęęę!', 'Nudzi mi się… pobawimy się w bańki?'],
    'chat.happy': ['Cześć, {n}! Nauczmy się czegoś fajnego!', 'Uwielbiam się z tobą uczyć, {n}!', 'Czuję się dziś super!', 'Nauka z tobą jest najlepsza!', 'Gotowi na przygodę?'],
    'chat.ok': ['Cześć, {n}! Co robimy?', 'Pouczmy się razem!'],
    'chat.correct': ['Hura! Udało się!', 'Juhuu! 🎉', 'Ale mądrala!', 'Świetna robota!', 'Ekstra!', 'Niesamowite!', 'Moc mózgu! 🧠', 'Fantastycznie!'],
    'chat.wrong': ['Ups! Spróbuj jeszcze raz — dasz radę!', 'Prawie! Jeszcze raz!', 'Nic nie szkodzi, na błędach się uczymy!', 'Hmm, pomyśl jeszcze!'],
    'chat.reveal': ['Teraz już wiemy! Następne pójdzie lepiej!', 'Dobra próba! Nauka to ćwiczenie.'],
    'chat.fed': ['Mniam, mniam! Dziękuję!', 'Mniam! 😋', 'Pyszności!'],
    'chat.full': ['Pękam z sytości! 🎈', 'Już nie mogę, brzuszek pełny!'],
    'chat.pet': ['Hihi, łaskocze!', 'Też cię kocham! 💖', '*radosne podskoki*', 'Mrrr, cudownie!'],

    'shop.title': '✨ Przebieralnia', 'shop.tipEgg': 'Wskazówka: najpierw wykluj jajko, żeby pupil mógł przymierzać rzeczy!', 'shop.tip': 'Dotknij, żeby przymierzyć! Monety zdobywasz, ucząc się, a wyższy poziom pupila odblokowuje lepsze rzeczy.',
    'shop.hat': '🎩 Czapki', 'shop.glasses': '👓 Okulary', 'shop.neck': '🎀 Szyja', 'shop.room': '🏠 Pokoje',
    'shop.using': '✓ Wybrany', 'shop.wearing': '✓ Założone', 'shop.use': 'Wybierz', 'shop.wear': 'Załóż', 'shop.locked': '🔒 Pupil poz. {n}',
    'shop.poorT': 'Jeszcze za mało monet', 'shop.poorB': 'Potrzebujesz jeszcze: 🪙 {n}. Zagraj lekcję, żeby zdobyć więcej!', 'shop.buyT': 'Kupić: {item}?', 'shop.buyB': 'Cena: 🪙 {p}. Masz: 🪙 {c}.',
    'shop.buyBtn': 'Kup za 🪙 {p}', 'shop.notNow': 'Nie teraz', 'shop.got': '{pet} ma nową rzecz: {item}! 🎉',
    'item.party': 'Czapeczka urodzinowa', 'item.bow': 'Wielka kokarda', 'item.flower': 'Kwiatek', 'item.cap': 'Fajna czapka', 'item.beanie': 'Ciepła czapka', 'item.tophat': 'Cylinder', 'item.wizard': 'Czapka czarodzieja', 'item.crown': 'Królewska korona',
    'item.round': 'Okulary mądrali', 'item.hearts': 'Serduszkowe okulary', 'item.shades': 'Okulary słoneczne', 'item.stars': 'Gwiazdkowe okulary',
    'item.bowtie': 'Muszka', 'item.scarf': 'Szalik', 'item.necklace': 'Cukierkowe korale', 'item.medal': 'Złoty medal', 'item.cape': 'Peleryna bohatera',
    'item.meadow': 'Słoneczna łąka', 'item.beach': 'Dzień na plaży', 'item.candy': 'Cukierkowa kraina', 'item.ocean': 'Podwodny świat', 'item.space': 'Kosmos', 'item.castle': 'Magiczny zamek',
    'item.chef': 'Czapka kucharza', 'item.headphones': 'Słuchawki', 'item.pirate': 'Kapelusz pirata', 'item.astronaut': 'Kask kosmonauty',
    'item.goggles': 'Okularki do pływania', 'item.mask': 'Maska bohatera', 'item.3d': 'Okulary 3D', 'item.monocle': 'Elegancki monokl',
    'item.bandana': 'Chustka', 'item.bell': 'Dzwoneczek', 'item.tie': 'Elegancki krawat', 'item.lei': 'Girlanda z kwiatów',
    'item.backpack': 'Plecak', 'item.fairy': 'Skrzydła wróżki', 'item.butterfly': 'Skrzydła motyla', 'item.angel': 'Skrzydła anioła', 'item.jetpack': 'Plecak odrzutowy',
    'item.balloon': 'Balonik', 'item.lollipop': 'Lizak', 'item.flowers': 'Bukiet kwiatów', 'item.icecream': 'Lody', 'item.book': 'Ulubiona książka', 'item.flag': 'Chorągiewka', 'item.wand': 'Magiczna różdżka', 'item.trophy': 'Puchar',
    'item.bubbles': 'Bańki', 'item.notes': 'Muzyka', 'item.lovehearts': 'Latające serduszka', 'item.snow': 'Płatki śniegu', 'item.sparkles': 'Iskierki', 'item.rainbow': 'Tęcza',
    'item.forest': 'Zielony las', 'item.winter': 'Zimowa kraina',
    'shop.color': '🎨 Kolor', 'shop.pattern': '🐾 Wzór', 'shop.eyes': '👀 Buzia', 'shop.back': '🎒 Plecy', 'shop.hand': '🎈 W łapce', 'shop.fx': '✨ Magia',
    'studio.none': 'Nic', 'studio.trying': 'Przymierzasz: {item}', 'studio.buy': 'Kup za 🪙 {p}', 'studio.needLvl': '🔒 Odblokuje się, gdy {pet} osiągnie poziom {n}', 'studio.poor': 'Brakuje ci: 🪙 {n}',
    'studio.surprise': '🎲 Niespodzianka!', 'studio.undo': '↶ Cofnij', 'studio.photo': '📸 Zdjęcie', 'studio.photoSaved': 'Zdjęcie zapisane! 📸',
    'studio.patternColor': 'Kolor wzoru', 'studio.eyes': 'Oczy', 'studio.eyeColor': 'Kolor oczu', 'studio.cheeks': 'Policzki', 'studio.colorLocked': '🔒 Ten kolor odblokuje się na poziomie pupila {n}', 'studio.free': 'Za darmo!', 'studio.owned': 'Twoje',
    'color.pink': 'Różowy', 'color.blue': 'Niebieski', 'color.green': 'Zielony', 'color.purple': 'Fioletowy', 'color.orange': 'Pomarańczowy', 'color.yellow': 'Żółty', 'color.teal': 'Morski', 'color.red': 'Czerwony',
    'color.peach': 'Brzoskwiniowy', 'color.lime': 'Limonkowy', 'color.mint': 'Miętowy', 'color.lilac': 'Liliowy', 'color.cocoa': 'Czekoladowy', 'color.snow': 'Śnieżnobiały', 'color.midnight': 'Granatowy', 'color.gold': 'Złoty', 'color.rainbow': 'Tęczowy', 'color.galaxy': 'Galaktyczny',
    'pattern.none': 'Gładki', 'pattern.spots': 'Kropki', 'pattern.stripes': 'Paski', 'pattern.patches': 'Łaty', 'pattern.hearts': 'Serduszka', 'pattern.stars': 'Gwiazdki',
    'pcolor.auto': 'Pasujący', 'pcolor.white': 'Biały', 'pcolor.pink': 'Różowy', 'pcolor.gold': 'Złoty', 'pcolor.brown': 'Brązowy', 'pcolor.purple': 'Fioletowy',
    'eyes.round': 'Błyszczące', 'eyes.sparkle': 'Iskrzące', 'eyes.lashes': 'Z rzęsami', 'eyes.button': 'Guziczki', 'eyes.cat': 'Kocie',
    'ecolor.brown': 'Brązowe', 'ecolor.blue': 'Niebieskie', 'ecolor.green': 'Zielone', 'ecolor.purple': 'Fioletowe', 'ecolor.pink': 'Różowe', 'ecolor.gold': 'Złote',
    'cheeks.blush': 'Rumieńce', 'cheeks.hearts': 'Serduszka', 'cheeks.freckles': 'Piegi', 'cheeks.none': 'Bez',
    'pet.looksNew': ['Ojej, uwielbiam to! 💖', 'Popatrz na mnie!', 'Ale stylowo! ✨', 'Fajnie wyglądam?'],
    'food.apple': 'Jabłko', 'food.carrot': 'Marchewka', 'food.sandwich': 'Kanapka', 'food.pizza': 'Pizza', 'food.cookie': 'Ciastko', 'food.icecream': 'Lody',

    'badges.title': '🏅 Moje odznaki', 'badge.new': 'Nowa odznaka!', 'stat.badges': 'Odznaki', 'stat.lessons': 'Lekcje', 'stat.right': 'Dobre odpowiedzi', 'stat.run': 'Najlepsza passa', 'stat.dayStreak': 'Najwięcej dni z rzędu', 'stat.stars': 'Gwiazdki', 'stat.lightning': 'Rekord Błyskawicy',
    'b.first': ['Pierwsze kroki', 'Ukończ pierwszą lekcję'], 'b.hatch': ['Wyklute!', 'Wykluj swojego pupila'], 'b.perfect': ['Bezbłędnie!', 'Wszystkie odpowiedzi dobre w jednej lekcji'],
    'b.streak5': ['Gorąca passa', '5 dobrych odpowiedzi z rzędu'], 'b.streak15': ['Nie do zatrzymania', '15 dobrych odpowiedzi z rzędu'], 'b.lessons10': ['Mól książkowy', 'Ukończ 10 lekcji'],
    'b.lessons50': ['Wielki umysł', 'Ukończ 50 lekcji'], 'b.explorer': ['Odkrywca', 'Spróbuj każdej gry'], 'b.days3': ['Trzy dni z rzędu', 'Ucz się 3 dni z rzędu'],
    'b.days7': ['Tydzień nauki', 'Ucz się 7 dni z rzędu'], 'b.chef': ['Mistrz kuchni', 'Nakarm pupila 10 razy'], 'b.friend': ['Najlepsi przyjaciele', 'Pobaw się z pupilem 20 razy'],
    'b.stylist': ['Modowa gwiazda', 'Przebierz pupila'], 'b.kid': ['Rośnie!', 'Pupil zostaje Dzieciakiem'], 'b.grown': ['Całkiem dorosły', 'Pupil zostaje Dorosłym'],
    'b.legend': ['Legenda', 'Pupil staje się Legendarny'], 'b.level5': ['Poziom 5', 'Osiągnij poziom 5 w dowolnej grze'], 'b.level10': ['Najwyższy poziom', 'Osiągnij poziom 10 w dowolnej grze'],
    'b.rich': ['Skrzynia skarbów', 'Zbierz naraz 200 monet'], 'b.artist': ['Mała galeria', 'Zapisz rysunek w Pracowni'], 'b.memory': ['Pamięć słonia', 'Wygraj Memory na 3 gwiazdki'],
    'b.daily': ['Wyzwanie przyjęte', 'Ukończ wyzwanie dnia'], 'b.answers100': ['100 dobrych odpowiedzi', 'Odpowiedz dobrze 100 razy'], 'b.answers500': ['500 dobrych odpowiedzi', 'Odpowiedz dobrze 500 razy'],
    'b.curious': ['Ciekawość świata', 'Zadaj pupilowi 10 pytań'], 'b.makeover': ['Metamorfoza', 'Zmień wygląd pupila'], 'b.collector': ['Wielka kolekcja', 'Zbierz 15 rzeczy dla pupila'], 'b.quests': ['Mistrz zadań', 'Wykonaj wszystkie zadania dnia'], 'b.speedster': ['Szybki jak błysk', 'Zdobądź 15 punktów w Błyskawicy'], 'b.bilingual': ['Dwa języki', 'Ukończ lekcje po polsku i po angielsku'],

    'gate.title': 'Tylko dla dorosłych', 'gate.ask': 'Aby {reason}, odpowiedz:', 'gate.wrong': 'To nie jest dobra odpowiedź. Spróbuj ponownie.', 'gate.help': 'Poproś dorosłego o pomoc!',

    'parent.title': '👪 Strefa rodzica', 'parent.sub': '{tier} · pupil {pet} ({stage}{lvl})', 'parent.lvl': ', poziom {n}',
    'p.today': 'Dziś', 'p.min': '{n} min', 'p.streak': 'Dni z rzędu', 'p.accuracy': 'Trafność', 'p.coins': 'Monety', 'p.last7': 'Ostatnie 7 dni (minuty)', 'p.chartLabel': 'Minuty nauki w ostatnich 7 dniach: {list}',
    'p.progress': 'Postępy w grach', 'p.th': ['Gra', 'Poziom', 'Lekcje', 'Trafność', 'Czas'], 'p.progNote': 'Trafność liczy odpowiedzi za pierwszym razem. Użyj − / +, aby ręcznie zmienić poziom.',
    'p.lower': 'obniż poziom', 'p.raise': 'podnieś poziom',
    'p.insights': 'Wnioski', 'p.strengths': '💪 Mocne strony', 'p.practice': '🌱 Warto poćwiczyć', 'p.noStrengths': 'Zagraj jeszcze kilka lekcji, aby zobaczyć mocne strony.', 'p.noPractice': 'Nic się nie wyróżnia — świetna robota!',
    'p.settings': 'Ustawienia', 's.sound': ['Efekty dźwiękowe', 'Wesołe piski i dźwięki'], 's.voice': ['Głos', 'Czytanie słów i pytań na głos'],
    's.read': ['Czytaj każde pytanie na głos', 'Świetne dla początkujących czytelników'], 's.auto': ['Automatyczny poziom', 'Awans po 90%+, krok w dół poniżej 50%'],
    's.limit': 'Dzienny limit czasu', 's.used': 'Dziś wykorzystano: {n} min', 's.extra': ' (+{n} min dodatkowo)', 's.noLimit': 'Bez limitu', 's.minutes': '{n} minut', 's.add15': '+15 minut na dziś',
    's.age': ['Grupa wiekowa', 'Ustala poziomy startowe i długość lekcji'], 's.ageOpt': '{tier} ({a} lat)', 's.lang': ['Język', 'Menu, głos i treści do nauki'], 's.noTts': 'Uwaga: ta przeglądarka nie obsługuje czytania na głos.',
    'p.limitSaved': 'Zapisano limit czasu', 'p.added15': 'Dodano 15 minut na dziś', 'p.ageT': 'Zmienić grupę wiekową?', 'p.ageB': 'Czy ustawić też wszystkie gry na poziom startowy grupy „{tier}”?',
    'p.ageReset': 'Zmień i zresetuj poziomy', 'p.ageOnly': 'Tylko zmień', 'p.learners': 'Gracze i dane', 'p.addLearner': '➕ Dodaj gracza', 'p.backup': '⬇️ Kopia zapasowa', 'p.restore': '⬆️ Przywróć kopię',
    'p.delete': '🗑️ Usuń: {name}', 'p.privacy': 'LearnKit przechowuje postępy tylko na tym urządzeniu. Bez kont, reklam i śledzenia.',
    'p.deleteT': 'Usunąć gracza {name}?', 'p.deleteB': 'Wszystkie postępy, monety i pupil {pet} zostaną usunięte z tego urządzenia. Tego nie da się cofnąć.', 'p.keep': 'Zostaw', 'p.deleteForever': 'Usuń na zawsze',
    'p.removed': 'Usunięto gracza', 'p.backupDone': 'Pobrano kopię zapasową', 'p.restoreT': 'Przywrócić tę kopię?', 'p.restoreB': 'Liczba graczy w kopii: {n}. To zastąpi postępy na tym urządzeniu.', 'p.restoreBtn': 'Przywróć',
    'p.restored': 'Przywrócono kopię', 'p.badFileT': 'Hmm, ten plik nie działa', 'p.badFileB': 'Wybierz plik kopii zapasowej LearnKit (.json).',

    'break.title': 'Czas na przerwę! 🌙', 'break.text': 'Dziś tyle się nauczyliśmy, {name}! {pet} też odpoczywa. Zagrajmy znowu jutro!', 'break.ideas': 'Pomysły: przeciągnij się jak kot 🐱, napij się wody 💧 albo porysuj na kartce ✏️',

    'quest.title': '🗺️ Zadania dnia', 'quest.claim': 'Odbierz', 'quest.done': 'Gotowe ✓', 'quest.bonus': 'Wszystkie zadania zrobione — skrzynia bonusowa!', 'quest.bonusClaim': 'Otwórz 🎁', 'quest.bonusGot': 'Bonus: +{n} 🪙',
    'q.correct': 'Odpowiedz dobrze na {n} pytań', 'q.activities': 'Ukończ lekcje w {n} różnych grach', 'q.stars3': 'Zdobądź 3 gwiazdki w lekcji', 'q.feed': 'Nakarm pupila',
    'q.play': 'Pobaw się z pupilem w bańki', 'q.streak': 'Odpowiedz dobrze {n} razy z rzędu', 'q.lightning': 'Zagraj w Błyskawicę', 'q.daily': 'Ukończ wyzwanie dnia',

    'light.title': '⚡ Błyskawica', 'light.intro': 'Odpowiedz na jak najwięcej pytań w 60 sekund. Pytania z różnych gier, na twoim poziomie!', 'light.go': 'START!',
    'light.score': 'Wynik', 'light.best': 'Rekord: {n}', 'light.newBest': '🏆 Nowy rekord!', 'light.result': 'Dobre odpowiedzi w 60 sekund: {n}!', 'light.leaveT': 'Przerwać Błyskawicę?', 'light.leaveB': 'Ta runda nie zostanie zapisana.',

    'topic.addition': 'dodawanie', 'topic.subtraction': 'odejmowanie', 'topic.multiplication': 'mnożenie', 'topic.division': 'dzielenie', 'topic.comparing': 'porównywanie liczb',
    'topic.missing': 'brakujące liczby', 'topic.mixed': 'nawiasy', 'topic.counting': 'liczenie', 'topic.groups': 'równe grupy', 'topic.compare_count': 'o ile więcej',
    'topic.len': 'słowa z {n} liter', 'topic.firstletter': 'pierwsze litery', 'topic.case': 'wielkie i małe litery', 'topic.missingletter': 'brakujące litery', 'topic.rhyme': 'rymy',
    'topic.opposite': 'przeciwieństwa', 'topic.synonym': 'synonimy', 'topic.vowel': 'samogłoski', 'topic.plural': 'liczba mnoga', 'topic.abc': 'kolejność alfabetyczna', 'topic.shapepattern': 'wzory z obrazków',
    'topic.numberpattern': 'ciągi liczb', 'topic.time': 'odczytywanie godzin', 'topic.colors': 'kolory', 'topic.shapes': 'kształty', 'topic.sides': 'boki i wierzchołki', 'topic.mixing': 'mieszanie kolorów',
    'topic.solids': 'bryły', 'topic.trivia1': 'wiedza o świecie', 'topic.trivia2': 'zwierzęta i kosmos', 'topic.trivia3': 'nauka i świat',
  };

  const DICTS = { en: EN, pl: PL };
  const I = {
    lang: 'en',
    langs: [['en', '🇬🇧', 'English'], ['pl', '🇵🇱', 'Polski']],
    speechLang: () => (I.lang === 'pl' ? 'pl-PL' : 'en-US'),
    set(lang) {
      I.lang = DICTS[lang] ? lang : 'en';
      if (root.document) { document.documentElement.lang = I.lang; }
    },
    has: (key) => key in (DICTS[I.lang] || EN) || key in EN,
    raw(key) { const d = DICTS[I.lang] || EN; return key in d ? d[key] : key in EN ? EN[key] : key; },
    t(key, vars) {
      const v = I.raw(key);
      if (typeof v === 'function') return v(vars || {});
      if (Array.isArray(v)) return v;
      if (typeof v !== 'string') return String(v);
      return vars ? v.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m)) : v;
    },
    /** Random line from an array entry, with {placeholders} filled. */
    pick(key, vars) {
      const arr = I.raw(key);
      const s = Array.isArray(arr) ? arr[Math.floor(Math.random() * arr.length)] : String(arr);
      return vars ? s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m)) : s;
    },
    topic(id) {
      const m = /^len(\d+)$/.exec(id);
      if (m) return I.t('topic.len', { n: m[1] });
      return I.has('topic.' + id) ? I.t('topic.' + id) : id;
    },
    plural: pl,
    detect() {
      try { return /^pl\b/i.test((root.navigator && (navigator.language || '')) || '') ? 'pl' : 'en'; } catch (e) { return 'en'; }
    },
    _dicts: DICTS,
  };
  LK.i18n = I;
  LK.t = I.t;
  if (typeof module !== 'undefined' && module.exports) module.exports = I;
})(typeof window !== 'undefined' ? window : globalThis);
