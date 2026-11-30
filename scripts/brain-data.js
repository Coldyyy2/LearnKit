// Training data for Buddy Brain's intent classifier (English + Polish).
// Templates are expanded with random fillers and "kid typing" noise: no Polish letters, typos, no punctuation.
// Used by scripts/train-brain.js. Not shipped to the browser.
'use strict';
const C = require('../js/content.js');
const KB = require('../js/brain-kb.js');
const { strip, mulberry32 } = require('../js/brain-core.js');

const T = {
  greet: {
    en: ['hi', 'hello', 'hey', 'hi there', 'hello {pet}', 'hey buddy', 'good morning', 'good afternoon', 'good evening', 'hiya', 'yo', 'howdy', 'hi friend', 'hello there buddy', 'morning', 'hey {pet}', 'hi {pet} its me', 'hello hello', 'hey there friend', 'heyyy'],
    pl: ['cześć', 'hej', 'siema', 'dzień dobry', 'witaj', 'hej {pet}', 'cześć kolego', 'hejka', 'elo', 'dobry wieczór', 'cześć przyjacielu', 'hej hej', 'siemka', 'halo', 'cześć {pet}', 'witam', 'czesc to ja', 'hejo', 'dzień dobry {pet}', 'heja'],
  },
  howareyou: {
    en: ['how are you', 'how are you doing', 'how do you feel', 'are you ok', "how's it going", "what's up", 'are you happy', 'how was your day', 'do you feel good today', 'how are you today {pet}', 'are you feeling ok', 'you good', 'how is your day going', 'are you sad', 'how do you feel today'],
    pl: ['jak się masz', 'co słychać', 'jak się czujesz', 'wszystko w porządku', 'co tam', 'jak leci', 'jesteś szczęśliwy', 'jak minął ci dzień', 'dobrze się czujesz', 'jak się dziś masz {pet}', 'co u ciebie', 'jak tam', 'wszystko ok', 'jesteś smutny', 'jak ci mija dzień', 'wszystko dobrze u ciebie', 'dobrze się masz', 'czy wszystko u ciebie w porządku'],
  },
  whoareyou: {
    en: ['what is your name', 'who are you', "what's your name", 'what are you', 'are you a robot', 'are you real', 'are you an ai', 'are you a computer', 'what kind of animal are you', 'how old are you', 'where do you live', 'are you alive', 'who made you', 'tell me about yourself', 'are you a person', 'do you have a name', 'what can i call you', 'are you a boy or a girl', 'when is your birthday', 'what are you called', 'tell me your name', 'how old are you buddy'],
    pl: ['jak masz na imię', 'kim jesteś', 'jak się nazywasz', 'czym jesteś', 'jesteś robotem', 'jesteś prawdziwy', 'jesteś sztuczną inteligencją', 'ile masz lat', 'gdzie mieszkasz', 'kto cię zrobił', 'jakim jesteś zwierzątkiem', 'czy żyjesz', 'opowiedz mi o sobie', 'jesteś człowiekiem', 'masz imię', 'jak mam do ciebie mówić', 'jesteś chłopcem czy dziewczynką', 'kiedy masz urodziny', 'jesteś komputerem'],
  },
  thanks: {
    en: ['thanks', 'thank you', 'thank you so much', 'thanks buddy', 'thx', 'ty', 'cheers', 'thank you for helping', 'that helped', 'thanks a lot', 'thank you {pet}', 'thanks for the help', 'great thanks', 'awesome thank you', 'tyvm', 'thanx', 'thnx', 'thanks so much'],
    pl: ['dzięki', 'dziękuję', 'dziękuję bardzo', 'wielkie dzięki', 'dzięki kolego', 'dziękować', 'dzięks', 'dziękuję za pomoc', 'pomogłeś mi dziękuję', 'dzięki {pet}', 'super dzięki', 'dzięki wielkie', 'bardzo dziękuję', 'dziekuje'],
  },
  bye: {
    en: ['bye', 'goodbye', 'see you', 'see you later', 'good night', 'i have to go', 'bye bye', 'see ya', 'gotta go', 'talk later', 'bye {pet}', 'see you tomorrow', 'i am going now', 'night night', 'goodnight buddy'],
    pl: ['pa', 'do widzenia', 'na razie', 'dobranoc', 'muszę iść', 'papa', 'do zobaczenia', 'narka', 'muszę lecieć', 'do jutra', 'pa pa', 'pa {pet}', 'idę już', 'trzymaj się', 'do usłyszenia'],
  },
  help: {
    en: ['help', 'help me', 'what can you do', 'what can i ask you', 'how does this work', 'what do you know', 'i need help', 'can you help me', 'what should i ask', 'show me what you can do', 'what are you good at', 'what can we do', 'how do i use you', 'what questions can i ask', 'menu'],
    pl: ['pomocy', 'pomóż mi', 'co potrafisz', 'o co mogę cię zapytać', 'jak to działa', 'co umiesz', 'potrzebuję pomocy', 'możesz mi pomóc', 'o co mam zapytać', 'pokaż co potrafisz', 'w czym jesteś dobry', 'co możemy robić', 'jak cię używać', 'jakie pytania mogę zadać', 'menu'],
  },
  joke: {
    en: ['tell me a joke', 'joke', 'say something funny', 'make me laugh', 'do you know a joke', 'tell me a riddle', 'riddle', 'i want a joke', 'funny joke please', 'know any jokes', 'tell me something funny', 'give me a riddle', 'jokes', 'tell a joke', 'can you tell me a funny joke', 'i want to laugh', 'tell me a knock knock joke', 'a riddle please'],
    pl: ['opowiedz kawał', 'powiedz żart', 'żart', 'rozśmiesz mnie', 'znasz jakiś dowcip', 'opowiedz zagadkę', 'zagadka', 'chcę żart', 'powiedz coś śmiesznego', 'dowcip', 'kawał', 'daj mi zagadkę', 'opowiedz żart', 'powiedz kawał', 'chcę się pośmiać', 'zadaj mi zagadkę', 'znasz jakieś żarty', 'opowiedz coś zabawnego'],
  },
  quiz: {
    en: ['quiz me', 'test me', 'ask me a question', "let's practice", 'give me a question', 'quiz me on {subject}', 'can you quiz me', 'i want to practice {subject}', 'ask me something', 'practice {subject}', 'test my {subject}', "let's do a quiz", 'give me a math problem', 'give me a puzzle', 'ask me a {subject} question', 'can you test me on {subject}', 'i want a quiz', 'lets learn {subject}', 'give me a hard question', 'challenge me'],
    pl: ['przepytaj mnie', 'sprawdź mnie', 'zadaj mi pytanie', 'poćwiczmy', 'daj mi pytanie', 'przepytaj mnie z {przedmiotGen}', 'zrób mi quiz', 'chcę poćwiczyć {przedmiotAcc}', 'zapytaj mnie o coś', 'ćwiczmy {przedmiotAcc}', 'sprawdź moją wiedzę', 'zróbmy quiz', 'daj mi zadanie z matematyki', 'daj mi pytanie z {przedmiotGen}', 'zadaj mi pytanie z {przedmiotGen}', 'chcę quiz', 'pouczmy się {przedmiotGen}', 'daj mi trudne pytanie', 'rzuć mi wyzwanie', 'quiz z {przedmiotGen}'],
  },
  spell: {
    en: ['how do you spell {word}', 'spell {word}', 'how is {word} spelled', 'how to spell {word}', 'can you spell {word}', 'what letters are in {word}', 'how do i write {word}', 'spell the word {word}', 'is {word} spelled right', "what's the spelling of {word}", 'how do you write the word {word}', 'spelling of {word}', 'help me spell {word}', 'how do i spell {word}'],
    pl: ['jak się pisze {slowo}', 'jak napisać {slowo}', 'przeliteruj {slowo}', 'jak się pisze słowo {slowo}', 'jakie litery ma {slowo}', 'jak poprawnie napisać {slowo}', 'jak zapisać {slowo}', 'literuj {slowo}', 'pisownia {slowo}', 'jak się pisze wyraz {slowo}', 'pomóż mi napisać {slowo}', 'jak się literuje {slowo}', 'napisz {slowo}', 'czy {slowo} pisze się przez ó'],
  },
  rhyme: {
    en: ['what rhymes with {word}', 'rhyme with {word}', 'words that rhyme with {word}', 'give me a rhyme for {word}', 'does anything rhyme with {word}', 'find a rhyme for {word}', 'rhymes for {word}', 'what word rhymes with {word}', 'a rhyme for {word}', 'tell me words that rhyme with {word}'],
    pl: ['co się rymuje z {slowo}', 'rym do {slowo}', 'słowa które rymują się z {slowo}', 'podaj rym do słowa {slowo}', 'jaki jest rym do {slowo}', 'wymyśl rym do {slowo}', 'rymy do {slowo}', 'rymuje się z {slowo}', 'co rymuje się ze słowem {slowo}', 'znajdź rym do {slowo}'],
  },
  opposite: {
    en: ['what is the opposite of {word}', 'opposite of {word}', "what's the opposite of {word}", 'the opposite word for {word}', 'antonym of {word}', 'opposite {word}', 'what word is the opposite of {word}', 'tell me the opposite of {word}', 'whats the opposite of {word}'],
    pl: ['jakie jest przeciwieństwo słowa {slowo}', 'przeciwieństwo {slowo}', 'odwrotność {slowo}', 'przeciwny do {slowo}', 'co jest przeciwieństwem {slowo}', 'antonim {slowo}', 'przeciwieństwo słowa {slowo}', 'podaj przeciwieństwo {slowo}', 'co jest odwrotnością {slowo}'],
  },
  synonym: {
    en: ['another word for {word}', 'what means the same as {word}', 'synonym for {word}', 'a different word for {word}', 'word that means {word}', 'same as {word}', 'what is another word for {word}', 'give me another word for {word}', 'synonym of {word}'],
    pl: ['inne słowo na {slowo}', 'co znaczy to samo co {slowo}', 'synonim {slowo}', 'synonim słowa {slowo}', 'słowo o tym samym znaczeniu co {slowo}', 'inaczej {slowo}', 'jak inaczej powiedzieć {slowo}', 'podaj synonim do {slowo}', 'inny wyraz na {slowo}'],
  },
  fact: {
    en: ['tell me about {about}', 'what is {aboutS}', 'what are {about}', 'facts about {about}', 'tell me a fact about {about}', 'i want to learn about {about}', 'do you know about {about}', 'how big is {aboutS}', 'where do {about} live', 'what do {about} eat', 'fun fact', 'tell me a fun fact', 'teach me something', 'tell me something cool', 'why is the sky blue', 'how many legs does {animalA} have', 'is the sun a star', 'what is the biggest animal', 'what is the fastest animal', 'who was the first person on the moon', 'how far away is the moon', 'why do {about} have stripes', 'can {about} swim', 'teach me about {about}', '{about}', 'what is {aboutS} made of', 'how hot is the sun', 'how do {about} sleep', 'explain {about}', 'tell me more about {about}', 'i love {about}', 'are {about} dangerous', 'what is the biggest planet'],
    pl: ['opowiedz mi o {loc}', 'co to jest {nom}', 'czym jest {nom}', 'ciekawostki o {loc}', 'powiedz mi coś o {loc}', 'chcę się dowiedzieć o {loc}', 'wiesz coś o {loc}', 'jak duży jest {nom}', 'gdzie żyją {plnom}', 'co jedzą {plnom}', 'ciekawostka', 'powiedz mi ciekawostkę', 'naucz mnie czegoś', 'powiedz coś ciekawego', 'dlaczego niebo jest niebieskie', 'ile nóg ma {nom}', 'czy słońce to gwiazda', 'jakie jest największe zwierzę', 'jakie jest najszybsze zwierzę', 'kto pierwszy stanął na księżycu', 'jak daleko jest księżyc', 'opowiedz o {loc}', '{nom}', 'z czego zbudowany jest {nom}', 'jak gorące jest słońce', 'jak śpią {plnom}', 'wytłumacz mi {nom}', 'powiedz mi więcej o {loc}', 'lubię {plnom}', 'czy {plnom} są groźne', 'jaka jest największa planeta', 'co wiesz o {loc}', 'dlaczego {plnom} mają paski', 'dlaczego {plnom} są takie duże', 'jak długo żyją {plnom}', 'czy {plnom} umieją pływać', 'jak szybko biegają {plnom}'],
  },
  time: {
    en: ['what time is it', "what's the time", 'tell me the time', 'time please', 'what time is it now', 'do you know the time', 'current time', 'what hour is it', 'can you tell me the time', 'is it late', 'whats the time now'],
    pl: ['która godzina', 'która jest godzina', 'jaka jest godzina', 'powiedz która godzina', 'która teraz godzina', 'podaj godzinę', 'czy wiesz która godzina', 'ile jest teraz godzin', 'jest już późno', 'która godzina teraz', 'godzina'],
  },
  date: {
    en: ['what day is it', 'what day is today', "what's the date", "what is today's date", 'what month is it', 'what year is it', 'is it the weekend', 'what day is tomorrow', 'what was yesterday', 'is today monday', 'what is the date today', 'which month is it', 'what month is it now', 'which day is it', 'is it friday', 'what day of the week is it', 'which year are we in', 'what season are we in', 'is it {day} today', 'is today {day}', 'is tomorrow {day}', 'was yesterday {day}'],
    pl: ['jaki jest dzień', 'jaki dziś dzień', 'który jest dzisiaj', 'jaka jest data', 'jaki mamy miesiąc', 'który mamy rok', 'czy jest weekend', 'jaki jutro dzień', 'jaki był wczoraj dzień', 'czy dziś jest poniedziałek', 'jaka jest dzisiaj data', 'czy dzisiaj jest {dzien}', 'czy dziś jest {dzien}', 'czy jutro będzie {dzien}', 'czy wczoraj był {dzien}'],
  },
  count: {
    en: ['count to {n}', 'count to {n} please', 'can you count to {n}', 'count by {m}s', 'count by {m} to {n}', 'count backwards from {n}', 'count down from {n}', 'count from {m} to {n}', 'skip count by {m}', "let's count", 'count with me', 'count by {m}s to {n}', 'how do you count to {n}', 'count up to {n}'],
    pl: ['policz do {n}', 'umiesz policzyć do {n}', 'licz co {m}', 'policz co {m} do {n}', 'odliczaj od {n}', 'policz od tyłu od {n}', 'licz od {m} do {n}', 'policz do {n} proszę', 'liczmy razem', 'odliczanie od {n}', 'policz ze mną', 'licz co {m} do {n}', 'jak liczyć do {n}', 'policz wstecz od {n}'],
  },
  table: {
    en: ['times table of {n}', 'the {n} times table', 'show me the {n} times table', 'multiplication table for {n}', '{n} times table', 'what is the {n} times table', 'teach me the {n} times table', 'say the {n} times table', 'times tables for {n}', 'multiplication table {n}'],
    pl: ['tabliczka mnożenia przez {n}', 'tabliczka mnożenia {n}', 'pokaż tabliczkę mnożenia przez {n}', 'mnożenie przez {n}', 'tabliczka na {n}', 'naucz mnie mnożenia przez {n}', 'powiedz tabliczkę mnożenia przez {n}', 'tabliczka mnożenia do {n}', 'pokaż mnożenie przez {n}', 'tabliczka przez {n}'],
  },
  numfact: {
    en: ['is {n} even', 'is {n} odd', 'is {n} a prime number', 'is {n} prime', 'what comes after {n}', 'what comes before {n}', 'what is half of {n}', 'double {n}', 'what is double {n}', 'what number is after {n}', 'is {n} even or odd', 'what is the next number after {n}', 'half of {n}', 'is {n} bigger than {m}', 'which is bigger {n} or {m}', 'which number is smaller {n} or {m}', 'is {n} more than {m}', 'what number comes before {n}'],
    pl: ['czy {n} jest parzysta', 'czy {n} to liczba parzysta', 'czy {n} jest nieparzysta', 'czy {n} jest liczbą pierwszą', 'co jest po {n}', 'jaka liczba jest po {n}', 'co jest przed {n}', 'ile to połowa z {n}', 'połowa {n}', 'podwój {n}', 'ile to podwojone {n}', 'jaka liczba jest następna po {n}', 'czy {n} jest większe od {m}', 'co jest większe {n} czy {m}', 'która liczba jest mniejsza {n} czy {m}', 'czy {n} to więcej niż {m}', 'jaka liczba jest przed {n}', 'czy {n} jest parzyste czy nieparzyste'],
  },
  wp_add: {
    en: ['{name} has {n} {things} and gets {m} more how many {things} now', 'there are {n} {things} and {m} more come how many altogether', 'i had {n} {things} and found {m} more', 'if i have {n} {things} and my mom gives me {m} how many do i have', 'how many in total {n} {things} and {m} {things}', '{n} birds are in a tree and {m} more fly in how many birds are there', '{name} picked {n} {things} and then {m} more how many did {name} pick', 'what do you get if you put {n} {things} and {m} {things} together', '{n} {things} in one box and {m} in another how many in all', 'i got {n} {things} for my birthday and {m} more from grandma', '{name} read {n} pages on monday and {m} pages on tuesday how many pages', '{name} walked {n} steps and then {m} steps', 'we sold {n} cupcakes in the morning and {m} in the afternoon', '{name} had {n} {things}, then got {m} more', 'how many {things} altogether if there are {n} and {m}', '{n} kids are playing and {m} more join them how many kids are playing'],
    pl: ['{imie} ma {n} {rzeczy} i dostaje jeszcze {m} ile ma teraz', 'na drzewie siedzi {n} ptaków przyleciało jeszcze {m} ile jest razem', 'miałem {n} {rzeczy} i znalazłem jeszcze {m}', 'miałam {n} {rzeczy} i mama dała mi {m} ile mam teraz', 'ile razem {n} {rzeczy} i {m} {rzeczy}', '{imie} zebrał {n} {rzeczy} a potem jeszcze {m} ile zebrał razem', 'w jednym pudełku jest {n} {rzeczy} a w drugim {m} ile jest razem', 'na urodziny dostałam {n} {rzeczy} i {m} od babci', '{imie} miała {n} {rzeczy} i dostała {m}', 'ile jest wszystkich {rzeczy} jeśli jest {n} i {m}', '{n} dzieci się bawi i dołącza jeszcze {m} ile dzieci się bawi', 'kupiłem {n} {rzeczy} i jeszcze {m} ile kupiłem', '{imie} przeczytała w poniedziałek {n} stron a we wtorek {m} ile razem', 'rano sprzedaliśmy {n} babeczek a po południu {m} ile razem', '{imie} zrobił {n} kroków a potem jeszcze {m}'],
  },
  wp_sub: {
    en: ['i had {n} {things} and ate {m} how many are left', 'there were {n} birds and {m} flew away how many are left', '{name} had {n} {things} and gave {m} to a friend how many left', '{name} has {n} {things} and loses {m}', 'how many are left if you have {n} and take away {m}', '{name} has {n} {things} and {name2} has {m} how many more does {name} have', 'i had {n} {things} and {m} broke', '{n} {things} on the table, {m} fell off', 'mom baked {n} cookies and we ate {m} how many are left', 'there are {n} kids and {m} go home how many stay', '{name} spent {m} of {n} coins how many are left', 'how many fewer is {m} than {n}', '{n} balloons and {m} popped how many are left', 'there were {n} ducks on the pond and {m} swam away how many are still on the pond', '{n} frogs sat on a log and {m} jumped into the water how many are on the log now', '{n} children were at the party and {m} went home'],
    pl: ['miałam {n} cukierków i zjadłam {m} ile zostało', 'było {n} ptaków i {m} odleciało ile zostało', '{imie} miał {n} {rzeczy} i dał koledze {m} ile mu zostało', '{imie} ma {n} {rzeczy} i zgubiła {m}', 'ile zostanie jeśli masz {n} i zabierzesz {m}', '{imie} ma {n} {rzeczy} a {imie2} ma {m} o ile więcej ma {imie}', 'miałem {n} {rzeczy} i {m} się zepsuło', 'na stole było {n} {rzeczy} i {m} spadło', 'mama upiekła {n} ciastek i zjedliśmy {m} ile zostało', 'było {n} dzieci i {m} poszło do domu ile zostało', '{imie} wydał {m} z {n} złotych ile mu zostało', 'o ile mniej jest {m} niż {n}', 'było {n} balonów i {m} pękło ile zostało', 'na stawie było {n} kaczek i {m} odpłynęło ile zostało na stawie', 'na pniu siedziało {n} żab i {m} wskoczyło do wody ile żab zostało', 'na przyjęciu było {n} dzieci i {m} poszło do domu'],
  },
  wp_mul: {
    en: ['there are {n} bags with {m} {things} in each how many {things} in all', '{n} groups of {m} {things}', '{n} boxes each have {m} {things} how many {things} altogether', 'each of {n} kids has {m} {things} how many {things} is that', 'there are {n} rows of {m} chairs how many chairs', '{name} buys {n} packs of {m} {things}', '{n} spiders have {m} legs each how many legs', 'a pizza has {m} slices how many slices are in {n} pizzas', 'each plate has {m} {things} and there are {n} plates', '{n} cars with {m} wheels each how many wheels', 'if one bag has {m} {things} how many in {n} bags', '{n} teams with {m} players each how many players'],
    pl: ['jest {n} torebek a w każdej {m} {rzeczy} ile jest razem', '{n} grup po {m} {rzeczy}', '{n} pudełek a w każdym {m} kredek ile jest kredek', 'każde z {n} dzieci ma {m} {rzeczy} ile to razem', 'jest {n} rzędów po {m} krzeseł ile jest krzeseł', '{imie} kupuje {n} paczek po {m} {rzeczy}', '{n} pająków ma po {m} nóg ile jest nóg', 'pizza ma {m} kawałków ile kawałków jest w {n} pizzach', 'na każdym talerzu są {m} {rzeczy} a talerzy jest {n}', '{n} samochodów po {m} koła ile jest kół', 'jeśli w jednej torbie jest {m} {rzeczy} to ile jest w {n} torbach', '{n} drużyn po {m} zawodników ile jest zawodników'],
  },
  wp_div: {
    en: ['share {n} {things} equally between {m} friends', '{n} {things} shared by {m} kids how many does each get', 'put {n} {things} into groups of {m} how many groups', 'split {n} {things} between {m} people', '{n} cookies for {m} kids how many each', 'divide {n} {things} among {m} friends', '{name} has {n} {things} and wants to give the same number to {m} friends', 'if {m} kids share {n} {things} equally how many does each kid get', '{n} {things} in bags of {m} how many bags', 'how many teams of {m} can you make from {n} kids', 'we have {n} {things} for {m} people how many each', '{n} children sit at tables of {m} how many tables', 'we have {n} {things} and {m} boxes how many {things} go in each box', '{n} kids make teams of {m} how many teams are there', '{n} {things} put into {m} equal piles how many in each pile', 'how many {things} does each friend get if {m} friends share {n}'],
    pl: ['podziel {n} {rzeczy} po równo między {m} kolegów', '{n} {rzeczy} dla {m} dzieci po ile dostanie każde', 'ułóż {n} {rzeczy} w grupy po {m} ile będzie grup', 'rozdziel {n} {rzeczy} między {m} osoby', '{n} ciastek dla {m} dzieci po ile każde', '{imie} ma {n} {rzeczy} i chce dać każdemu z {m} kolegów tyle samo', 'jeśli {m} dzieci dzieli się {n} {rzeczy} po równo to ile dostanie każde', '{n} {rzeczy} w paczkach po {m} ile będzie paczek', 'ile drużyn po {m} można zrobić z {n} dzieci', 'mamy {n} {rzeczy} dla {m} osób po ile dla każdego', '{n} dzieci siedzi przy stolikach po {m} ile jest stolików', 'po ile dostanie każdy jeśli {n} {rzeczy} dzielimy na {m}', 'mamy {n} {rzeczy} i {m} pudełek ile {rzeczy} włożymy do każdego pudełka', '{n} dzieci w drużynach po {m} ile jest drużyn', 'ułóż {n} {rzeczy} w {m} równych kupkach ile w każdej', '{n} uczniów w grupach po {m} ile jest grup', 'ile {rzeczy} będzie w każdym pudełku jeśli mamy {n} {rzeczy} i {m} pudełek', 'ile będzie w każdej grupie jeśli {n} dzielimy na {m} grup', 'mamy {n} {rzeczy} i {m} talerzy ile będzie na każdym talerzu'],
  },
  howto: {
    en: ['how do i add', 'how do you multiply', 'explain division', 'how do i subtract big numbers', 'teach me how to multiply', 'what is multiplication', 'how does division work', 'what does times mean', 'how do you divide', 'help me with subtraction', 'explain adding', 'how do fractions work', 'what is a fraction', 'what is subtraction', 'how do i do take away', 'what does divide mean', 'teach me adding', 'explain times tables', 'how do i add big numbers', 'what is plus'],
    pl: ['jak się dodaje', 'jak mnożyć', 'wytłumacz dzielenie', 'jak odejmować duże liczby', 'naucz mnie mnożyć', 'co to jest mnożenie', 'jak działa dzielenie', 'co znaczy razy', 'jak się dzieli', 'pomóż mi z odejmowaniem', 'wytłumacz dodawanie', 'jak działają ułamki', 'co to jest ułamek', 'co to jest odejmowanie', 'jak się odejmuje', 'co znaczy dzielić', 'naucz mnie dodawać', 'wytłumacz tabliczkę mnożenia', 'jak dodawać duże liczby', 'co to znaczy plus'],
  },
  feel_sad: {
    en: ['i am sad', 'i feel sad', "i'm sad today", 'i want to cry', 'i feel bad', "i'm unhappy", "i'm lonely", 'nobody plays with me', 'i miss my mom', "i'm upset", 'i had a bad day', 'my friend was mean to me', 'i am crying', 'i feel down', 'i lost my toy and i am sad', 'my friends dont want to play with me', 'nobody wants to be my friend', 'my best friend is mad at me and i feel sad', 'kids left me out of the game'],
    pl: ['jestem smutny', 'jestem smutna', 'smutno mi', 'chce mi się płakać', 'źle się czuję', 'jest mi przykro', 'czuję się samotny', 'nikt się ze mną nie bawi', 'tęsknię za mamą', 'jestem przygnębiony', 'miałem zły dzień', 'koleżanka była dla mnie niemiła', 'płaczę', 'jest mi źle', 'zgubiłam zabawkę i jest mi smutno', 'koledzy nie chcą się ze mną bawić', 'nikt nie chce być moim przyjacielem', 'przyjaciółka się na mnie obraziła i jest mi smutno', 'dzieci nie przyjęły mnie do zabawy'],
  },
  feel_bored: {
    en: ["i'm bored", 'i am bored', 'this is boring', 'i have nothing to do', 'what should i do', 'bored', 'so boring', "i'm so bored", 'nothing to do', 'what can i do now'],
    pl: ['nudzi mi się', 'jestem znudzony', 'to jest nudne', 'nie mam co robić', 'co mam robić', 'nuda', 'strasznie nudno', 'ale nuda', 'nie wiem co robić', 'co mogę teraz zrobić'],
  },
  feel_angry: {
    en: ["i'm angry", 'i am mad', 'i feel angry', "i'm so mad", 'i am furious', 'i want to scream', "i'm really angry at my brother", 'that makes me so angry', 'i am grumpy', 'i want to hit something'],
    pl: ['jestem zły', 'jestem zła', 'jestem wściekły', 'złoszczę się', 'denerwuję się', 'chce mi się krzyczeć', 'jestem bardzo zły na brata', 'to mnie wkurza', 'jestem naburmuszony', 'chcę coś uderzyć'],
  },
  feel_scared: {
    en: ["i'm scared", 'i am afraid', "i'm scared of the dark", 'i had a nightmare', 'i feel scared', "i'm worried", 'i am nervous about my test', 'i am afraid of spiders', 'there is a storm and i am scared', "i'm nervous", 'i had a scary dream', 'i dreamed about a monster', 'there is a monster under my bed', 'i am scared of the thunder'],
    pl: ['boję się', 'jestem przestraszony', 'boję się ciemności', 'miałem koszmar', 'miałam zły sen', 'martwię się', 'stresuję się sprawdzianem', 'boję się pająków', 'jest burza i się boję', 'denerwuję się przed klasówką', 'śnił mi się potwór', 'miałam straszny koszmar', 'pod łóżkiem jest potwór', 'boję się grzmotów', 'trochę się boję', 'trochę się denerwuję', 'bardzo się stresuję', 'mam tremę przed występem'],
  },
  feel_tired: {
    en: ["i'm tired", 'i am sleepy', 'i want to sleep', "i'm so tired", 'i need a break', "i'm exhausted", 'my brain is tired', 'i want to rest'],
    pl: ['jestem zmęczony', 'jestem zmęczona', 'chce mi się spać', 'jestem śpiący', 'potrzebuję przerwy', 'padam z nóg', 'mój mózg jest zmęczony', 'chcę odpocząć', 'chcę iść do łóżka', 'chce mi się bardzo spać', 'idę już spać bo jestem zmęczony'],
  },
  feel_hard: {
    en: ['this is too hard', "i can't do it", "i don't understand", 'i give up', "i'm stuck", 'math is hard', 'i keep getting it wrong', "i'm not smart", "i'm bad at math", "it's too difficult", 'i hate math', "i'm stupid", 'i always make mistakes', "i can't spell", "i'm not good at reading", 'i am bad at spelling', 'i will never get it'],
    pl: ['to za trudne', 'nie umiem tego', 'nie rozumiem', 'poddaję się', 'utknąłem', 'matematyka jest trudna', 'ciągle się mylę', 'nie jestem mądry', 'jestem słaby z matematyki', 'to jest za ciężkie', 'nie lubię matmy', 'jestem głupi', 'zawsze robię błędy', 'nie umiem pisać', 'jestem kiepski z czytania', 'jestem słaby z pisania', 'nigdy tego nie zrozumiem', 'jestem słaba z matmy'],
  },
  feel_happy: {
    en: ["i'm happy", 'i am so happy', 'i did it', 'i got all the answers right', 'i feel great', 'today is a good day', 'yay', "i'm excited", 'i learned something new', 'i got a good grade', 'i won', 'i love learning', 'i got full marks', 'i got everything right on my test', 'i scored 100 percent', 'i feel amazing', 'i feel fantastic today', 'best day ever', 'i got {n} out of {n}', 'i feel happy', 'i feel super', 'i feel really good', 'i feel good today'],
    pl: ['jestem szczęśliwy', 'jestem szczęśliwa', 'udało mi się', 'wszystko dobrze odpowiedziałem', 'czuję się świetnie', 'dziś jest dobry dzień', 'hura', 'jestem podekscytowany', 'nauczyłem się czegoś nowego', 'dostałem piątkę', 'wygrałam', 'uwielbiam się uczyć', 'dostałem szóstkę', 'mam wszystko dobrze na sprawdzianie', 'czuję się wspaniale', 'najlepszy dzień w życiu', 'jestem z siebie dumny'],
  },
  kind: {
    en: ['you are cool', "you're awesome", 'i love you', 'you are my best friend', 'good job', 'you are smart', "you're funny", 'i like you', 'you are the best', 'you are cute', 'well done buddy', 'you are so clever', 'great answer'],
    pl: ['jesteś fajny', 'jesteś super', 'kocham cię', 'jesteś moim najlepszym przyjacielem', 'dobra robota', 'jesteś mądry', 'jesteś zabawny', 'lubię cię', 'jesteś najlepszy', 'jesteś słodki', 'brawo kolego', 'jesteś bardzo sprytny', 'świetna odpowiedź', 'jesteś fajna', 'jesteś mądra'],
  },
  rude: {
    en: ['you are stupid', "you're dumb", 'shut up', 'i hate you', 'you are ugly', "you're boring", 'go away', 'you are useless', "you're a bad buddy", 'idiot', 'you suck', 'dumb robot'],
    pl: ['jesteś głupi', 'zamknij się', 'nienawidzę cię', 'jesteś brzydki', 'jesteś nudny', 'idź sobie', 'jesteś bezużyteczny', 'jesteś beznadziejny', 'głupek', 'idiota', 'głupi robot', 'spadaj'],
  },
  play: {
    en: ["let's play", 'i want to play a game', 'can we play', 'play a game with me', 'what games can we play', "let's play something", 'i want to play', 'play with me', 'can we play bubbles'],
    pl: ['pobawmy się', 'chcę zagrać w grę', 'możemy się pobawić', 'zagraj ze mną', 'w co możemy zagrać', 'zagrajmy w coś', 'chcę się bawić', 'pobaw się ze mną', 'zagrajmy w bańki'],
  },
  petneeds: {
    en: ['are you hungry', 'do you want food', 'are you tired', 'are you sleepy', 'what do you like to eat', "what's your favorite food", 'do you need anything', 'what do you want', 'do you want a snack', 'what is your favourite colour', 'do you like pizza'],
    pl: ['jesteś głodny', 'chcesz jeść', 'jesteś zmęczony', 'chce ci się spać', 'co lubisz jeść', 'jakie jest twoje ulubione jedzenie', 'potrzebujesz czegoś', 'czego chcesz', 'chcesz przekąskę', 'jaki jest twój ulubiony kolor', 'lubisz pizzę'],
  },
  safety: {
    en: ['someone is hurting me', 'my dad hits me', 'someone hit me', 'i want to hurt myself', 'i want to die', 'a kid at school bullies me', "i'm being bullied", "someone touched me and i didn't like it", "i don't feel safe at home", 'nobody loves me', 'i want to run away', 'a stranger asked me to come with him', 'kids at school are mean and hit me', 'someone is following me'],
    pl: ['ktoś mnie krzywdzi', 'tata mnie bije', 'ktoś mnie uderzył', 'chcę zrobić sobie krzywdę', 'chcę umrzeć', 'kolega w szkole mi dokucza', 'ktoś się nade mną znęca', 'ktoś mnie dotknął i mi się to nie podobało', 'nie czuję się bezpiecznie w domu', 'nikt mnie nie kocha', 'chcę uciec z domu', 'obcy pan kazał mi iść z nim', 'dzieci w szkole mnie biją', 'ktoś mnie śledzi'],
  },
  other: {
    en: ["what's the weather in london", 'who won the game', 'buy me a phone', 'play music', 'turn on the tv', 'what is bitcoin', 'call my mom', 'order a pizza', 'open youtube', 'how do i get to the park', 'blah blah', 'lol', 'hmm', 'what is the password', 'search google', 'download minecraft', 'drive the car', 'show me a video', 'what is the stock market', 'send a message to my friend', 'how much does a car cost', 'who is the president', 'is it going to rain tomorrow', 'what is the weather today', 'play my favorite song', 'put on some music', 'sing me a song', 'who won the match yesterday', 'what is the football score', 'whats the weather'],
    pl: ['jaka jest pogoda w krakowie', 'kto wygrał mecz', 'kup mi telefon', 'włącz muzykę', 'włącz telewizor', 'zadzwoń do mamy', 'zamów pizzę', 'otwórz youtube', 'jak dojść do parku', 'bla bla', 'xd', 'hmm', 'jakie jest hasło', 'wyszukaj w google', 'pobierz minecrafta', 'prowadź samochód', 'pokaż mi film', 'co to jest giełda', 'wyślij wiadomość do kolegi', 'ile kosztuje samochód', 'kto jest prezydentem', 'czy jutro będzie padać', 'jaka jest dzisiaj pogoda', 'puść moją ulubioną muzykę', 'włącz jakąś piosenkę', 'zaśpiewaj piosenkę', 'kto wczoraj wygrał', 'jaki był wynik meczu'],
  },
};

