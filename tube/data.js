/* ===== 나의 학습채널방 — 채널과 영상 자료 =====
 *
 * 영상 하나를 더하려면 VIDEOS 에 한 묶음을 추가합니다.
 *   s   주소에 쓰는 이름(영문 소문자·하이픈, 겹치면 안 됨)     id  유튜브 영상 번호
 *   ch  채널(CHANNELS 의 id)    t 영어 제목    ko 우리말 소개    m 길이
 *   type story(이야기) · fact(지식) · grammar(문법)
 *
 * 아래까지 채우면 '맞춤 워크시트', 비우면 종류에 맞는 '기본 워크시트'가 나옵니다.
 *   w  단어 6개     [영어, 우리말, 쉬운 영어 뜻]
 *   g  예상하기 3개 [문장, 맞으면 1 틀리면 0]
 *   q  확인 문제 5개 [질문, 정답, 오답, 오답]
 *   c  빈칸 문장 5개 — 빈칸 낱말을 [대괄호] 로. 반드시 w 에 있는 낱말
 *   o  순서 4개 (일어난 순서대로)
 *   p  쓰기 [주제, 문장 틀]
 * 문제는 영상 자막을 읽고 만듭니다. 영상에 없는 내용을 지어내지 않습니다.
 */
window.TUBE = {};

TUBE.CHANNELS = [
  { id: 'reading', name: 'Reading is', ko: '그림책을 움직이는 그림으로 읽어 줘요', color: '#c93f22' },
  { id: 'scishow', name: 'SciShow Kids', ko: '“왜 그럴까?” 과학 궁금증을 풀어 줘요', color: '#12744b' },
  { id: 'story', name: 'Storyline Online', ko: '배우들이 그림책을 실감 나게 읽어 줘요', color: '#58389c' },
  { id: 'bluey', name: 'Bluey', ko: '가족 이야기로 생활 영어를 익혀요', color: '#1767ae' },
  { id: 'pop', name: 'Homeschool Pop', ko: '미국 초등 교과 내용을 쉽게 알려 줘요', color: '#a85400' }
];

