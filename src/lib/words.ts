// Our own word pool: everyday, cozy and varied (nouns, verbs, adjectives), about 400 words.
const POOL_TEXT = `
amber anchor apple april arrow ash autumn bakery balcony bamboo banner barley basket beacon bell berry bicycle biscuit
blanket blossom bonfire bottle bridge brook brush bubble butter button cabin cable candle canvas canyon carpet castle
cedar cellar chalk cherry chimney cinnamon circle clover cobble cocoa coffee compass copper cottage cotton cradle crayon
crimson crystal curtain daisy dawn desert dew diary dinner dolphin dragon drizzle dusk eagle echo ember engine evening
fabric feather fern ferry fiddle field firefly flannel flute forest fountain frost garden garlic ginger glacier glimmer
glove granite gravel harbor harvest hazel hearth hedge heron hickory hollow honey horizon hush indigo island ivory
jacket jasmine journal jungle kettle kitchen kitten lagoon lantern lavender leaf lemon letter library lilac linen
lighthouse lobster locket lumber maple marble meadow melody midnight mirror moonlight morning mosaic mountain muffin
mustard napkin nectar needle nutmeg oak oatmeal ocean olive orchard otter paddle painter pajama pancake parlor pasture
pebble pepper petal pillow pine pitcher planet plum pocket pond porch potato puddle pumpkin quartz quilt rabbit radish
rainbow raven ribbon river robin rocket saddle saffron sailor sandal scarf season shadow shelf shell silver skillet
sketch slumber snowflake sparrow spice spoon spring squirrel stable starlight stream sugar summer sunrise sweater syrup
teacup thimble thistle thunder timber toast tulip tunnel turtle umbrella valley vanilla velvet village vine violet
walnut waffle waterfall wheat whisper willow window winter wizard wool yarn zephyr
adjust admire arrange balance bargain borrow bounce breathe brighten bundle carry chatter cherish climb collect crumble
dangle decorate delight discover doodle drift dream empty explore fasten flicker fold forgive gather glide gleam grow
hum imagine invite juggle kindle knit laugh linger listen mend mingle nibble nudge observe paint pause pour practice
ponder reach relax remember repair rest ripple roam rustle savor scatter settle shine simmer skip smile snuggle sparkle
stir stitch stroll sway tickle trace tumble twirl unfold unwind wander weave whistle wonder wrap
airy breezy bright calm cheerful clever cozy crisp curious dainty dappled dreamy eager earthy fluffy fragrant friendly
frosty gentle gleaming glowing graceful hearty humble jolly kind lively lovely mellow merry mossy nimble peaceful
playful plush polished quaint quiet radiant rustic scented serene shiny silent silky simple sleepy smooth snowy soft
sparkling steady sunny sweet tender tidy toasty tranquil warm wild windy witty woolly
afternoon alphabet ambition answer attic balloon beginning birthday blueprint brother chapter collection conversation
courage daydream destination document energy envelope everything evidence experiment favorite fortune friendship
gallery history holiday imagination invention journey kindness knowledge landscape lullaby memory message mystery
neighbor notebook outdoors package passport pattern picnic postcard promise puzzle question railway recipe reflection
routine secret skyline souvenir sunshine surprise tradition treasure vacation weekend wisdom
`;
// Easy, friendly everyday words first: short and common, so a test feels good, not like homework.
const EASY_TEXT = `
the and for you are but not all can had her was one our out day get has him his how man new now old see two way who boy
did its let put say she too use add age ago air ask bad bag bed big bit box bus buy car cat cup cut dog dry ear eat egg end
eye fan far fit fly fun gas god got gym hat hit hot ice job key kid lap leg lie lot low map mix net nut pan pen pet pie pig
red rice run sad sea set sit sky sun tea ten tie tip toy try van war wet win yes zoo able also area away baby back ball band
bank base bath beach bear beat beds bike bird blue boat body book boot born both bowl bulb burn busy cake call calm came camp
card care case cash chat city clap clay clean clear clock cloud club coat code cold come cook cool copy corn cost cozy crab
dance dark data date dear deep desk dial diet dish door down draw dream dress drink drive drop duck dust each earn easy edge
else even ever face fact fair fall farm fast feel fell fill film find fine fire fish five flag flat flow food foot form free
fresh from fruit full game gift girl give glad glass goal gold good grass great green grow hair half hand hard have head hear
heart help here high hill hold home hope host hour huge idea into iron jazz join joke jump just keep kind king kiss know lake
lamp land last late lazy lead leaf left lend less life lift like line list live lock long look loud love luck lunch made mail
main make many mark meal mean meet milk mind mint miss moon more most move much name near neat need nest next nice nine none
note once only open over page paint pair park part past path peace pick pink plan plant play plus pool pour pull push quick
quiet race rain read real rest rich ride ring rise road rock roll room rose rule safe said sail salt same sand save seed seem
self sell send shape share sheep shirt shoe shop short show shut side sign silk sing size skin sleep slow small smart smile
snow soft some song soon sort soup space speak spend spoon star stay step stop story sugar sure swim table take talk tall tea
team tell test than thank that them then they thing think this time tiny tool town tree trip true tune turn twin under until
upon used very view visit voice wait walk wall warm wash watch water wave weak week well were what when where which while
white whole wide wild will wind wing wish with wood word work world year yellow young
`;
const POOL = Array.from(
  new Set(
    [...EASY_TEXT.split(/\s+/), ...POOL_TEXT.split(/\s+/).filter((w) => w.length <= 6)].filter(Boolean),
  ),
);

const PUNCT_END = [".", ",", "!", "?", ";", ":"];

export function generateWords(
  count: number,
  opts: { punctuation?: boolean; numbers?: boolean } = {},
): string[] {
  const out: string[] = [];
  let capitalizeNext = !!opts.punctuation;
  for (let i = 0; i < count; i++) {
    let w = POOL[Math.floor(Math.random() * POOL.length)];
    // avoid immediate repeats
    while (out.length && w === out[out.length - 1]) {
      w = POOL[Math.floor(Math.random() * POOL.length)];
    }
    if (opts.numbers && Math.random() < 0.1) {
      w = String(Math.floor(Math.random() * 10000));
    }
    if (opts.punctuation) {
      if (capitalizeNext) w = w[0].toUpperCase() + w.slice(1);
      capitalizeNext = false;
      if (Math.random() < 0.15) {
        const p = PUNCT_END[Math.floor(Math.random() * PUNCT_END.length)];
        w += p;
        if (p === "." || p === "!" || p === "?") capitalizeNext = true;
      }
    }
    out.push(w);
  }
  if (opts.punctuation && !/[.!?]$/.test(out[out.length - 1])) out[out.length - 1] += ".";
  return out;
}

export const QUOTES = [
  "Small steps every day still take you a long way.",
  "A calm mind types faster than a rushed one.",
  "Take a deep breath, smile, and keep going.",
  "The best time to start is right now, so start.",
  "Good things take time, and you are doing just fine.",
  "Read a little, write a little, and learn something new each day.",
  "Be kind to yourself, because everyone makes mistakes when they learn.",
  "A warm cup of tea and a quiet room make for a lovely morning.",
];