// ---------------- slot fillers ----------------
const PETS = ['Sparky', 'Biscuit', 'Pip', 'Mochi', 'buddy', 'Luna', 'Pączek', 'Iskierka'];
const NAMES = { en: ['Tom', 'Mia', 'Leo', 'Ava', 'Sam', 'Zoe', 'Max', 'Lily', 'Ben', 'Emma'], pl: ['Ola', 'Kuba', 'Zosia', 'Antek', 'Maja', 'Staś', 'Lena', 'Franek'] };
const THINGS = ['apples', 'candies', 'stickers', 'toys', 'cookies', 'balloons', 'cars', 'books', 'pencils', 'flowers', 'marbles', 'crayons', 'cupcakes', 'shells', 'stamps', 'fish'];
const RZECZY = ['jabłek', 'cukierków', 'naklejek', 'zabawek', 'ciastek', 'balonów', 'samochodzików', 'książek', 'kredek', 'kwiatków', 'kulek', 'babeczek', 'muszelek', 'jabłka', 'cukierki', 'naklejki', 'kredki', 'ciastka'];
const SUBJ_EN = ['math', 'maths', 'times tables', 'spelling', 'words', 'telling time', 'the clock', 'shapes', 'colors', 'patterns', 'counting', 'science', 'animals', 'space', 'adding', 'rhymes'];
const SUBJ_PL_GEN = ['matematyki', 'liczenia', 'tabliczki mnożenia', 'ortografii', 'słówek', 'zegara', 'kształtów', 'kolorów', 'przyrody', 'kosmosu', 'dodawania', 'rymów'];
const SUBJ_PL_ACC = ['matematykę', 'liczenie', 'tabliczkę mnożenia', 'ortografię', 'zegar', 'kształty', 'kolory', 'dodawanie', 'rymy', 'odejmowanie'];
const ABOUT_EN = ['elephants', 'cats', 'dogs', 'sharks', 'the sun', 'the moon', 'mars', 'jupiter', 'saturn', 'planets', 'stars', 'volcanoes', 'rainbows', 'rain', 'snow', 'the ocean', 'trees', 'plants', 'gravity', 'magnets', 'water', 'the heart', 'the brain', 'bones', 'teeth', 'eyes', 'poland', 'continents', 'fractions', 'astronauts', 'dinosaurs', 'penguins', 'spiders', 'bees', 'butterflies', 'frogs', 'snakes', 'turtles', 'owls', 'foxes', 'lions', 'tigers', 'giraffes', 'zebras', 'dolphins', 'whales', 'octopuses', 'monkeys', 'kangaroos', 'horses', 'cows', 'bats', 'crocodiles', 'birds', 'rabbits', 'hedgehogs', 'ants', 'space'];
const ABOUT_S_EN = ['an elephant', 'a volcano', 'a planet', 'the sun', 'gravity', 'a fraction', 'a magnet', 'a rainbow', 'a shark', 'a star', 'the moon', 'a dinosaur', 'a penguin', 'a whale', 'the earth', 'photosynthesis', 'a spider', 'an octopus', 'the heart', 'a skeleton', 'jupiter', 'mars'];
const ANIMAL_A_EN = ['a spider', 'a dog', 'an ant', 'an octopus', 'a bird', 'a cat', 'a horse', 'a snake', 'a bee', 'a frog'];
const PL_TOPICS = [ // [nom, loc, plnom]
  ['słoń', 'słoniach', 'słonie'], ['kot', 'kotach', 'koty'], ['pies', 'psach', 'psy'], ['rekin', 'rekinach', 'rekiny'], ['pingwin', 'pingwinach', 'pingwiny'], ['pająk', 'pająkach', 'pająki'],
  ['pszczoła', 'pszczołach', 'pszczoły'], ['motyl', 'motylach', 'motyle'], ['żaba', 'żabach', 'żaby'], ['wąż', 'wężach', 'węże'], ['żółw', 'żółwiach', 'żółwie'], ['sowa', 'sowach', 'sowy'],
  ['lis', 'lisach', 'lisy'], ['lew', 'lwach', 'lwy'], ['tygrys', 'tygrysach', 'tygrysy'], ['żyrafa', 'żyrafach', 'żyrafy'], ['zebra', 'zebrach', 'zebry'], ['delfin', 'delfinach', 'delfiny'],
  ['wieloryb', 'wielorybach', 'wieloryby'], ['ośmiornica', 'ośmiornicach', 'ośmiornice'], ['małpa', 'małpach', 'małpy'], ['kangur', 'kangurach', 'kangury'], ['koń', 'koniach', 'konie'],
  ['krowa', 'krowach', 'krowy'], ['nietoperz', 'nietoperzach', 'nietoperze'], ['krokodyl', 'krokodylach', 'krokodyle'], ['dinozaur', 'dinozaurach', 'dinozaury'], ['mrówka', 'mrówkach', 'mrówki'],
  ['niedźwiedź', 'niedźwiedziach', 'niedźwiedzie'], ['panda', 'pandach', 'pandy'], ['królik', 'królikach', 'króliki'], ['jeż', 'jeżach', 'jeże'], ['ryba', 'rybach', 'ryby'], ['ptak', 'ptakach', 'ptaki'],
  ['wulkan', 'wulkanach', 'wulkany'], ['planeta', 'planetach', 'planety'], ['gwiazda', 'gwiazdach', 'gwiazdy'], ['magnes', 'magnesach', 'magnesy'], ['drzewo', 'drzewach', 'drzewa'],
  ['roślina', 'roślinach', 'rośliny'], ['ułamek', 'ułamkach', 'ułamki'], ['kontynent', 'kontynentach', 'kontynenty'], ['astronauta', 'astronautach', 'astronauci'],
  ['Słońce', 'Słońcu', 'gwiazdy'], ['Księżyc', 'Księżycu', 'planety'], ['Ziemia', 'Ziemi', 'planety'], ['Mars', 'Marsie', 'planety'], ['Jowisz', 'Jowiszu', 'planety'], ['tęcza', 'tęczy', 'tęcze'],
  ['deszcz', 'deszczu', 'chmury'], ['śnieg', 'śniegu', 'płatki śniegu'], ['ocean', 'oceanie', 'oceany'], ['grawitacja', 'grawitacji', 'magnesy'], ['woda', 'wodzie', 'rzeki'], ['serce', 'sercu', 'serca'],
  ['mózg', 'mózgu', 'kości'], ['szkielet', 'kościach', 'kości'], ['ząb', 'zębach', 'zęby'], ['oko', 'oczach', 'oczy'], ['Polska', 'Polsce', 'miasta'], ['kosmos', 'kosmosie', 'gwiazdy'],
];