TUBE.VIDEOS = [
/* ---------- Reading is ---------- */
{ s: 'no-david', id: 'vHUeJCaUjxE', ch: 'reading', type: 'story', t: 'No, David!', ko: '장난꾸러기 데이비드와 엄마의 하루', m: '4:42',
  w: [['quiet', '조용한', 'not loud'], ['food', '음식', 'things you eat'], ['room', '방', 'a part of a house'], ['toy', '장난감', 'a thing you play with'], ['house', '집', 'a place where a family lives'], ['love', '사랑하다', 'to like someone very, very much']],
  g: [['Mom says “No” many times.', 1], ['David is always quiet.', 0], ['Mom loves David.', 1]],
  q: [['What word does Mom say again and again?', 'No', 'Go', 'Hello'], ['What should David not play with?', 'his food', 'his toys', 'his ball outside'], ['Where does Mom send David?', 'to his room', 'to school', 'to the park'], ['What must David put away?', 'his toys', 'his books', 'his shoes'], ['What does Mom say at the end?', 'I love you.', 'Good night.', 'Go away.']],
  c: ['Be [quiet]! You are too loud.', 'Do not play with your [food].', 'Go to your [room], David.', 'Put away every [toy].', 'Yes, David. I [love] you.'],
  o: ['Mom tells David to be quiet.', 'Mom sends David to his room.', 'Mom tells David to put his toys away.', 'Mom says she loves David.'],
  p: ['What rules do you have at home?', 'At home, I must not ______.'] },

{ s: 'goodnight-moon', id: '21iL2W3WGYI', ch: 'reading', type: 'story', t: 'Goodnight Moon', ko: '방 안의 모든 것에게 하는 잘 자 인사', m: '4:33',
  w: [['moon', '달', 'the big light in the night sky'], ['balloon', '풍선', 'a thin bag full of air'], ['kitten', '새끼 고양이', 'a baby cat'], ['mittens', '벙어리장갑', 'they keep your hands warm'], ['brush', '빗, 솔', 'you use it on your hair'], ['whisper', '속삭이다', 'to talk very softly']],
  g: [['The story is in a green room.', 1], ['The balloon is blue.', 0], ['Someone says good night to the moon.', 1]],
  q: [['What color is the room?', 'green', 'white', 'yellow'], ['What color is the balloon?', 'red', 'blue', 'pink'], ['What does the cow jump over?', 'the moon', 'the house', 'the chairs'], ['How many little bears are there?', 'three', 'two', 'five'], ['What does the old lady whisper?', 'hush', 'hello', 'hurry']],
  c: ['The cow jumps over the [moon].', 'I see a red [balloon] in the room.', 'A [kitten] is a baby cat.', 'There is a comb and a [brush].', 'Shh! Please [whisper].'],
  o: ['We see the things in the green room.', 'We say good night to the room and the moon.', 'We say good night to the comb and the brush.', 'We say good night to noises everywhere.'],
  p: ['Look around your room. Say good night to three things.', 'Good night, ______. Good night, ______.'] },

{ s: 'in-my-heart', id: 'O5Xkwrwg_Ew', ch: 'reading', type: 'story', t: 'In My Heart', ko: '내 마음속 여러 감정을 영어로', m: '6:18',
  w: [['happy', '행복한', 'feeling good; you smile'], ['brave', '용감한', 'not stopped by fear'], ['calm', '차분한', 'quiet and not worried'], ['sad', '슬픈', 'you may cry'], ['afraid', '무서워하는', 'you want to run away'], ['proud', '자랑스러운', 'feeling good about what you did']],
  g: [['A heart can have many feelings.', 1], ['A sad heart feels light.', 0], ['A sad heart can feel better again.', 1]],
  q: [['A happy heart feels like a big yellow ______.', 'star', 'car', 'cat'], ['How does a mad heart feel?', 'hot and loud', 'slow and lazy', 'small and cold'], ['A sad heart is as heavy as an ______.', 'elephant', 'egg', 'ant'], ['What can help a broken heart?', 'extra kisses', 'mean words', 'loud yelling'], ['How does the heart feel at the end?', 'proud', 'mad', 'afraid']],
  c: ['I smile. I am [happy].', 'I can do it! I am [brave].', 'I feel slow and quiet. I am [calm].', 'My tears fall like rain. I am [sad].', 'I see something scary. I am [afraid].'],
  o: ['The heart feels happy like a star.', 'The heart feels mad and loud.', 'The heart feels sad and heavy.', 'The heart feels proud.'],
  p: ['How does your heart feel today? Why?', 'Today my heart is ______ because ______.'] },

{ s: 'llama-misses-mama', id: 'Kr9j0UjLc0E', ch: 'reading', type: 'story', t: 'Llama Llama Misses Mama', ko: '학교 첫날, 엄마가 보고 싶은 라마', m: '8:01',
  w: [['school', '학교', 'a place to learn'], ['teacher', '선생님', 'a person who helps you learn'], ['shy', '수줍은', 'afraid to talk to new people'], ['alone', '혼자', 'with no other people'], ['miss', '보고 싶어 하다', 'to feel sad when someone is not with you'], ['hug', '포옹', 'you put your arms around someone']],
  g: [['Llama goes to school.', 1], ['Mama stays at school all day.', 0], ['Llama likes school in the end.', 1]],
  q: [['What begins today?', 'school', 'summer', 'a birthday party'], ['How does Llama feel at first?', 'shy', 'angry at Mama', 'sleepy'], ['What happens at lunch?', 'Llama does not want to eat.', 'Llama eats two lunches.', 'Mama brings lunch.'], ['Who tells Llama that Mama will come back?', 'the teacher and the kids', 'a bus driver', 'his brother'], ['What does Llama love in the end?', 'Mama and school', 'only toys', 'only lunch']],
  c: ['Today is the first day of [school].', 'The [teacher] is kind to Llama.', 'Llama does not talk. He is [shy].', 'Llama feels [alone] at lunch.', 'It is okay to [miss] your mama.'],
  o: ['Llama gets ready and goes to school.', 'Mama says goodbye and leaves.', 'Llama is sad and misses Mama.', 'Llama plays with friends and Mama comes back.'],
  p: ['What can you say to a new friend at school?', 'Hi! My name is ______. Let’s ______ together.'] },

{ s: 'pigeon-hot-dog', id: 'uoZ-S_nbXTo', ch: 'reading', type: 'story', t: 'The Pigeon Finds a Hot Dog!', ko: '핫도그를 발견한 비둘기 이야기', m: '7:04' },
{ s: 'bad-case-of-stripes', id: '0jAaRyzaDrk', ch: 'reading', type: 'story', t: 'A Bad Case of Stripes', ko: '온몸에 줄무늬가 생긴 아이', m: '14:11' },
{ s: 'snail-and-whale', id: 'wfAsZdCtHOc', ch: 'reading', type: 'story', t: 'The Snail and the Whale', ko: '달팽이와 고래의 세계 여행', m: '13:08' },
{ s: 'not-funny-david', id: 'Hb43JjKERAk', ch: 'reading', type: 'story', t: 'That’s Not Funny, David!', ko: '데이비드의 또 다른 장난', m: '6:13' },
{ s: 'sleepy-sheepy', id: 'LUACsBc3vks', ch: 'reading', type: 'story', t: 'Sleepy Sheepy and the Sheepover', ko: '양들의 하룻밤 잠자리 파티', m: '9:48' },

/* ---------- SciShow Kids ---------- */
{ s: 'volcano', id: '0jKoOUZ1GBM', ch: 'scishow', type: 'fact', t: 'Every Kind of Volcano', ko: '화산은 모두 뾰족한 산일까?', m: '8:23',
  w: [['volcano', '화산', 'an opening where lava can come out'], ['erupt', '분출하다', 'to burst out'], ['lava', '용암', 'hot melted rock above the ground'], ['ash', '화산재', 'dusty bits from a volcano'], ['crust', '지각', 'the top part of the Earth'], ['active', '활동 중인', 'may erupt again soon']],
  g: [['All volcanoes are tall mountains.', 0], ['There are volcanoes under water.', 1], ['Volcanic ash can help plants grow.', 1]],
  q: [['What do all volcanoes have?', 'a vent', 'snow', 'a lake'], ['What is melted rock called under the ground?', 'magma', 'ash', 'lava'], ['Which volcano looks like a cone?', 'a stratovolcano', 'a shield volcano', 'a fissure'], ['Where is Mauna Loa?', 'in Hawai’i', 'in Japan', 'in Italy'], ['What often happens before an eruption?', 'more earthquakes or heat', 'more snow', 'more animals']],
  c: ['We stand on the Earth’s [crust].', 'Hot melted rock on the ground is [lava].', 'When volcanoes [erupt], hot gas comes out.', 'Wind can carry [ash] far away.', 'An [active] volcano may erupt again soon.'],
  o: ['Magma is under the ground.', 'The volcano erupts.', 'Lava flows out of the vent.', 'Lava cools and becomes rock.'],
  p: ['Are volcanoes scary, helpful, or both? Why?', 'I think volcanoes are ______ because ______.'] },

{ s: 'snowflakes', id: '-M48RfaWcWA', ch: 'scishow', type: 'fact', t: 'Where Do Snowflakes Come From?', ko: '눈송이는 어디에서 만들어질까?', m: '3:41',
  w: [['snowflake', '눈송이', 'a small white piece of snow'], ['crystal', '결정', 'a solid with a neat shape'], ['cloud', '구름', 'snow begins here in the sky'], ['freeze', '얼다', 'to turn into ice'], ['dust', '먼지', 'very tiny dry bits'], ['shape', '모양', 'a circle or a square, for example']],
  g: [['A snow crystal has six sides.', 1], ['Snow crystals begin on the ground.', 0], ['Snow crystals have many shapes.', 1]],
  q: [['Where does a snow crystal begin?', 'in a cloud', 'in a river', 'on a tree'], ['Water vapor freezes around a piece of ______.', 'dust or pollen', 'paper', 'wood'], ['How many sides does a snow crystal have?', 'six', 'four', 'eight'], ['A long, thin snow crystal is called a ______.', 'needle', 'plate', 'ball'], ['Why are snowflakes different?', 'They fall in different ways.', 'People cut them.', 'They have different tastes.']],
  c: ['A snow crystal begins in a [cloud].', 'Water can [freeze] around tiny things.', 'The tiny thing may be [dust].', 'The [crystal] has six sides.', 'Each [snowflake] is a little different.'],
  o: ['Water vapor is in a cloud.', 'It freezes around a bit of dust.', 'More water sticks and arms grow.', 'The snowflake falls to the ground.'],
  p: ['Draw your own snow crystal with six sides. Then write about it.', 'My snow crystal looks like ______.'] },

{ s: 'why-dream', id: 'jYu966AONZI', ch: 'scishow', type: 'fact', t: 'Why Do We Dream?', ko: '우리는 왜 꿈을 꿀까?', m: '4:40',
  w: [['dream', '꿈', 'a story in your head when you sleep'], ['brain', '뇌', 'the part of your body that thinks'], ['sleep', '잠자다', 'to rest at night'], ['remember', '기억하다', 'to keep something in your mind'], ['feeling', '감정', 'being happy, sad, or scared'], ['scientist', '과학자', 'a person who studies science']],
  g: [['Your brain stops working when you sleep.', 0], ['Dogs and cats have REM sleep.', 1], ['Some people get ideas from dreams.', 1]],
  q: [['What is your brain doing when you sleep?', 'It is working hard.', 'It is turned off.', 'It is growing hair.'], ['What moves a lot in REM sleep?', 'your eyes', 'your legs', 'your hands'], ['Who dreams?', 'everybody', 'only children', 'only scientists'], ['What may dreams help us do?', 'remember things', 'grow wings', 'eat more'], ['Do scientists know for sure why we dream?', 'No, but they have ideas.', 'Yes, they know for sure.', 'No, and they have no ideas.']],
  c: ['I had a strange [dream] last night.', 'Your [brain] works while you rest.', 'We need [sleep] to feel great.', 'Dreams may help us [remember] things.', 'Being scared is a [feeling].'],
  o: ['You sleep very lightly.', 'Your brain slows down more.', 'Your eyes move fast in REM sleep.', 'You wake up and tell your dream.'],
  p: ['What is the weirdest dream you ever had?', 'In my dream, I ______.'] },

{ s: 'water-journey', id: 'vD-ZwMjRDPU', ch: 'scishow', type: 'fact', t: 'Water’s Amazing Journey', ko: '바다에서 구름까지, 물의 여행', m: '6:45',
  w: [['ocean', '바다', 'a very big area of salt water'], ['evaporate', '증발하다', 'to change from water to gas'], ['condense', '응결하다', 'to change from gas to water'], ['precipitation', '강수', 'rain, snow, or hail'], ['collect', '모이다', 'to come together in one place'], ['river', '강', 'water that flows across land']],
  g: [['The Sun helps water go up into the sky.', 1], ['Clouds are made when water vapor gets hot.', 0], ['Water moves through the cycle again and again.', 1]],
  q: [['Where does the water’s journey begin?', 'in the ocean', 'in a cup', 'on the Moon'], ['What makes the water warm?', 'the Sun', 'the wind', 'a fire'], ['What do we see when water vapor condenses?', 'clouds', 'stars', 'rocks'], ['Which one is precipitation?', 'hail', 'sunshine', 'wind'], ['When does water fall from a cloud?', 'when the drops are too big', 'when the cloud is asleep', 'when the Sun rises']],
  c: ['The Sun warms the [ocean].', 'Warm water can [evaporate] and rise.', 'Cool water vapor will [condense].', 'Rain and snow are [precipitation].', 'Water runs down the hill into a [river].'],
  o: ['The Sun warms the water and it evaporates.', 'Water vapor cools and makes clouds.', 'Rain or snow falls.', 'Water collects in rivers and oceans.'],
  p: ['You are a drop of water. Where do you go?', 'First, I ______. Then, I ______.'] },

{ s: 'eyes', id: 'r2xP7heE0wk', ch: 'scishow', type: 'fact', t: 'How Eyes Let Us See the World', ko: '눈은 어떻게 세상을 볼까?', m: '8:10' },
{ s: 'ears', id: '6WNHyAXIN8c', ch: 'scishow', type: 'fact', t: 'How Ears Let Us Hear the World', ko: '귀는 어떻게 소리를 들을까?', m: '8:21' },
{ s: 'see-color', id: 'DJDBTNbAWOE', ch: 'scishow', type: 'fact', t: 'How Do We See Color?', ko: '색은 어떻게 보이는 걸까?', m: '4:16' },
{ s: 'blue-whales', id: 'GSmBYqmz4Y4', ch: 'scishow', type: 'fact', t: 'Blue Whales: The Biggest Animal Ever', ko: '세상에서 가장 큰 동물, 대왕고래', m: '5:47' },
{ s: 'airplanes', id: 'VLpSxHwfU04', ch: 'scishow', type: 'fact', t: 'How Airplanes Fly', ko: '무거운 비행기가 나는 까닭', m: '4:30' },
{ s: 'thunder', id: 'fEiVi9TB_RQ', ch: 'scishow', type: 'fact', t: 'What Causes Thunder and Lightning?', ko: '천둥과 번개는 왜 생길까?', m: '3:38' },

/* ---------- Storyline Online ---------- */
{ s: 'harry-dirty-dog', id: '7j0OY3236jw', ch: 'story', type: 'story', t: 'Harry the Dirty Dog', ko: '목욕이 싫어 집을 나간 강아지 해리', m: '4:52',
  w: [['dirty', '더러운', 'not clean'], ['bath', '목욕', 'you wash your body in it'], ['bury', '묻다', 'to put something under the ground'], ['spot', '점', 'a small round mark'], ['strange', '낯선', 'not known to you'], ['trick', '재주', 'a clever thing a dog can do']],
  g: [['Harry likes baths.', 0], ['Harry gets very dirty.', 1], ['His family knows him right away.', 0]],
  q: [['What does Harry not like?', 'getting a bath', 'playing tag', 'his family'], ['What does Harry bury?', 'the scrubbing brush', 'a bone', 'a ball'], ['How does Harry look after he plays?', 'black with white spots', 'white with black spots', 'brown with no spots'], ['Why does Harry do his old tricks?', 'to show he is Harry', 'to get a toy', 'to scare the family'], ['How does the family know it is Harry?', 'They give him a bath.', 'They read his name.', 'They hear him talk.']],
  c: ['I see a black [spot] on his white fur.', 'He runs away from his [bath].', 'He wants to [bury] the brush in the yard.', 'Harry plays all day and gets [dirty].', 'The family sees a [strange] dog.'],
  o: ['Harry hides the brush and runs away.', 'Harry plays and gets very dirty.', 'The family does not know him.', 'Harry gets a bath and is white again.'],
  p: ['What is one thing you do not like to do? What happens if you do not do it?', 'I do not like ______. If I do not do it, ______.'] },

{ s: 'clark-the-shark', id: 'lgZRMptA0Lk', ch: 'story', type: 'story', t: 'Clark the Shark', ko: '너무 신나서 탈인 상어 클라크', m: '7:21',
  w: [['shark', '상어', 'a big fish with sharp teeth'], ['loud', '시끄러운', 'not quiet'], ['rough', '거친', 'not gentle'], ['rule', '규칙', 'it tells you what you must do'], ['rhyme', '운이 맞는 말', 'words that end with the same sound'], ['lunch', '점심', 'a meal in the middle of the day']],
  g: [['Clark does not like school.', 0], ['Clark is too loud and too wild.', 1], ['Clark makes rhymes to help himself.', 1]],
  q: [['Why do the kids stop playing with Clark?', 'He plays too rough.', 'He is too small.', 'He never talks.'], ['What rule does the teacher give Clark?', 'Stay cool.', 'Run fast.', 'Eat more.'], ['What helps Clark remember the rules?', 'rhymes', 'pictures', 'a bell'], ['Who is the new kid?', 'Sid the Squid', 'Joey Mackerel', 'Mrs. Inkydink'], ['What does Clark learn?', 'There is a time and a place for everything.', 'School is no fun.', 'Sharks must eat alone.']],
  c: ['Clark is the biggest [shark] in school.', 'Please read. Do not be so [loud].', 'His friends say he is too [rough].', '“Stay cool” is a good [rule].', '“Cool” and “school” make a [rhyme].'],
  o: ['Clark is too wild, and no one plays with him.', 'The teacher tells Clark to stay cool.', 'Clark makes rhymes to remember the rules.', 'Clark helps the new kid, Sid.'],
  p: ['Make a rule for your class. Can you make it rhyme?', 'Our class rule is: ______.'] },

{ s: 'enemy-pie', id: 'b_I9NgXKtC8', ch: 'story', type: 'story', t: 'Enemy Pie', ko: '미운 친구를 없애는 비밀 파이?', m: '9:50',
  w: [['enemy', '적', 'not a friend'], ['pie', '파이', 'a sweet baked food'], ['secret', '비밀', 'something you do not tell others'], ['neighborhood', '동네', 'the area where you live'], ['invite', '초대하다', 'to ask someone to come'], ['taste', '맛보다', 'to try a little food']],
  g: [['Dad will make a pie.', 1], ['The boy must be mean to Jeremy.', 0], ['The boy and Jeremy become friends.', 1]],
  q: [['Who is the boy’s enemy at first?', 'Jeremy Ross', 'Stanley', 'his sister'], ['Who makes the pie?', 'Dad', 'Jeremy', 'Stanley'], ['What must the boy do for one day?', 'play with Jeremy and be nice', 'hide from Jeremy', 'eat the whole pie'], ['What does Jeremy teach the boy?', 'how to throw a boomerang', 'how to bake', 'how to swim'], ['How does the pie taste?', 'delicious', 'awful', 'like grass']],
  c: ['At first, Jeremy is an [enemy].', 'Jeremy moves to the [neighborhood].', 'Dad’s recipe is a [secret].', 'Dad takes the [pie] out of the oven.', 'The boy wants to [taste] it. It is good!'],
  o: ['Jeremy moves in, and the boy does not like him.', 'Dad makes a secret pie.', 'The boy plays with Jeremy all day.', 'They eat pie together as friends.'],
  p: ['How did the boy lose his enemy? What can you do to make a friend?', 'To make a friend, I can ______.'] },

{ s: 'stone-soup', id: 'cmC_MoDmMNw', ch: 'story', type: 'story', t: 'Stone Soup', ko: '돌멩이 세 개로 끓인 나눔의 수프', m: '8:59',
  w: [['stone', '돌', 'a small rock'], ['soup', '수프', 'hot food you eat with a spoon'], ['village', '마을', 'a very small town'], ['stranger', '낯선 사람', 'a person you do not know'], ['share', '나누다', 'to give some to others'], ['carrot', '당근', 'a long orange vegetable']],
  g: [['The villagers open their doors right away.', 0], ['The soup has three stones in it.', 1], ['Sharing makes the people happy.', 1]],
  q: [['How many monks come to the village?', 'three', 'two', 'ten'], ['What do the villagers do at first?', 'They hide in their houses.', 'They sing a song.', 'They make dinner.'], ['Who helps the monks first?', 'a little girl', 'a doctor', 'a farmer'], ['What does the girl bring?', 'a bigger pot', 'a fish', 'a blanket'], ['What do the villagers learn?', 'Sharing makes us all richer.', 'Stones taste good.', 'Strangers are bad.']],
  c: ['The monks walk to a small [village].', 'The people do not trust a [stranger].', 'Put the [stone] into the pot.', 'A woman puts a [carrot] in the soup.', 'When we [share], we are happy.'],
  o: ['The villagers close their doors.', 'The monks start to cook stones.', 'People bring food for the pot.', 'Everyone eats together.'],
  p: ['What would you put in the soup? Why?', 'I would bring ______ because ______.'] },

{ s: 'library-lion', id: 'T18NCobS43c', ch: 'story', type: 'story', t: 'Library Lion', ko: '도서관에 찾아온 사자', m: '12:17' },
{ s: 'maddis-fridge', id: 'To07TjBnrNY', ch: 'story', type: 'story', t: 'Maddi’s Fridge', ko: '친구의 빈 냉장고, 지켜야 할 비밀일까?', m: '12:41' },
{ s: 'three-billy-goats', id: 'B0TIeshtX5I', ch: 'story', type: 'story', t: 'The Three Billy Goats Gruff', ko: '새로 쓴 염소 삼 형제 이야기', m: '9:15' },
{ s: 'room-on-the-broom', id: 'qg6KK0iv9QI', ch: 'story', type: 'story', t: 'Room on the Broom', ko: '마녀의 빗자루에 함께 탄 친구들', m: '7:11' },
{ s: 'elves-shoemaker', id: 'B6SrbWwVKAs', ch: 'story', type: 'story', t: 'The Elves and the Shoemaker', ko: '구두장이와 꼬마 요정', m: '6:28' },

/* ---------- Bluey ---------- */
{ s: 'bluey-pool', id: 'YpI0jgqNJGc', ch: 'bluey', type: 'story', t: 'The Pool', ko: '수영장에 갔는데 준비물을 다 두고 왔어요', m: '7:00',
  w: [['pool', '수영장', 'you swim in it'], ['sunscreen', '자외선 차단제', 'you put it on your skin on a sunny day'], ['towel', '수건', 'you use it to get dry'], ['shady', '그늘진', 'not in the sun'], ['boring', '지루한', 'not fun'], ['important', '중요한', 'something you really need']],
  g: [['It is a hot day.', 1], ['Dad brings all the swim things.', 0], ['Mom helps at the end.', 1]],
  q: [['Whose pool do they use?', 'Uncle Stripe’s', 'Grandma’s', 'the school’s'], ['What does Dad forget?', 'sunscreen, hats, and towels', 'his car', 'the house keys'], ['Why must they stay in the shady part?', 'They have no sunscreen.', 'The water is deep.', 'They are sleepy.'], ['Who brings the swim things?', 'Mom', 'Bingo', 'a neighbor'], ['What does the story teach us?', 'Boring things can be important.', 'Pools are bad.', 'Never go out.']],
  c: ['It is so hot! Let’s go to the [pool].', 'Put on [sunscreen] before you play.', 'I am wet. I need a [towel].', 'Stay in the [shady] part, out of the sun.', 'Packing is boring, but it is [important].'],
  o: ['They go to the pool with Dad.', 'They find out they have no swim things.', 'The kids are cold and hungry.', 'Mom comes with everything.'],
  p: ['You are going to the pool. What will you pack?', 'I will pack ______, ______, and ______.'] },

{ s: 'bluey-beach', id: 'MmuDI7lbJpk', ch: 'bluey', type: 'story', t: 'The Beach', ko: '혼자서 엄마에게 가는 용감한 바닷가 길', m: '7:00',
  w: [['beach', '바닷가', 'sand next to the sea'], ['shell', '조개껍데기', 'a hard thing you find on the sand'], ['mermaid', '인어', 'half girl, half fish in stories'], ['footsteps', '발자국', 'marks your feet make'], ['pelican', '펠리컨', 'a big bird with a big beak'], ['crab', '게', 'a sea animal that can pinch']],
  g: [['Bluey finds a shell.', 1], ['Dad walks with Bluey all the way.', 0], ['Bluey meets a big bird.', 1]],
  q: [['Why does Bluey want to go to Mom?', 'to show her a shell', 'to get some food', 'to go home'], ['Who does Bluey pretend to be?', 'a mermaid', 'a pirate', 'a queen'], ['What does Bluey follow?', 'Mom’s footsteps', 'a map', 'a boat'], ['What washes the footsteps away?', 'a wave', 'the rain', 'a dog'], ['How does Bluey feel when the pelican is in her way?', 'scared, but then brave', 'sleepy', 'hungry']],
  c: ['The family plays at the [beach].', 'Bluey finds a pretty [shell].', 'She says, “I am a [mermaid] with legs!”', 'She follows Mom’s [footsteps].', 'A big [pelican] stands in her way.'],
  o: ['Mom goes for a walk alone.', 'Bluey finds a shell.', 'Bluey meets a pelican and gets scared.', 'Bluey shows the shell to Mom.'],
  p: ['When were you brave? What did you do?', 'I was brave when I ______.'] },

{ s: 'bluey-hotel', id: 'W3GpdLhgHVA', ch: 'bluey', type: 'story', t: 'Hotel', ko: '호텔 놀이, 누가 정할까?', m: '6:57',
  w: [['hotel', '호텔', 'a place to sleep on a trip'], ['guest', '손님', 'a person who stays at a hotel'], ['pillow', '베개', 'you put your head on it in bed'], ['blanket', '담요', 'it keeps you warm in bed'], ['bossy', '이래라저래라하는', 'always telling others what to do'], ['tidy', '정돈하다', 'to make a room neat']],
  g: [['The kids play hotel with Dad.', 1], ['Bingo wants to be a crazy pillow.', 1], ['Bluey lets Bingo choose from the start.', 0]],
  q: [['Who is the hotel guest?', 'Dad', 'Mom', 'Bingo'], ['What does Bingo want to be?', 'a crazy pillow', 'the guest', 'the bell'], ['Why does Bingo stop playing?', 'Bluey is too bossy.', 'She is sick.', 'Dad goes out.'], ['What does Dad tell Bluey?', 'Let Bingo choose, too.', 'Go to bed.', 'Buy a new pillow.'], ['Was the room tidy at the end?', 'No, it was not.', 'Yes, it was very clean.', 'There was no room.']],
  c: ['Let’s play [hotel]!', 'Dad is the [guest]. He wants a room.', 'This [pillow] is not comfy. It wiggles!', 'I am a crazy [blanket]. Catch me!', 'Dad needs to [tidy] the room.'],
  o: ['Dad asks for a room.', 'The helper wakes Dad up many times.', 'Bingo is upset and stops playing.', 'Bingo gets to be the crazy pillow.'],
  p: ['How can friends choose a game together?', 'First, you can choose. Next, ______.'] },

{ s: 'bluey-hammerbarn', id: 'nqQsUNl7_Ds', ch: 'bluey', type: 'story', t: 'Hammerbarn (Book Read)', ko: '남의 것이 더 좋아 보일 때', m: '6:42',
  w: [['fence', '울타리', 'it stands between two yards'], ['trolley', '쇼핑 카트', 'you put things in it at a store'], ['yard', '마당', 'the land around a house'], ['swap', '바꾸다', 'to give one thing and get another'], ['husband', '남편', 'a married man'], ['free', '공짜인', 'you do not pay for it']],
  g: [['The family goes to a big store.', 1], ['Bluey is happy with her things right away.', 0], ['Dad makes pizza.', 1]],
  q: [['Why does Dad want to go to Hammerbarn?', 'He wants a pizza oven.', 'He wants a new car.', 'He needs milk.'], ['Where do Bluey and Bingo make their houses?', 'in the trolley', 'in the car', 'in the yard'], ['What are their “husbands”?', 'garden gnomes', 'teddy bears', 'pizza boxes'], ['What does Mom tell Bluey?', 'Be happy with what you have.', 'Buy more things.', 'Take Bingo’s things.'], ['What does Bluey say when Bingo’s pizza is bigger?', 'That’s fine.', 'Give it to me!', 'I want to go home.']],
  c: ['Lucky’s dad talks over the [fence].', 'Mom puts a box in the [trolley].', '“This is my [yard], and that is yours.”', 'Let’s [swap]! You take mine.', 'Things cost money. They are not [free].'],
  o: ['Dad sees a new pizza oven next door.', 'The kids make houses in the trolley.', 'They get to the checkout.', 'Dad cooks pizza at home.'],
  p: ['What do you have that makes you happy?', 'I am happy with my ______ because ______.'] },

{ s: 'bluey-sleepover', id: 'V3r4UWtoN_o', ch: 'bluey', type: 'story', t: 'The Sleepover', ko: '사촌과 함께하는 하룻밤', m: '7:00' },
{ s: 'bluey-dad-baby', id: 'e8ULi9CC6os', ch: 'bluey', type: 'story', t: 'Dad Baby', ko: '아빠와 아기 놀이', m: '7:00' },
{ s: 'bluey-yoga-ball', id: 'vAdXLDVkjVA', ch: 'bluey', type: 'story', t: 'Yoga Ball', ko: '아빠와 요가 공 놀이', m: '7:00' },
{ s: 'bluey-charades', id: 'NbLxoLyPGyc', ch: 'bluey', type: 'story', t: 'Charades (Book Read)', ko: '몸으로 말해요 놀이 그림책', m: '4:40' },
{ s: 'bluey-doctor', id: 'WUiPlXVtEq8', ch: 'bluey', type: 'story', t: 'The Doctor (Book Read)', ko: '병원 놀이 그림책', m: '7:40' },

/* ---------- Homeschool Pop ---------- */
{ s: 'cactus', id: 'PI9tlYxluX0', ch: 'pop', type: 'fact', t: 'Cactus Facts for Kids', ko: '물을 저장하는 식물, 선인장', m: '5:22',
  w: [['cactus', '선인장', 'a plant that stores water'], ['desert', '사막', 'a dry place with little rain'], ['spine', '가시', 'a sharp point on a cactus'], ['store', '저장하다', 'to keep for later'], ['protect', '보호하다', 'to keep safe'], ['dry', '건조한', 'with no water']],
  g: [['A cactus stores water in its body.', 1], ['Cacti grow only in deserts.', 0], ['Some cacti are as tall as trees.', 1]],
  q: [['What do we call more than one cactus?', 'cacti', 'cactos', 'cactum'], ['What does a cactus keep inside?', 'water', 'honey', 'sand'], ['What do the spines do?', 'They protect the cactus.', 'They make flowers.', 'They catch fish.'], ['Where are cacti from?', 'North and South America', 'Antarctica', 'Korea'], ['How many kinds of cacti are there?', 'over 1,500', 'about 15', 'only 150']],
  c: ['A [cactus] is a special plant.', 'Many cacti live in a hot [desert].', 'It can [store] water in its body.', 'Be careful! That [spine] is sharp.', 'Spines [protect] the plant.'],
  o: ['Rain falls on the dry land.', 'The cactus takes in the water.', 'The cactus stores the water inside.', 'The cactus lives through the dry days.'],
  p: ['Draw a cactus and label it. Then write two facts.', 'A cactus can ______. A cactus has ______.'] },

{ s: 'bees', id: 'EnVH4p8nDqs', ch: 'pop', type: 'fact', t: 'Bees for Kids', ko: '작지만 큰일을 하는 꿀벌', m: '8:31',
  w: [['bee', '벌', 'an insect that can make honey'], ['hive', '벌집', 'the home of honeybees'], ['honey', '꿀', 'a sweet food from bees'], ['flower', '꽃', 'a plant part with pretty colors'], ['sting', '쏘다', 'to hurt with a sharp point'], ['queen', '여왕', 'the bee that lays eggs']],
  g: [['There are over 20,000 kinds of bees.', 1], ['Bees live in Antarctica.', 0], ['The queen bee lays eggs.', 1]],
  q: [['What do bees carry from flower to flower?', 'pollen', 'water', 'stones'], ['What shape are the parts of a honeycomb?', 'hexagons', 'circles', 'squares'], ['What is the queen bee’s main job?', 'to lay eggs', 'to clean the hive', 'to sing'], ['Who collects honey from the hive?', 'a beekeeper', 'a doctor', 'a pilot'], ['What should you do when a bee is near?', 'Stay calm.', 'Hit it.', 'Shout at it.']],
  c: ['The [bee] flies to the garden.', 'Pollen sticks to its body at the [flower].', 'Honeybees live in a [hive].', 'They make sweet [honey].', 'Bees may [sting] when they are scared.'],
  o: ['A bee lands on a flower.', 'Pollen sticks to its body.', 'The bee flies to another flower.', 'The pollen helps the plant make seeds.'],
  p: ['How can we help bees?', 'We can help bees. We can ______.'] },

{ s: 'clouds', id: 'dvCa1rjGNH0', ch: 'pop', type: 'fact', t: 'Clouds for Kids', ko: '뭉게구름, 층구름, 새털구름', m: '9:30',
  w: [['cloud', '구름', 'tiny drops of water in the sky'], ['fluffy', '폭신한', 'soft like a pillow'], ['flat', '평평한', 'not round; like a blanket'], ['wispy', '가늘고 성긴', 'thin like a feather'], ['fog', '안개', 'a cloud that touches the ground'], ['rain', '비', 'water that falls from the sky']],
  g: [['Clouds are made of water or ice.', 1], ['Clouds make the Earth hotter in the day.', 0], ['Fog is a kind of cloud.', 1]],
  q: [['What are clouds made of?', 'drops of water or bits of ice', 'cotton', 'smoke only'], ['Which clouds look like pillows?', 'cumulus', 'stratus', 'cirrus'], ['Which clouds are flat like a blanket?', 'stratus', 'cumulus', 'cirrus'], ['Which clouds look like feathers?', 'cirrus', 'stratus', 'cumulus'], ['Water falling from clouds is called ______.', 'precipitation', 'aerosol', 'sunlight']],
  c: ['Look up! I see a white [cloud].', 'Cumulus clouds are [fluffy].', 'Stratus clouds are [flat].', 'Cirrus clouds are [wispy].', 'I cannot see well in the [fog].'],
  o: ['Tiny bits of dust float in the air.', 'Water collects on the dust.', 'A cloud forms, and the drops get heavy.', 'Rain falls to the ground.'],
  p: ['Look at the sky today. What clouds do you see?', 'Today the clouds are ______. I think they are ______ clouds.'] },

{ s: 'adjectives', id: '4jxXnHSbicY', ch: 'pop', type: 'grammar', t: 'Adjectives for Kids', ko: '꾸며 주는 말, 형용사 배우기', m: '8:32',
  w: [['adjective', '형용사', 'a word that describes a noun'], ['noun', '명사', 'a person, place, or thing'], ['tiny', '아주 작은', 'very small'], ['messy', '지저분한', 'not neat'], ['quick', '빠른', 'fast'], ['old', '오래된', 'not new']],
  g: [['An adjective describes a noun.', 1], ['“Desk” is an adjective.', 0], ['A color word can be an adjective.', 1]],
  q: [['What does an adjective describe?', 'a noun', 'a number', 'a letter'], ['Which word is an adjective?', 'happy', 'doctor', 'run'], ['“The quick fox got away.” Which word is the adjective?', 'quick', 'fox', 'got'], ['“He wanted to buy a new car.” Which word is the adjective?', 'new', 'buy', 'car'], ['Which word is a noun?', 'bookstore', 'fancy', 'blue']],
  c: ['A [noun] is a person, place, or thing.', 'An [adjective] tells us more about a noun.', 'The ant is very small. It is a [tiny] ant.', 'Clean up! Your room is [messy].', 'The fox runs fast. It is a [quick] fox.'],
  o: ['Find the noun in the sentence.', 'Ask, “What is it like?”', 'Find the word that describes the noun.', 'Say, “That word is the adjective!”'],
  p: ['Choose one thing in your room. Use three adjectives.', 'My ______ is ______, ______, and ______.'] },

{ s: 'action-verbs', id: 'nxtaLqImKH4', ch: 'pop', type: 'grammar', t: 'Action Verbs for Kids', ko: '움직임을 나타내는 말, 동사', m: '7:51' },
{ s: 'compound-words', id: '82G-ZWzUHhU', ch: 'pop', type: 'grammar', t: 'Compound Words for Kids', ko: '두 낱말이 만나 한 낱말로', m: '7:08' },
{ s: 'liquid-measure', id: 'pCN-IjSo8j0', ch: 'pop', type: 'fact', t: 'Liquid Measurements for Kids', ko: '컵, 파인트, 쿼트, 갤런', m: '8:15' },
{ s: 'primary-colors', id: 'zFzgHsM6V_U', ch: 'pop', type: 'fact', t: 'Primary and Secondary Colors', ko: '기본색과 섞어서 만드는 색', m: '9:04' },
{ s: 'scorpions', id: 'UhjYpF9hZJM', ch: 'pop', type: 'fact', t: 'Scorpions for Kids', ko: '전갈의 생김새와 생활', m: '7:24' }
];
