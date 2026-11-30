/* LearnKit – Buddy Brain knowledge base (curated, kid-safe, English + Polish).
 * Every fact here was written by hand for children aged 4–10. The brain never invents facts:
 * it only answers from this file, the quiz bank and its math/word skills.
 * Keywords: 'word' = exact match, 'word*' = prefix match. Polish keywords keep diacritics;
 * a child typing without diacritics still matches. */
(function (root) {
  'use strict';

  const TOPICS = [
    // ---------------- animals ----------------
    { id: 'cat', e: '🐱', c: 'animal', k: ['cat', 'kitten', 'kitty', 'kot', 'koty', 'kota', 'kotem', 'kotek', 'kotka', 'kotki', 'kotku', 'kocie', 'kotów', 'kotach', 'kociak*'],
      en: ['Cats are curious pets that love naps — they can sleep 12 to 16 hours a day!', "A cat's whiskers help it feel its way in the dark.", 'Cats purr when they feel happy and cozy.'],
      pl: ['Koty to ciekawskie zwierzaki, które uwielbiają drzemki — potrafią spać od 12 do 16 godzin dziennie!', 'Wąsy pomagają kotu wyczuwać drogę w ciemności.', 'Koty mruczą, gdy czują się szczęśliwe i bezpieczne.'] },
    { id: 'dog', e: '🐶', c: 'animal', k: ['dog', 'puppy', 'puppies', 'doggy', 'pies', 'psy', 'psa', 'psem', 'psie', 'psów', 'psach', 'piesek', 'pieska', 'pieski', 'szczeniak*'],
      en: ['Dogs have an amazing sense of smell — many times better than ours!', 'Dogs wag their tails to show how they feel.', 'A baby dog is called a puppy.'],
      pl: ['Psy mają niesamowity węch — wiele razy lepszy niż ludzie!', 'Psy machają ogonem, żeby pokazać, co czują.', 'Mały pies to szczeniak.'] },
    { id: 'elephant', e: '🐘', c: 'animal', k: ['elephant', 'słoń', 'słonie', 'słonia', 'słoni*', 'słoniątk*'],
      en: ['Elephants are the biggest animals that live on land.', 'They use their long trunk to drink, smell and pick things up — like a hand!', 'African elephants flap their huge ears to cool down.'],
      pl: ['Słonie to największe zwierzęta żyjące na lądzie.', 'Trąbą piją, wąchają i podnoszą rzeczy — jak ręką!', 'Słonie afrykańskie machają wielkimi uszami, żeby się ochłodzić.'] },
    { id: 'lion', e: '🦁', c: 'animal', k: ['lion', 'lioness', 'lew', 'lwy', 'lwa', 'lwem', 'lwie', 'lwów', 'lwach', 'lwica*', 'lwiątk*'],
      en: ['Lions live in family groups called prides.', "A lion's roar can be heard up to 8 kilometres away!", 'Lionesses do most of the hunting.'],
      pl: ['Lwy żyją w rodzinnych grupach — stadach.', 'Ryk lwa słychać nawet z 8 kilometrów!', 'Na polowania chodzą głównie lwice.'] },
    { id: 'tiger', e: '🐯', c: 'animal', k: ['tiger', 'tygrys*'],
      en: ['Tigers are the biggest cats in the world.', 'Every tiger has its own pattern of stripes — no two are the same!', 'Unlike most cats, tigers love to swim.'],
      pl: ['Tygrysy to największe koty na świecie.', 'Każdy tygrys ma własny wzór pasków — nie ma dwóch takich samych!', 'W przeciwieństwie do większości kotów tygrysy lubią pływać.'] },
    { id: 'giraffe', e: '🦒', c: 'animal', k: ['giraffe', 'żyraf*'],
      en: ['Giraffes are the tallest animals in the world.', "A giraffe's tongue can be up to 50 centimetres long!", 'Giraffes need very little sleep.'],
      pl: ['Żyrafy to najwyższe zwierzęta na świecie.', 'Język żyrafy może mieć nawet 50 centymetrów!', 'Żyrafy potrzebują bardzo mało snu.'] },
    { id: 'zebra', e: '🦓', c: 'animal', k: ['zebra', 'zebr*'],
      en: ['Every zebra has its own special stripe pattern.', 'Zebras live in herds on the African grasslands.'],
      pl: ['Każda zebra ma swój własny, niepowtarzalny wzór pasków.', 'Zebry żyją w stadach na afrykańskich sawannach.'] },
    { id: 'penguin', e: '🐧', c: 'animal', k: ['penguin', 'pingwin*'],
      en: ["Penguins can't fly, but they are super swimmers.", 'Most penguins live in the southern half of the Earth, like Antarctica.', 'Emperor penguin dads keep the egg warm on their feet!'],
      pl: ['Pingwiny nie latają, ale świetnie pływają.', 'Większość pingwinów żyje na południowej półkuli Ziemi, na przykład na Antarktydzie.', 'Tata pingwina cesarskiego ogrzewa jajo na swoich stopach!'] },
    { id: 'dolphin', e: '🐬', c: 'animal', k: ['dolphin', 'delfin*'],
      en: ['Dolphins are mammals, so they breathe air through a blowhole on their head.', 'Dolphins talk to each other with clicks and whistles.', 'They are very clever and love to play.'],
      pl: ['Delfiny to ssaki — oddychają powietrzem przez otwór na czubku głowy.', 'Delfiny porozumiewają się kliknięciami i gwizdami.', 'Są bardzo mądre i uwielbiają się bawić.'] },
    { id: 'whale', e: '🐋', c: 'animal', k: ['whale', 'wieloryb*', 'płetwal*', 'humbak*'],
      en: ['The blue whale is the biggest animal that has ever lived.', 'Whales are mammals and breathe air.', 'Humpback whales sing long songs.'],
      pl: ['Płetwal błękitny to największe zwierzę, jakie kiedykolwiek żyło.', 'Wieloryby to ssaki i oddychają powietrzem.', 'Humbaki śpiewają długie pieśni.'] },
    { id: 'shark', e: '🦈', c: 'animal', k: ['shark', 'rekin*'],
      en: ['Sharks have been around since before the dinosaurs!', 'Some sharks grow thousands of new teeth during their lives.', 'Sharks are fish.'],
      pl: ['Rekiny pływały w morzach, zanim pojawiły się dinozaury!', 'Niektóre rekiny przez całe życie wymieniają tysiące zębów.', 'Rekiny to ryby.'] },
    { id: 'octopus', e: '🐙', c: 'animal', k: ['octopus', 'octopuses', 'ośmiornic*'],
      en: ['An octopus has eight arms and three hearts!', 'Octopuses can change colour to hide.', 'They are very clever — some can even open jars.'],
      pl: ['Ośmiornica ma osiem ramion i trzy serca!', 'Ośmiornice potrafią zmieniać kolor, żeby się ukryć.', 'Są bardzo sprytne — niektóre umieją nawet otworzyć słoik.'] },
    { id: 'spider', e: '🕷️', c: 'animal', k: ['spider', 'pająk*', 'pająk', 'pająki'],
      en: ['Spiders have eight legs, so they are not insects.', 'Spiders spin webs from silk to catch food.', 'Most spiders have eight eyes.'],
      pl: ['Pająki mają osiem nóg, więc nie są owadami.', 'Pająki tkają sieci z jedwabiu, żeby łapać jedzenie.', 'Większość pająków ma osiem oczu.'] },
    { id: 'bee', e: '🐝', c: 'animal', k: ['bee', 'bumblebee', 'pszczoł*', 'pszczół', 'pszczółk*'],
      en: ['Bees make honey from the nectar of flowers.', 'Bees help plants grow by carrying pollen from flower to flower.', 'Bees dance to tell other bees where the flowers are!'],
      pl: ['Pszczoły robią miód z nektaru kwiatów.', 'Pszczoły pomagają roślinom, przenosząc pyłek z kwiatka na kwiatek.', 'Pszczoły tańczą, żeby pokazać innym pszczołom, gdzie są kwiaty!'] },
    { id: 'butterfly', e: '🦋', c: 'animal', k: ['butterfly', 'butterflies', 'caterpillar', 'motyl*', 'gąsienic*'],
      en: ['Butterflies start life as caterpillars.', 'A caterpillar makes a chrysalis and changes into a butterfly.', 'Butterflies taste with their feet!'],
      pl: ['Motyle zaczynają życie jako gąsienice.', 'Gąsienica tworzy poczwarkę i zmienia się w motyla.', 'Motyle czują smak stopami!'] },
    { id: 'ant', e: '🐜', c: 'animal', k: ['ant', 'mrówk*', 'mrówek'],
      en: ['Ants are super strong — they can carry things much heavier than themselves.', 'Ants live together in big groups called colonies.', 'Every colony has a queen ant.'],
      pl: ['Mrówki są bardzo silne — potrafią nieść rzeczy dużo cięższe od siebie.', 'Mrówki żyją razem w dużych grupach zwanych koloniami.', 'Każda kolonia ma swoją królową.'] },
    { id: 'frog', e: '🐸', c: 'animal', k: ['frog', 'tadpole', 'żaba', 'żaby', 'żabie', 'żabę', 'żabą', 'żabach', 'żabka', 'żabki', 'żabek', 'kijank*'],
      en: ['Frogs start life as tadpoles that live in water.', 'Frogs can breathe through their skin.', 'Some frogs can jump 20 times their own body length!'],
      pl: ['Żaby zaczynają życie jako kijanki w wodzie.', 'Żaby potrafią oddychać przez skórę.', 'Niektóre żaby skaczą na odległość 20 razy większą niż długość ich ciała!'] },
    { id: 'snake', e: '🐍', c: 'animal', k: ['snake', 'wąż', 'węże', 'węża', 'wężem', 'węży', 'wężach', 'wężyk*'],
      en: ['Snakes have no legs — they move by wiggling their bodies.', 'Snakes smell with their tongues!', 'They shed their skin as they grow.'],
      pl: ['Węże nie mają nóg — poruszają się, wijąc ciałem.', 'Węże wąchają językiem!', 'Gdy rosną, zrzucają skórę.'] },
    { id: 'turtle', e: '🐢', c: 'animal', k: ['turtle', 'tortoise', 'żółw*'],
      en: ['Turtles carry their home on their back — their shell!', 'Some tortoises can live more than 100 years.'],
      pl: ['Żółwie noszą swój dom na plecach — to ich skorupa!', 'Niektóre żółwie żyją ponad 100 lat.'] },
    { id: 'owl', e: '🦉', c: 'animal', k: ['owl', 'sowa', 'sowy', 'sowie', 'sowę', 'sową', 'sów', 'sowach', 'sówk*'],
      en: ['Owls can turn their heads very far — about three-quarters of a circle!', 'Owls hunt at night and fly almost silently.'],
      pl: ['Sowy potrafią obrócić głowę bardzo daleko — prawie o trzy czwarte koła!', 'Sowy polują nocą i latają prawie bezszelestnie.'] },
    { id: 'bear', e: '🐻', c: 'animal', k: ['bear', 'niedźwied*', 'niedźwiadek', 'niedźwiadk*'],
      en: ['Many bears sleep through the winter in a den — it is called hibernation.', 'Bears love honey, berries and fish.', 'A baby bear is called a cub.'],
      pl: ['Wiele niedźwiedzi przesypia zimę w gawrze — to sen zimowy.', 'Niedźwiedzie uwielbiają miód, jagody i ryby.', 'Mały niedźwiedź to niedźwiadek.'] },
    { id: 'panda', e: '🐼', c: 'animal', k: ['panda', 'pand*'],
      en: ['Giant pandas munch bamboo for many hours every day!', 'Pandas live in the mountains of China.'],
      pl: ['Pandy wielkie jedzą bambus przez wiele godzin każdego dnia!', 'Pandy żyją w górach Chin.'] },
    { id: 'monkey', e: '🐵', c: 'animal', k: ['monkey', 'małp*'],
      en: ['Monkeys are clever and climb with their hands, feet and sometimes their tails.', 'Many monkeys live in rainforests.'],
      pl: ['Małpy są sprytne i wspinają się za pomocą rąk, stóp, a czasem ogonów.', 'Wiele małp żyje w lasach deszczowych.'] },
    { id: 'kangaroo', e: '🦘', c: 'animal', k: ['kangaroo', 'joey', 'kangur*'],
      en: ['Kangaroos live in Australia and hop on their strong back legs.', "A baby kangaroo, called a joey, lives in its mum's pouch."],
      pl: ['Kangury żyją w Australii i skaczą na silnych tylnych łapach.', 'Małe kangura mieszka w torbie u mamy.'] },
    { id: 'horse', e: '🐴', c: 'animal', k: ['horse', 'pony', 'foal', 'koń', 'konie', 'konia', 'koniem', 'koniu', 'koni', 'koniach', 'konik*', 'źrebię', 'źrebak*'],
      en: ['Horses can sleep standing up!', 'A baby horse is called a foal.'],
      pl: ['Konie potrafią spać na stojąco!', 'Małe konia to źrebię.'] },
    { id: 'cow', e: '🐮', c: 'animal', k: ['cow', 'calf', 'krow*', 'krówk*', 'cielę', 'cielak*'],
      en: ['Cows give us milk.', "A cow's stomach has four parts to help it digest grass."],
      pl: ['Krowy dają nam mleko.', 'Żołądek krowy ma cztery części, które pomagają trawić trawę.'] },
    { id: 'chicken', e: '🐔', c: 'animal', k: ['chicken', 'hen', 'rooster', 'chick', 'kura', 'kury', 'kurą', 'kurę', 'kurze', 'kur', 'kurach', 'kurczak*', 'kogut*', 'kurczątk*'],
      en: ['Hens lay eggs.', 'Chickens are distant relatives of the dinosaurs!'],
      pl: ['Kury znoszą jajka.', 'Kury są dalekimi krewnymi dinozaurów!'] },
    { id: 'fish', e: '🐟', c: 'animal', k: ['fish', 'fishes', 'goldfish', 'ryb*'],
      en: ['Fish breathe underwater using gills.', 'Most fish are covered in scales.'],
      pl: ['Ryby oddychają pod wodą za pomocą skrzeli.', 'Większość ryb jest pokryta łuskami.'] },
    { id: 'dinosaur', e: '🦕', c: 'animal', k: ['dinosaur', 'dino', 'dinos', 'trex', 't-rex', 'rex', 'dinozaur*', 'tyranozaur*'],
      en: ['Dinosaurs lived millions of years ago — long before people.', 'We learn about dinosaurs from fossils.', 'Birds are living relatives of the dinosaurs!'],
      pl: ['Dinozaury żyły miliony lat temu — długo przed ludźmi.', 'O dinozaurach dowiadujemy się dzięki skamieniałościom.', 'Ptaki to żyjący krewni dinozaurów!'] },
    { id: 'bat', e: '🦇', c: 'animal', k: ['bat', 'nietoperz*'],
      en: ['Bats are the only mammals that can really fly.', 'Many bats find food in the dark using echoes — it is called echolocation.'],
      pl: ['Nietoperze to jedyne ssaki, które naprawdę latają.', 'Wiele nietoperzy szuka jedzenia w ciemności za pomocą echa — to echolokacja.'] },
    { id: 'crocodile', e: '🐊', c: 'animal', k: ['crocodile', 'alligator', 'krokodyl*', 'aligator*'],
      en: ['Crocodiles are reptiles that have lived on Earth for a very long time.', 'They can hold their breath underwater for a long time.'],
      pl: ['Krokodyle to gady, które żyją na Ziemi od bardzo dawna.', 'Potrafią długo wstrzymywać oddech pod wodą.'] },
    { id: 'bird', e: '🐦', c: 'animal', k: ['bird', 'ptak*', 'ptasz*'],
      en: ['Birds have feathers and wings, and they lay eggs.', "Not all birds can fly — penguins and ostriches can't."],
      pl: ['Ptaki mają pióra i skrzydła, i znoszą jajka.', 'Nie wszystkie ptaki latają — pingwiny i strusie nie potrafią.'] },
    { id: 'rabbit', e: '🐰', c: 'animal', k: ['rabbit', 'bunny', 'bunnies', 'królik*', 'króliczek', 'króliczk*'],
      en: ["Rabbits' teeth never stop growing, so they chew a lot!", 'Rabbits can see almost all the way around them.'],
      pl: ['Zęby królików rosną przez całe życie, dlatego króliki dużo gryzą!', 'Króliki widzą prawie dookoła siebie.'] },
    { id: 'fox', e: '🦊', c: 'animal', k: ['fox', 'foxes', 'lis', 'lisy', 'lisa', 'lisem', 'lisie', 'lisów', 'lisach', 'lisek', 'liska', 'liski'],
      en: ['Foxes have bushy tails that keep them warm.', 'Foxes can hear tiny sounds, like a mouse under the snow!'],
      pl: ['Lisy mają puszyste ogony, które je ogrzewają.', 'Lisy słyszą cichutkie dźwięki — nawet mysz pod śniegiem!'] },
    { id: 'hedgehog', e: '🦔', c: 'animal', k: ['hedgehog', 'jeż', 'jeże', 'jeża', 'jeżem', 'jeży', 'jeżach'],
      en: ['Hedgehogs are covered in spines and roll into a ball to stay safe.', 'They sleep through the winter.'],
      pl: ['Jeże mają kolce i zwijają się w kulkę, żeby się chronić.', 'Zimą zapadają w sen zimowy.'] },
    // ---------------- space ----------------
    { id: 'sun', e: '☀️', c: 'space', k: ['sun', 'słońce', 'słońca', 'słońcu', 'słońcem'],
      en: ['The Sun is a star — the closest star to Earth.', 'The Sun is so big that about a million Earths could fit inside it!', 'Never look straight at the Sun — it can hurt your eyes.'],
      pl: ['Słońce to gwiazda — ta najbliższa Ziemi.', 'Słońce jest tak wielkie, że zmieściłoby się w nim około miliona Ziem!', 'Nigdy nie patrz prosto w Słońce — to może uszkodzić oczy.'] },
    { id: 'moon', e: '🌙', c: 'space', k: ['moon', 'księżyc*'],
      en: ['The Moon goes around the Earth about once a month.', 'The Moon has no light of its own — it shines because sunlight bounces off it.', 'The first person to walk on the Moon was Neil Armstrong, in 1969.'],
      pl: ['Księżyc okrąża Ziemię mniej więcej raz w miesiącu.', 'Księżyc nie świeci sam — odbija światło Słońca.', 'Pierwszym człowiekiem, który stanął na Księżycu, był Neil Armstrong w 1969 roku.'] },
    { id: 'earth', e: '🌍', c: 'space', k: ['earth', 'ziemia', 'ziemi', 'ziemię', 'ziemią'],
      en: ['Earth is the only planet we know that has life.', 'About 70% of Earth is covered by water.', 'Earth goes around the Sun once a year.'],
      pl: ['Ziemia to jedyna znana nam planeta, na której jest życie.', 'Około 70% powierzchni Ziemi pokrywa woda.', 'Ziemia okrąża Słońce raz na rok.'] },
    { id: 'mars', e: '🔴', c: 'space', k: ['mars', 'marsa', 'marsie', 'marsem'],
      en: ['Mars is called the Red Planet because of its rusty, red dust.', 'Mars has the tallest volcano in the solar system, called Olympus Mons.'],
      pl: ['Mars nazywamy Czerwoną Planetą, bo pokrywa go rdzawy, czerwony pył.', 'Na Marsie jest najwyższy wulkan w Układzie Słonecznym — Olympus Mons.'] },
    { id: 'jupiter', e: '🪐', c: 'space', k: ['jupiter', 'jowisz*'],
      en: ['Jupiter is the biggest planet in our solar system.', 'Jupiter has a giant storm called the Great Red Spot.'],
      pl: ['Jowisz to największa planeta w Układzie Słonecznym.', 'Na Jowiszu szaleje ogromna burza zwana Wielką Czerwoną Plamą.'] },
    { id: 'saturn', e: '🪐', c: 'space', k: ['saturn*'],
      en: ['Saturn has beautiful rings made of ice and rock.', 'Saturn is so light that it could float in a giant bathtub!'],
      pl: ['Saturn ma piękne pierścienie z lodu i skał.', 'Saturn jest tak lekki, że unosiłby się w ogromnej wannie z wodą!'] },
    { id: 'planets', e: '🌌', c: 'space', k: ['planet', 'solar system', 'planet*', 'układ słoneczny', 'układzie słonecznym'],
      en: ['There are 8 planets: Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus and Neptune.', 'Mercury is closest to the Sun and Neptune is farthest away.', 'Jupiter is the biggest planet and Mercury is the smallest.'],
      pl: ['Jest 8 planet: Merkury, Wenus, Ziemia, Mars, Jowisz, Saturn, Uran i Neptun.', 'Merkury jest najbliżej Słońca, a Neptun najdalej.', 'Jowisz to największa planeta, a Merkury najmniejsza.'] },
    { id: 'stars', e: '⭐', c: 'space', k: ['star', 'gwiazd*'],
      en: ['Stars are giant balls of hot, glowing gas.', 'The Sun is a star too!', 'Stars look tiny because they are very, very far away.'],
      pl: ['Gwiazdy to ogromne kule gorącego, świecącego gazu.', 'Słońce też jest gwiazdą!', 'Gwiazdy wyglądają na malutkie, bo są bardzo, bardzo daleko.'] },
    { id: 'astronaut', e: '🧑‍🚀', c: 'space', k: ['astronaut', 'space', 'astronaut*', 'astronauc*', 'kosmonaut*', 'kosmonauc*', 'kosmos', 'kosmosie', 'kosmosu'],
      en: ['Astronauts are people who travel into space.', 'In space, astronauts float — so they sleep in sleeping bags tied to the wall!'],
      pl: ['Astronauci to ludzie, którzy podróżują w kosmos.', 'W kosmosie astronauci unoszą się w powietrzu, dlatego śpią w śpiworach przypiętych do ściany!'] },
    // ---------------- nature ----------------
    { id: 'rainbow', e: '🌈', c: 'nature', k: ['rainbow', 'tęcz*'],
      en: ['A rainbow appears when sunlight shines through raindrops.', 'The colours of the rainbow are red, orange, yellow, green, blue, indigo and violet.'],
      pl: ['Tęcza pojawia się, gdy światło słońca przechodzi przez krople deszczu.', 'Kolory tęczy to: czerwony, pomarańczowy, żółty, zielony, niebieski, indygo i fioletowy.'] },
    { id: 'rain', e: '🌧️', c: 'nature', k: ['rain', 'cloud', 'water cycle', 'deszcz*', 'chmur*'],
      en: ['Rain comes from clouds: tiny water drops join together until they are heavy enough to fall.', 'Water goes round and round — it evaporates, makes clouds and falls as rain. That is the water cycle!'],
      pl: ['Deszcz pada z chmur: malutkie kropelki łączą się, aż są tak ciężkie, że spadają.', 'Woda krąży w kółko — paruje, tworzy chmury i spada jako deszcz. To obieg wody w przyrodzie!'] },
    { id: 'snow', e: '❄️', c: 'nature', k: ['snow', 'snowflake', 'śnieg*', 'śnież*'],
      en: ['Snowflakes form when water freezes high up in cold clouds.', 'Every snowflake has six sides.'],
      pl: ['Płatki śniegu powstają, gdy woda zamarza wysoko w zimnych chmurach.', 'Każdy płatek śniegu ma sześć ramion.'] },
    { id: 'volcano', e: '🌋', c: 'nature', k: ['volcano', 'volcanoes', 'lava', 'wulkan*', 'lawa', 'lawy', 'lawie'],
      en: ['A volcano is an opening in the Earth where hot melted rock, called lava, comes out.', 'When lava cools down, it turns into new rock.'],
      pl: ['Wulkan to miejsce, z którego wydobywa się gorąca, roztopiona skała — lawa.', 'Gdy lawa stygnie, zamienia się w nową skałę.'] },
    { id: 'ocean', e: '🌊', c: 'nature', k: ['ocean', 'sea', 'ocean*', 'morze', 'morza', 'morzu', 'mórz'],
      en: ['Oceans cover most of our planet.', 'The Pacific is the biggest and deepest ocean.', 'Ocean water is salty.'],
      pl: ['Oceany pokrywają większość naszej planety.', 'Ocean Spokojny jest największy i najgłębszy.', 'Woda w oceanie jest słona.'] },
    { id: 'trees', e: '🌳', c: 'nature', k: ['tree', 'forest', 'drzew*', 'las', 'lasy', 'lesie'],
      en: ['Trees make oxygen, the part of the air we need to breathe.', "You can tell a tree's age by counting the rings inside its trunk."],
      pl: ['Drzewa wytwarzają tlen, którym oddychamy.', 'Wiek drzewa można poznać, licząc słoje w jego pniu.'] },
    { id: 'plants', e: '🌱', c: 'nature', k: ['plant', 'flower', 'photosynthesis', 'roślin*', 'kwiat*', 'kwiatk*', 'fotosyntez*'],
      en: ['Plants make their own food from sunlight, water and air — it is called photosynthesis.', 'Roots drink water from the soil.'],
      pl: ['Rośliny same robią sobie jedzenie ze światła, wody i powietrza — to fotosynteza.', 'Korzenie piją wodę z ziemi.'] },
    { id: 'seasons', e: '🍂', c: 'nature', k: ['season', 'spring', 'summer', 'autumn', 'winter', 'pory roku', 'porach roku', 'pora roku', 'wiosn*', 'jesień', 'jesieni', 'zima', 'zimą', 'zimie', 'lato', 'latem'],
      en: ['There are four seasons: spring, summer, autumn and winter.', 'Seasons happen because the Earth is tilted as it travels around the Sun.'],
      pl: ['Są cztery pory roku: wiosna, lato, jesień i zima.', 'Pory roku zmieniają się, bo Ziemia jest przechylona, gdy okrąża Słońce.'] },
    { id: 'gravity', e: '🍎', c: 'nature', k: ['gravity', 'grawitacj*'],
      en: ['Gravity is an invisible pull that keeps us on the ground.', "It's why things fall down when you drop them!"],
      pl: ['Grawitacja to niewidzialna siła, która trzyma nas na ziemi.', 'To przez nią rzeczy spadają, gdy je upuścisz!'] },
    { id: 'magnet', e: '🧲', c: 'nature', k: ['magnet', 'magnetic', 'magnes*'],
      en: ['Magnets pull things made of iron, like paper clips.', 'Every magnet has a north pole and a south pole.'],
      pl: ['Magnesy przyciągają przedmioty z żelaza, na przykład spinacze.', 'Każdy magnes ma biegun północny i biegun południowy.'] },
    { id: 'water', e: '💧', c: 'nature', k: ['water', 'ice', 'steam', 'woda', 'wody', 'wodzie', 'wodę', 'wodą', 'lód', 'lodu'],
      en: ['Water can be a liquid, a solid (ice) or a gas (steam).', 'Water freezes at 0 °C and boils at 100 °C.'],
      pl: ['Woda może być cieczą, ciałem stałym (lodem) albo gazem (parą).', 'Woda zamarza w 0 °C i wrze w 100 °C.'] },
    // ---------------- body ----------------
    { id: 'heart', e: '❤️', c: 'body', k: ['heart', 'serce', 'serca', 'sercu', 'sercem', 'serduszk*'],
      en: ['Your heart is a muscle that pumps blood around your body.', 'It beats about 100,000 times every day!'],
      pl: ['Serce to mięsień, który pompuje krew po całym ciele.', 'Bije około 100 000 razy każdego dnia!'] },
    { id: 'brain', e: '🧠', c: 'body', k: ['brain', 'mózg*'],
      en: ['Your brain is the boss of your body — it controls how you think, move and feel.', 'Learning new things makes your brain stronger!'],
      pl: ['Mózg to szef twojego ciała — kieruje tym, jak myślisz, ruszasz się i czujesz.', 'Uczenie się nowych rzeczy wzmacnia mózg!'] },
    { id: 'bones', e: '🦴', c: 'body', k: ['bone', 'skeleton', 'skull', 'kość', 'kości', 'kośćmi', 'kościach', 'szkielet*', 'czaszk*'],
      en: ['Grown-ups have 206 bones.', 'Babies are born with more bones — some join together as they grow.', 'Your skull protects your brain.'],
      pl: ['Dorośli mają 206 kości.', 'Niemowlęta mają więcej kości — niektóre zrastają się, gdy dziecko rośnie.', 'Czaszka chroni mózg.'] },
    { id: 'teeth', e: '🦷', c: 'body', k: ['tooth', 'teeth', 'ząb', 'zęby', 'zębów', 'zębami', 'zębach', 'ząbki', 'ząbek'],
      en: ['Children have 20 baby teeth.', 'Grown-ups usually have 32 teeth.', 'Brush your teeth twice a day to keep them healthy!'],
      pl: ['Dzieci mają 20 zębów mlecznych.', 'Dorośli zwykle mają 32 zęby.', 'Myj zęby dwa razy dziennie, żeby były zdrowe!'] },
    { id: 'eyes', e: '👀', c: 'body', k: ['eye', 'oko', 'oczy', 'oczu', 'oczach', 'oczami'],
      en: ['Your eyes work like cameras, sending pictures to your brain.', 'Blinking keeps your eyes clean and wet.'],
      pl: ['Oczy działają jak aparaty — wysyłają obrazy do mózgu.', 'Mruganie sprawia, że oczy są czyste i wilgotne.'] },
    { id: 'lungs', e: '🫁', c: 'body', k: ['lung', 'płuca', 'płuc', 'płucach', 'płucami'],
      en: ['Your lungs breathe in air and take out the oxygen your body needs.'],
      pl: ['Płuca wdychają powietrze i zabierają z niego tlen potrzebny ciału.'] },
    // ---------------- world & math ----------------
    { id: 'poland', e: '🇵🇱', c: 'world', k: ['poland', 'warsaw', 'vistula', 'polska', 'polski', 'polsce', 'polskę', 'warszaw*', 'wisł*'],
      en: ['Poland is a country in the middle of Europe. Its capital is Warsaw.', 'The longest river in Poland is the Vistula.', 'The Polish flag is white and red.'],
      pl: ['Polska to kraj w środku Europy. Jej stolicą jest Warszawa.', 'Najdłuższa rzeka w Polsce to Wisła.', 'Flaga Polski jest biało-czerwona.'] },
    { id: 'continents', e: '🗺️', c: 'world', k: ['continent', 'kontynent*'],
      en: ['There are 7 continents: Africa, Antarctica, Asia, Australia, Europe, North America and South America.', 'Asia is the biggest continent.'],
      pl: ['Jest 7 kontynentów: Afryka, Antarktyda, Azja, Australia, Europa, Ameryka Północna i Ameryka Południowa.', 'Azja to największy kontynent.'] },
    { id: 'fractions', e: '🍕', c: 'math', k: ['fraction', 'ułamek', 'ułamki', 'ułamków', 'ułamka', 'ułamkach'],
      en: ['A fraction is a part of something whole.', 'If you cut a pizza into 4 equal pieces, each piece is one quarter (1/4).', 'One half (1/2) is one of 2 equal parts.'],
      pl: ['Ułamek to część całości.', 'Gdy pokroisz pizzę na 4 równe kawałki, każdy kawałek to jedna czwarta (1/4).', 'Połowa (1/2) to jedna z dwóch równych części.'] },
    { id: 'zero', e: '0️⃣', c: 'math', k: ['zero', 'zera', 'zerze'],
      en: ['Zero means nothing at all.', 'Any number plus zero stays the same, and any number times zero is zero!'],
      pl: ['Zero oznacza nic.', 'Każda liczba plus zero się nie zmienia, a każda liczba razy zero daje zero!'] },
  ];

  const JOKES = {
    en: [
      ["Why don't elephants use computers? 🐘", "They're scared of the mouse! 🐭"],
      ['What did zero say to eight?', 'Nice belt! 0️⃣➡️8️⃣'],
      ['Why was the math book sad? 📘', 'It had too many problems!'],
      ["Why don't fish play tennis? 🐟", "They're scared of the net!"],
      ['What did one wall say to the other wall? 🧱', "I'll meet you at the corner!"],
      ['Why do cows wear bells? 🐮', "Because their horns don't work!"],
      ["What has teeth but can't bite?", 'A comb!'],
      ["What has hands but can't clap? ⏰", 'A clock!'],
      ['What has a neck but no head?', 'A bottle!'],
      ['What gets wetter the more it dries?', 'A towel!'],
      ["What has keys but can't open doors? 🎹", 'A piano!'],
      ['Why was six afraid of seven?', 'Because seven ate nine! (7, 8, 9 😄)'],
      ['What do you call a sleeping dinosaur? 🦕', 'A dino-snore!'],
      ['What do you call a bear with no teeth? 🐻', 'A gummy bear!'],
      ['What do you call a snowman in summer? ⛄', 'A puddle!'],
      ["Why can't a T. rex clap? 🦖", 'Its arms are too short!'],
      ["What is a cat's favourite colour? 🐱", 'Purr-ple!'],
    ],
    pl: [
      ['Dlaczego słoń nie korzysta z komputera? 🐘', 'Bo boi się myszy! 🐭'],
      ['Co mówi zero do ósemki?', 'Ale masz fajny pasek! 0️⃣➡️8️⃣'],
      ['Dlaczego książka do matematyki jest smutna? 📘', 'Bo ma mnóstwo problemów!'],
      ['Dlaczego ryba nie gra w tenisa? 🐟', 'Bo boi się siatki!'],
      ['Co mówi jedna ściana do drugiej? 🧱', 'Spotkamy się na rogu!'],
      ['Dlaczego krowa nosi dzwonek? 🐮', 'Bo jej rogi nie trąbią!'],
      ['Co ma zęby, a nie gryzie?', 'Grzebień!'],
      ['Co chodzi, a nie ma nóg? ⏰', 'Zegar!'],
      ['Co ma szyjkę, a nie ma głowy?', 'Butelka!'],
      ['Im więcej z niej zabierasz, tym większa się robi. Co to?', 'Dziura!'],
      ['Co ma ucho, a nie słyszy?', 'Garnek!'],
      ['Co ma nogi, a nie chodzi?', 'Stół!'],
      ['Co ma rękawy, ale nie ma rąk?', 'Kurtka!'],
      ['Jak nazywa się bałwan latem? ⛄', 'Kałuża!'],
      ['Dlaczego tyranozaur nie może klaskać? 🦖', 'Bo ma za krótkie łapki!'],
    ],
  };

  /** Rhyme families (by sound, so "kite" sits with "night"). */
  const RHYMES = {
    en: [['cat', 'hat', 'bat', 'mat', 'rat', 'sat', 'pat', 'flat'], ['can', 'fan', 'man', 'pan', 'ran', 'van', 'plan'], ['big', 'dig', 'pig', 'wig', 'fig'],
      ['hop', 'mop', 'pop', 'top', 'stop', 'shop', 'drop'], ['bun', 'fun', 'run', 'sun'], ['bake', 'cake', 'lake', 'make', 'rake', 'snake', 'take', 'shake'],
      ['king', 'ring', 'sing', 'wing', 'swing', 'thing', 'spring'], ['bug', 'hug', 'jug', 'mug', 'rug', 'slug'], ['bell', 'shell', 'smell', 'tell', 'well', 'spell'],
      ['dot', 'hot', 'lot', 'pot', 'not', 'spot'], ['bed', 'red', 'fed', 'sled', 'bread', 'head'], ['hen', 'pen', 'ten', 'men', 'when'],
      ['clock', 'rock', 'sock', 'lock', 'block', 'knock'], ['mail', 'nail', 'snail', 'tail', 'pail', 'whale'], ['rain', 'train', 'chain', 'brain', 'plane'],
      ['light', 'night', 'bright', 'kite', 'white', 'bite'], ['bee', 'tree', 'see', 'three', 'free', 'key', 'sea', 'knee'], ['moon', 'spoon', 'balloon', 'soon', 'noon'],
      ['bear', 'chair', 'hair', 'pair', 'pear', 'square', 'stair'], ['box', 'fox', 'socks'], ['dog', 'frog', 'log', 'fog', 'jog'], ['boat', 'coat', 'goat', 'float', 'note'],
      ['house', 'mouse'], ['car', 'star', 'jar', 'far'], ['fish', 'dish', 'wish'], ['day', 'play', 'say', 'stay', 'way', 'gray', 'may'], ['ball', 'tall', 'wall', 'fall', 'small', 'call'],
      ['book', 'cook', 'look', 'hook']],
    pl: [['kot', 'płot', 'młot', 'lot'], ['kura', 'góra', 'chmura', 'dziura', 'skóra'], ['sowa', 'głowa', 'krowa', 'mowa', 'połowa'], ['miś', 'dziś', 'ryś'],
      ['kotek', 'młotek', 'płotek'], ['ryba', 'szyba'], ['noga', 'droga'], ['kwiat', 'świat'], ['mama', 'brama', 'lama', 'tama'], ['kaczka', 'taczka', 'paczka'],
      ['dom', 'grom', 'złom', 'tom'], ['lato', 'tato'], ['nos', 'głos', 'kłos', 'los', 'włos'], ['but', 'drut'], ['smok', 'skok', 'bok', 'rok', 'sok', 'mrok'],
      ['lody', 'schody', 'wody'], ['mrówka', 'główka', 'żarówka'], ['jeż', 'też'], ['ptak', 'mak', 'rak', 'tak', 'hak'], ['wąż', 'mąż']],
  };

  /** Extra opposites / synonyms on top of the ones in the learning games. */
  const OPPOSITES = {
    en: [['yes', 'no'], ['good', 'bad'], ['black', 'white'], ['young', 'old'], ['strong', 'weak'], ['thick', 'thin'], ['near', 'far'], ['left', 'right'],
      ['inside', 'outside'], ['front', 'back'], ['top', 'bottom'], ['always', 'never'], ['laugh', 'cry'], ['asleep', 'awake'], ['clean', 'dirty'], ['come', 'go'], ['give', 'take'], ['same', 'different']],
    pl: [['tak', 'nie'], ['dobry', 'zły'], ['czarny', 'biały'], ['młody', 'stary'], ['silny', 'słaby'], ['gruby', 'cienki'], ['blisko', 'daleko'], ['lewo', 'prawo'],
      ['przód', 'tył'], ['zawsze', 'nigdy'], ['śmiać się', 'płakać'], ['śpiący', 'wyspany'], ['przyjść', 'odejść'], ['dać', 'wziąć'], ['taki sam', 'inny'], ['wejść', 'wyjść']],
  };
  const SYNONYMS = {
    en: [['big', 'huge'], ['little', 'small'], ['happy', 'joyful'], ['sad', 'unhappy'], ['jump', 'hop'], ['look', 'see'], ['talk', 'speak'], ['kind', 'nice'], ['cold', 'chilly'],
      ['house', 'home'], ['rock', 'stone'], ['rabbit', 'bunny'], ['shut', 'close'], ['easy', 'simple']],
    pl: [['duży', 'ogromny'], ['mały', 'malutki'], ['ładny', 'piękny'], ['smutny', 'przygnębiony'], ['patrzeć', 'spoglądać'], ['biec', 'pędzić'], ['dom', 'domek'],
      ['zimny', 'chłodny'], ['łatwy', 'prosty'], ['zły', 'rozgniewany'], ['iść', 'chodzić'], ['kamień', 'głaz']],
  };

  /** Common words a child might ask to spell (in addition to all game words). */
  const VOCAB = {
    en: ('about after again always animal answer apple around autumn baby balloon banana because before beautiful believe between bicycle birthday black blue brother brown build busy '
      + 'calendar carry caterpillar chair children chocolate circle climb clock colour color computer could country cousin crayon dance daughter dinosaur doctor does dragon dream early '
      + 'earth eight eighteen eleven elephant enough every everyone family famous father favourite favorite fifteen fifty finger finish first flower forty fourteen fourth friend '
      + 'garden giraffe great green guess guitar happy heard heart holiday hospital hundred important island juice kitchen knife knock know laugh learn library light little lunch machine '
      + 'measure minute money monkey morning mother mountain music neighbour neighbor nineteen ninety ninth number ocean often orange outside paper parents people pencil picture pizza planet '
      + 'play please police potato pretty purple question quiet quite rabbit rainbow read really right river rocket school science scissors second seventeen seventy should sister sixteen '
      + 'sixty sleep snowman something sometimes spaghetti special spider spring square squirrel stomach strawberry straight summer sure surprise teacher tomorrow their there they thirteen '
      + 'thirty thought thousand through today together tomato tooth triangle twelve twenty umbrella under until usually vegetable very village walk want watch water weather were what '
      + 'where which white winter woman women would write yellow yesterday young your zebra zero one two three four five six seven nine ten red pink gray grey because beach castle '
      + 'Monday Tuesday Wednesday Thursday Friday Saturday Sunday January February March April May June July August September October November December '
      + 'tortoise seal koala panda hippopotamus rhinoceros camel ostrich swan pigeon wolf ladybird worm space jungle desert forest sand ice fire air hand leg eye nose ear mouth bone '
      + 'eraser ruler glue paint brush drawing bike phone television roof stairs fridge plate fork lemon butter soup pasta biscuit cereal tea honey').split(' '),
    pl: ('dziękuję proszę przepraszam szkoła nauczyciel nauczycielka przyjaciel przyjaciółka rodzina mama tata babcia dziadek brat siostra książka zeszyt długopis ołówek plecak '
      + 'poniedziałek wtorek środa czwartek piątek sobota niedziela styczeń luty marzec kwiecień maj czerwiec lipiec sierpień wrzesień październik listopad grudzień '
      + 'jeden dwa trzy cztery pięć sześć siedem osiem dziewięć dziesięć jedenaście dwanaście dwadzieścia sto tysiąc czerwony niebieski zielony żółty pomarańczowy fioletowy różowy '
      + 'brązowy czarny biały szary rzeka morze może góra chmura wiewiórka jeż łódka łąka ślimak żaba gżegżółka chrząszcz źdźbło który właśnie wszystko jeszcze dzisiaj jutro wczoraj '
      + 'zawsze trzeba chciałbym chciałabym rzecz rzeczy ósmy mróz góral córka król królowa ogród drzwi krzesło żyrafa burza grzyb orzech rzepa herbata hulajnoga chomik chleb huśtawka '
      + 'choinka hałas ucho mucha ryż Wisła Warszawa Polska Kraków Gdańsk gruszka truskawka malina czereśnia śliwka ziemniak marchewka ogórek kapusta kuchnia łazienka pokój łóżko stół '
      + 'okno zabawka lalka klocki samochód pociąg statek tramwaj zima wiosna lato jesień niebo deszcz śnieg wiatr tęcza zwierzę świnia gęś wilk niedźwiedź bocian wróbel orzeł '
      + 'pszczoła biedronka smok mleko woda sok cukierek czekolada urodziny prezent kolega koleżanka liczba zadanie matematyka przyroda muzyka plastyka '
      + 'indyk słoń wieloryb rekin jednorożec zając sarna jeleń dzik panda wielbłąd struś flaming łabędź gołąb kruk wrona dzięcioł nietoperz świnka kret źrebak dżdżownica '
      + 'planeta kosmos Ziemia Mars dżungla pustynia ocean las piasek plaża wyspa jezioro lód ogień powietrze usta ząb zęby mózg kość palec brzuch włosy '
      + 'tablica kredka gumka linijka nożyczki klej farba pędzel obrazek rysunek telewizor lampa mieszkanie dach szafa lodówka talerz kubek łyżka widelec nóż '
      + 'winogrono masło jajko zupa makaron ciasto dżem grzebień żołnierz rycerz rzodkiewka').split(' '),
  };

  /** Quiz subjects -> learning game ids. */
  const SUBJECTS = [
    ['math', ['math', 'maths', 'numbers', 'adding', 'addition', 'plus', 'minus', 'times', 'multiplication', 'multiply', 'tables', 'subtraction', 'division', 'sums',
      'matma', 'matmy', 'matmę', 'matematyka', 'matematyki', 'matematykę', 'liczby', 'liczb', 'dodawanie', 'dodawania', 'mnożenie', 'mnożenia', 'tabliczka', 'tabliczki', 'tabliczkę', 'odejmowanie', 'odejmowania', 'dzielenie', 'dzielenia']],
    ['count', ['count', 'counting', 'liczenie', 'liczenia']],
    ['spell', ['spell', 'spelling', 'ortografia', 'ortografii', 'ortografię', 'literowanie', 'pisanie', 'pisania']],
    ['words', ['words', 'word', 'letters', 'rhymes', 'rhyming', 'opposites', 'abc', 'alphabet', 'słowa', 'słówka', 'słówek', 'słów', 'litery', 'liter', 'rymy', 'rymów', 'alfabet', 'alfabetu', 'przeciwieństwa']],
    ['clock', ['clock', 'time', 'telling', 'zegar', 'zegara', 'zegarek', 'godziny', 'godzin', 'czas']],
    ['shapes', ['shapes', 'shape', 'colours', 'colors', 'colour', 'color', 'kształty', 'kształtów', 'kolory', 'kolorów', 'figury', 'figur']],
    ['patterns', ['patterns', 'pattern', 'sequences', 'wzory', 'wzorów', 'wzorki', 'ciągi', 'ciągów']],
    ['quiz', ['science', 'animals', 'space', 'nature', 'facts', 'trivia', 'quiz', 'przyroda', 'przyrody', 'zwierzęta', 'zwierząt', 'kosmos', 'kosmosu', 'wiedza', 'wiedzy']],
  ];

  /** Names shown on suggestion chips: [English, Polish]. */
  const NAMES = {
    cat: ['Cats', 'Koty'], dog: ['Dogs', 'Psy'], elephant: ['Elephants', 'Słonie'], lion: ['Lions', 'Lwy'], tiger: ['Tigers', 'Tygrysy'], giraffe: ['Giraffes', 'Żyrafy'],
    zebra: ['Zebras', 'Zebry'], penguin: ['Penguins', 'Pingwiny'], dolphin: ['Dolphins', 'Delfiny'], whale: ['Whales', 'Wieloryby'], shark: ['Sharks', 'Rekiny'],
    octopus: ['Octopuses', 'Ośmiornice'], spider: ['Spiders', 'Pająki'], bee: ['Bees', 'Pszczoły'], butterfly: ['Butterflies', 'Motyle'], ant: ['Ants', 'Mrówki'],
    frog: ['Frogs', 'Żaby'], snake: ['Snakes', 'Węże'], turtle: ['Turtles', 'Żółwie'], owl: ['Owls', 'Sowy'], bear: ['Bears', 'Niedźwiedzie'], panda: ['Pandas', 'Pandy'],
    monkey: ['Monkeys', 'Małpy'], kangaroo: ['Kangaroos', 'Kangury'], horse: ['Horses', 'Konie'], cow: ['Cows', 'Krowy'], chicken: ['Chickens', 'Kury'], fish: ['Fish', 'Ryby'],
    dinosaur: ['Dinosaurs', 'Dinozaury'], bat: ['Bats', 'Nietoperze'], crocodile: ['Crocodiles', 'Krokodyle'], bird: ['Birds', 'Ptaki'], rabbit: ['Rabbits', 'Króliki'],
    fox: ['Foxes', 'Lisy'], hedgehog: ['Hedgehogs', 'Jeże'], sun: ['The Sun', 'Słońce'], moon: ['The Moon', 'Księżyc'], earth: ['Earth', 'Ziemia'], mars: ['Mars', 'Mars'],
    jupiter: ['Jupiter', 'Jowisz'], saturn: ['Saturn', 'Saturn'], planets: ['Planets', 'Planety'], stars: ['Stars', 'Gwiazdy'], astronaut: ['Astronauts', 'Astronauci'],
    rainbow: ['Rainbows', 'Tęcza'], rain: ['Rain', 'Deszcz'], snow: ['Snow', 'Śnieg'], volcano: ['Volcanoes', 'Wulkany'], ocean: ['The ocean', 'Ocean'], trees: ['Trees', 'Drzewa'],
    plants: ['Plants', 'Rośliny'], seasons: ['Seasons', 'Pory roku'], gravity: ['Gravity', 'Grawitacja'], magnet: ['Magnets', 'Magnesy'], water: ['Water', 'Woda'],
    heart: ['Your heart', 'Serce'], brain: ['Your brain', 'Mózg'], bones: ['Bones', 'Kości'], teeth: ['Teeth', 'Zęby'], eyes: ['Eyes', 'Oczy'], lungs: ['Lungs', 'Płuca'],
    poland: ['Poland', 'Polska'], continents: ['Continents', 'Kontynenty'], fractions: ['Fractions', 'Ułamki'], zero: ['Zero', 'Zero'],
  };

  const BrainKB = { TOPICS, JOKES, RHYMES, OPPOSITES, SYNONYMS, VOCAB, SUBJECTS, NAMES };
  root.LK = root.LK || {};
  root.LK.BrainKB = BrainKB;
  if (typeof module !== 'undefined' && module.exports) module.exports = BrainKB;
})(typeof window !== 'undefined' ? window : globalThis);