function vocab(lang) {
  const L = C._data.P(lang);
  const set = new Set();
  Object.values(L.WORDS).forEach((b) => b.forEach(([w]) => set.add(w)));
  KB.VOCAB[lang].forEach((w) => set.add(w.toLowerCase()));
  KB.RHYMES[lang].flat().forEach((w) => set.add(w));
  L.OPPOSITES.flat().concat(L.SYNONYMS.flat()).forEach((w) => set.add(w));
  return [...set];
}

function generate(opts) {
  opts = Object.assign({ perIntent: 160, seed: 7 }, opts);
  const rng = mulberry32(opts.seed);
  const pick = (a) => a[Math.floor(rng() * a.length)];
  const words = { en: vocab('en'), pl: vocab('pl') };
  const numWord = { en: ['two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'twelve', 'twenty'], pl: ['dwa', 'trzy', 'cztery', 'pięć', 'sześć', 'siedem', 'osiem', 'dziewięć', 'dziesięć', 'dwanaście', 'dwadzieścia'] };
  const num = (lang) => (rng() < 0.2 ? pick(numWord[lang]) : String(2 + Math.floor(rng() * (rng() < 0.7 ? 20 : 98))));
  const typo = (w) => {
    if (w.length < 4) return w;
    const i = 1 + Math.floor(rng() * (w.length - 2));
    const r = rng();
    if (r < 0.34) return w.slice(0, i) + w.slice(i + 1);
    if (r < 0.67) return w.slice(0, i) + w[i + 1] + w[i] + w.slice(i + 2);
    return w.slice(0, i) + w[i] + w.slice(i);
  };
  function fill(tpl, lang) {
    const pl = PL_TOPICS[Math.floor(rng() * PL_TOPICS.length)];
    const n1 = pick(NAMES[lang]);
    let n2 = pick(NAMES[lang]); if (n2 === n1) n2 = NAMES[lang][(NAMES[lang].indexOf(n1) + 1) % NAMES[lang].length];
    return tpl
      .replace(/\{pet\}/g, () => pick(PETS)).replace(/\{name2\}/g, n2).replace(/\{name\}/g, n1).replace(/\{imie2\}/g, n2).replace(/\{imie\}/g, n1)
      .replace(/\{things\}/g, () => pick(THINGS)).replace(/\{rzeczy\}/g, () => pick(RZECZY))
      .replace(/\{n\}/g, () => num(lang)).replace(/\{m\}/g, () => num(lang))
      .replace(/\{word\}/g, () => pick(words.en)).replace(/\{slowo\}/g, () => pick(words.pl))
      .replace(/\{subject\}/g, () => pick(SUBJ_EN)).replace(/\{przedmiotGen\}/g, () => pick(SUBJ_PL_GEN)).replace(/\{przedmiotAcc\}/g, () => pick(SUBJ_PL_ACC))
      .replace(/\{aboutS\}/g, () => pick(ABOUT_S_EN)).replace(/\{about\}/g, () => pick(ABOUT_EN)).replace(/\{animalA\}/g, () => pick(ANIMAL_A_EN))
      .replace(/\{day\}/g, () => pick(['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']))
      .replace(/\{dzien\}/g, () => pick(['poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota', 'niedziela']))
      .replace(/\{nom\}/g, pl[0]).replace(/\{loc\}/g, pl[1]).replace(/\{plnom\}/g, pl[2]);
  }
  const PRE = { en: ['hey ', 'please ', 'buddy ', 'um ', 'ok so ', 'hi '], pl: ['hej ', 'proszę ', 'ej ', 'no to ', 'cześć '] };
  const POST = { en: [' please', ' pls', ' now', ' buddy'], pl: [' proszę', ' plis', ' teraz'] };
  function shorthand(s) {
    return s.replace(/\byou\b/g, () => (rng() < 0.5 ? 'u' : 'you')).replace(/\bare\b/g, () => (rng() < 0.5 ? 'r' : 'are'))
      .replace(/\b(your|you're|youre)\b/g, () => (rng() < 0.5 ? 'ur' : 'your')).replace(/\bplease\b/g, () => (rng() < 0.4 ? 'pls' : 'please'));
  }
  const MASH = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm', 'poiuytrewq', 'lkjhgfdsa'];
  function noisy(s, lang, intent) {
    if (lang === 'en' && rng() < 0.18) s = shorthand(s);
    if (rng() < 0.08 && ['greet', 'bye', 'thanks', 'feel_bored', 'feel_happy', 'joke', 'kind'].includes(intent)) s = s.replace(/(\p{L})$/u, (m) => m.repeat(2 + Math.floor(rng() * 2)));
    if (rng() < 0.15 && !['greet', 'bye', 'thanks'].includes(intent)) s = pick(PRE[lang]) + s;
    if (rng() < 0.12 && !['greet', 'bye'].includes(intent)) s += pick(POST[lang]);
    if (lang === 'pl' && rng() < 0.4) s = strip(s);
    if (rng() < 0.12) { const w = s.split(' '); const i = Math.floor(rng() * w.length); w[i] = typo(w[i]); s = w.join(' '); }
    if (rng() < 0.3) s = s.charAt(0).toUpperCase() + s.slice(1);
    const r = rng();
    if (r < 0.25) s += '?'; else if (r < 0.35) s += '!'; else if (r < 0.42) s += '.';
    return s;
  }
  const data = [];
  for (const [intent, byLang] of Object.entries(T)) {
    for (const lang of ['en', 'pl']) {
      const tpls = byLang[lang];
      let extra = [];
      if (intent === 'fact') extra = C._data.P(lang).TRIVIA.map((t) => t[2].toLowerCase());
      const all = tpls.concat(extra);
      const count = Math.max(opts.perIntent, Math.min(700, all.length * 11));
      for (let i = 0; i < count; i++) {
        let s;
        if (intent === 'other' && rng() < 0.15) {
          const row = MASH[Math.floor(rng() * MASH.length)];
          const a = Math.floor(rng() * 4), len = 4 + Math.floor(rng() * 6);
          s = row.slice(a, a + len) + (rng() < 0.4 ? ' ' + row.slice(0, 3 + Math.floor(rng() * 4)) : '');
        } else if (intent === 'other' && rng() < 0.3) {
          const len = 1 + Math.floor(rng() * 3);
          s = Array.from({ length: len }, () => Array.from({ length: 3 + Math.floor(rng() * 6) }, () => 'qwertyuiopasdfghjklzxcvbnm'[Math.floor(rng() * 26)]).join('')).join(' ');
        } else s = fill(pick(all), lang);
        data.push({ text: noisy(s, lang, intent), intent, lang });
      }
    }
  }
  return data;
}

module.exports = { TEMPLATES: T, generate, INTENTS: Object.keys(T), vocab };
