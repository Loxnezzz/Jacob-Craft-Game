// Player skins. A "look" is the small object of choices made in the character customizer; paintSkin() turns it into a
// classic 64x64 pixel skin (or uses a skin file the player loaded), and lookBoxes() adds the 3D extras: hats, big hair,
// capes, wings. The same look drives the third-person body, the first-person arm, the inventory portrait and what other
// players see in multiplayer.
import { box, PAT } from '../mobs/models.js';

// ---------------------------------------------------------------- choices
export const SKIN_TONES = ['#ffe0c8', '#f6cfae', '#e8b98f', '#dba57e', '#c68a5e', '#a86d45', '#87532f', '#643a20', '#46281a', '#8fbf6a', '#7fb4d8', '#b79ad8', '#c9ccd2'];
export const HAIR_COLORS = ['#17120f', '#3a2418', '#6b4428', '#96602f', '#c98f45', '#e8c86a', '#f3e7c0', '#b3431f', '#d8d8dc', '#8a8f98', '#3c7bd6', '#38b06a', '#d24a8e', '#8a4fd0'];
export const EYE_COLORS = ['#5c8f3c', '#3a6aa8', '#6b4428', '#2b1d14', '#7a8a94', '#4cb8c0', '#9a5cc8', '#c83a3a', '#e0a030'];
export const CLOTH_COLORS = ['#35639f', '#b03a3a', '#3b8a4a', '#d0a030', '#7a4fb0', '#e07b2e', '#2ba3a8', '#d45c95', '#ece4d2', '#8d939c', '#4a4f5a', '#1e2026', '#6e4526', '#f4cf48', '#5fd0f0', '#1f5fc0', '#d83030', '#2c7a44', '#f3a8c0', '#46285e', '#c9a27a'];

export const OPTIONS = {
  eyeStyle: [['normal', 'Normal'], ['big', 'Big'], ['sleepy', 'Sleepy'], ['angry', 'Fierce'], ['happy', 'Happy'], ['robot', 'Glowing'], ['wide', 'Wide Awake'], ['sparkle', 'Sparkly'], ['lashes', 'Lashes'], ['cat', 'Cat Eyes'], ['wink', 'Winking'], ['dots', 'Dots'], ['tired', 'Tired'], ['void', 'All One Colour']],
  brows: [['normal', 'Normal'], ['thick', 'Thick'], ['none', 'None'], ['raised', 'Raised'], ['worried', 'Worried'], ['uni', 'Unibrow'], ['slit', 'Slit']],
  mouth: [['smile', 'Smile'], ['flat', 'Serious'], ['grin', 'Big Grin'], ['open', 'Surprised'], ['fangs', 'Fangs'], ['none', 'None'], ['smirk', 'Smirk'], ['frown', 'Frown'], ['tongue', 'Tongue Out'], ['lips', 'Full Lips'], ['gap', 'Gap Tooth'], ['gold', 'Gold Tooth'], ['stitched', 'Stitched']],
  beard: [['none', 'None'], ['stubble', 'Stubble'], ['mustache', 'Moustache'], ['goatee', 'Goatee'], ['full', 'Full Beard'], ['chops', 'Side Chops'], ['handlebar', 'Handlebar'], ['chinstrap', 'Chin Strap'], ['long', 'Long Beard'], ['braided', 'Braided Beard']],
  marks: [['none', 'None'], ['freckles', 'Freckles'], ['blush', 'Blush'], ['scar', 'Scar'], ['paint', 'War Paint'], ['mask', 'Bandit Mask'], ['bandana', 'Bandana'], ['whiskers', 'Whiskers'], ['stars', 'Star Cheeks'], ['hearts', 'Heart Cheeks'], ['tears', 'Tear Drops'], ['stitches', 'Stitches'], ['circuit', 'Circuit Lines'], ['plaster', 'Plaster'], ['stripes', 'Tiger Stripes'], ['moon', 'Forehead Mark'], ['dirt', 'Muddy'], ['clown', 'Clown Paint']],
  hair: [['messy', 'Messy'], ['short', 'Short'], ['buzz', 'Buzz Cut'], ['spiky', 'Spiky'], ['swoop', 'Side Swoop'], ['curly', 'Curly'], ['afro', 'Afro'], ['long', 'Long'], ['ponytail', 'Ponytail'], ['bun', 'Bun'], ['braids', 'Braids'], ['mohawk', 'Mohawk'], ['bald', 'Bald'], ['bangs', 'Bangs'], ['bob', 'Bob'], ['pigtails', 'Pigtails'], ['undercut', 'Undercut'], ['locs', 'Locs'], ['topknot', 'Top Knot'], ['quiff', 'Quiff'], ['bowl', 'Bowl Cut'], ['spacebuns', 'Space Buns'], ['mullet', 'Mullet'], ['flame', 'Flame Hair'], ['cornrows', 'Cornrows']],
  top: [['jacket', 'Open Jacket'], ['tee', 'T-Shirt'], ['long', 'Long Sleeve'], ['hoodie', 'Hoodie'], ['stripes', 'Striped'], ['flannel', 'Flannel'], ['varsity', 'Varsity'], ['suit', 'Suit & Tie'], ['overalls', 'Overalls'], ['ninja', 'Ninja'], ['astronaut', 'Astronaut'], ['robot', 'Robot'], ['tank', 'Tank Top'], ['onesie', 'Onesie'], ['dress', 'Dress'], ['knight', 'Knight'], ['coat', 'Long Coat'], ['vest', 'Vest'], ['puffer', 'Puffer Jacket'], ['jersey', 'Sports Shirt'], ['sweater', 'Knitted Sweater'], ['hawaii', 'Island Shirt'], ['gi', 'Karate Gi'], ['polo', 'Polo'], ['leather', 'Biker Jacket'], ['raincoat', 'Raincoat'], ['royal', 'Royal Robe'], ['bones', 'Skeleton Suit'], ['lab', 'Lab Coat'], ['camo', 'Camo Shirt'], ['space', 'Galaxy Hoodie']],
  emblem: [['none', 'None'], ['star', 'Star'], ['heart', 'Heart'], ['bolt', 'Lightning'], ['skull', 'Skull'], ['smile', 'Smiley'], ['j', 'Letter J'], ['flame', 'Flame'], ['wave', 'Wave'], ['number', 'Number 7'], ['letter', 'Your Letter'], ['moon', 'Moon'], ['leaf', 'Leaf'], ['gem', 'Gem'], ['paw', 'Paw'], ['ghost', 'Ghost'], ['sword', 'Sword'], ['sun', 'Sun'], ['rainbow', 'Rainbow'], ['kabloo', 'Kabloo']],
  legs: [['jeans', 'Jeans'], ['shorts', 'Shorts'], ['track', 'Track Pants'], ['cargo', 'Cargo'], ['ripped', 'Ripped Jeans'], ['armor', 'Plated'], ['skirt', 'Skirt'], ['camo', 'Camo'], ['pajama', 'Pyjamas'], ['stripe', 'Striped'], ['leggings', 'Leggings'], ['kneepads', 'Knee Pads'], ['twotone', 'Two Colours']],
  hat: [['none', 'None'], ['cap', 'Cap'], ['backcap', 'Backwards Cap'], ['beanie', 'Beanie'], ['headphones', 'Headphones'], ['crown', 'Crown'], ['tophat', 'Top Hat'], ['cowboy', 'Cowboy Hat'], ['wizard', 'Wizard Hat'], ['viking', 'Viking Helmet'], ['cat', 'Cat Ears'], ['bunny', 'Bunny Ears'], ['party', 'Party Hat'], ['santa', 'Winter Hat'], ['horns', 'Horns'], ['halo', 'Halo'], ['propeller', 'Propeller Cap'], ['hood', 'Hood'], ['frog', 'Frog Hood'], ['panda', 'Panda Hood'], ['shark', 'Shark Hood'], ['dino', 'Dino Hood'], ['fox', 'Fox Hood'], ['chick', 'Chick Hood'], ['chef', 'Chef Hat'], ['pirate', 'Pirate Hat'], ['helm', 'Knight Helmet'], ['flowers', 'Flower Crown'], ['pumpkin', 'Pumpkin Head'], ['headband', 'Headband'], ['beret', 'Beret'], ['fedora', 'Fedora'], ['hardhat', 'Hard Hat'], ['ushanka', 'Furry Ear Hat'], ['bucket', 'Bucket Hat'], ['antennae', 'Antennae'], ['unicorn', 'Unicorn Horn'], ['bow', 'Big Bow'], ['antlers', 'Antlers'], ['foxears', 'Fox Ears'], ['mushroom', 'Mushroom Cap'], ['space', 'Space Helmet'], ['kabloo', 'Kabloo Lid'], ['laurel', 'Gold Laurel'], ['straw', 'Straw Hat']],
  dye: [['none', 'One Colour'], ['tips', 'Dipped Tips'], ['streaks', 'Streaks'], ['half', 'Half and Half'], ['roots', 'Dark Roots'], ['fringe', 'Front Lock']],
  ears: [['normal', 'Normal'], ['elf', 'Elf'], ['big', 'Big'], ['studs', 'Earrings'], ['none', 'Hidden']],
  nose: [['normal', 'Normal'], ['none', 'None'], ['button', 'Button'], ['big', 'Big'], ['clown', 'Red Nose'], ['snout', 'Snout']],
  pattern: [['none', 'Plain'], ['fade', 'Fade'], ['dots', 'Dots'], ['checks', 'Checks'], ['stars', 'Stars'], ['splash', 'Paint Splash'], ['sash', 'Sash'], ['halves', 'Two Halves'], ['zigzag', 'Zigzag']],
  sleeves: [['auto', 'As Made'], ['none', 'Sleeveless'], ['short', 'Short'], ['long', 'Long'], ['odd', 'Two Colours']],
  hands: [['none', 'Bare'], ['gloves', 'Gloves'], ['fingerless', 'Fingerless'], ['wraps', 'Hand Wraps'], ['bands', 'Wristbands'], ['watch', 'Watch'], ['long', 'Long Gloves'], ['claws', 'Claws'], ['robot', 'Robot Arm']],
  neck: [['none', 'None'], ['scarf', 'Scarf'], ['bowtie', 'Bow Tie'], ['chain', 'Gold Chain'], ['medal', 'Medal'], ['collar', 'Spiked Collar'], ['beads', 'Beads'], ['phones', 'Headphones'], ['kerchief', 'Kerchief']],
  waist: [['auto', 'As Made'], ['none', 'None'], ['belt', 'Belt'], ['tools', 'Tool Belt'], ['sash', 'Cloth Sash'], ['champion', 'Champion Belt'], ['hipbag', 'Hip Bag']],
  shoeStyle: [['plain', 'Plain'], ['sneakers', 'Sneakers'], ['hightops', 'High Tops'], ['boots', 'Boots'], ['rain', 'Rain Boots'], ['sandals', 'Sandals'], ['bare', 'Bare Feet'], ['slippers', 'Bunny Slippers']],
  height: [['normal', 'Normal'], ['small', 'Short'], ['mini', 'Tiny'], ['tall', 'Tall'], ['giant', 'Very Tall']],
  stance: [['normal', 'Relaxed'], ['hero', 'Heroic'], ['cool', 'Cool'], ['bouncy', 'Bouncy'], ['shy', 'Shy']],
  glasses: [['none', 'None'], ['round', 'Round'], ['square', 'Square'], ['shades', 'Shades'], ['goggles', 'Goggles'], ['visor', 'Visor'], ['eyepatch', 'Eyepatch'], ['heart', 'Heart Shades'], ['star', 'Star Shades'], ['monocle', 'Monocle'], ['threed', '3D Glasses'], ['ski', 'Ski Goggles'], ['pixel', 'Cool Pixels']],
  back: [['none', 'None'], ['cape', 'Cape'], ['backpack', 'Backpack'], ['wings', 'Feather Wings'], ['dragon', 'Dragon Wings'], ['jetpack', 'Jetpack'], ['shell', 'Turtle Shell'], ['katanas', 'Twin Blades'], ['guitar', 'Guitar'], ['quiver', 'Quiver'], ['fairy', 'Fairy Wings'], ['bat', 'Bat Wings'], ['butterfly', 'Butterfly Wings'], ['foxtail', 'Fox Tail'], ['cattail', 'Cat Tail'], ['devil', 'Pointy Tail'], ['teddy', 'Teddy Bear'], ['shield', 'Round Shield'], ['scroll', 'Giant Scroll'], ['balloons', 'Balloons'], ['longcape', 'Hero Cape']],
};

export const DEFAULT_LOOK = {
  skin: '#dba57e', eyes: '#5c8f3c', eyeStyle: 'normal', brows: 'normal', mouth: 'smile', beard: 'none', marks: 'freckles',
  hair: 'messy', hairColor: '#6b4428', top: 'jacket', topColor: '#35639f', topColor2: '#ece4d2', emblem: 'none',
  legs: 'jeans', legColor: '#39404f', shoes: '#6e4526', hat: 'none', hatColor: '#b03a3a', glasses: 'none', glassesColor: '#1e2026',
  back: 'none', backColor: '#b03a3a', slim: false, file: null,
  eyes2: null, dye: 'none', hairColor2: '#3c7bd6', beardColor: null, ears: 'normal', nose: 'normal', pattern: 'none', sleeves: 'auto', letter: 'J', hands: 'none', handColor: '#1e2026',
  neck: 'none', neckColor: '#b03a3a', waist: 'auto', waistColor: '#6e4526', shoeStyle: 'plain', height: 'normal', stance: 'normal', paint: null,
};

export const PRESETS = [
  ['Jacob', {}, 'Everyday'],
  ['Skater', { hair: 'swoop', hairColor: '#e8c86a', eyes: '#3a6aa8', top: 'hoodie', topColor: '#d45c95', topColor2: '#f3e7c0', emblem: 'bolt', legs: 'ripped', legColor: '#3a5a86', shoes: '#ece4d2', hat: 'backcap', hatColor: '#1e2026', marks: 'none', mouth: 'grin' }, 'Everyday'],
  ['Astronaut', { hair: 'short', hairColor: '#17120f', skin: '#87532f', eyes: '#2b1d14', top: 'astronaut', topColor: '#ece4d2', topColor2: '#e07b2e', legs: 'track', legColor: '#d8d8dc', shoes: '#8d939c', back: 'jetpack', backColor: '#8d939c', marks: 'none' }, 'Jobs'],
  ['Ninja', { hair: 'ponytail', hairColor: '#17120f', skin: '#f6cfae', eyes: '#6b4428', eyeStyle: 'angry', top: 'ninja', topColor: '#1e2026', topColor2: '#b03a3a', legs: 'cargo', legColor: '#1e2026', shoes: '#1e2026', marks: 'bandana', back: 'katanas', backColor: '#b03a3a', mouth: 'flat' }, 'Heroes'],
  ['Frog hoodie', { hair: 'long', hairColor: '#6b4428', skin: '#f6cfae', eyes: '#5c8f3c', eyeStyle: 'big', top: 'hoodie', topColor: '#5fae4a', topColor2: '#e8f0b8', legs: 'shorts', legColor: '#35639f', shoes: '#ece4d2', hat: 'frog', hatColor: '#5fae4a', marks: 'blush', slim: true }, 'Animals'],
  ['Knight', { hair: 'short', hairColor: '#96602f', skin: '#e8b98f', eyes: '#3a6aa8', top: 'knight', topColor: '#a4abb6', topColor2: '#b03a3a', legs: 'armor', legColor: '#8d939c', shoes: '#6a7078', hat: 'helm', hatColor: '#b03a3a', marks: 'none', mouth: 'flat', back: 'cape', backColor: '#b03a3a' }, 'Heroes'],
  ['Royal', { hair: 'long', hairColor: '#b3431f', skin: '#ffe0c8', eyes: '#4cb8c0', top: 'dress', topColor: '#7a4fb0', topColor2: '#d0a030', legs: 'track', legColor: '#46285e', shoes: '#d0a030', hat: 'crown', hatColor: '#d0a030', back: 'cape', backColor: '#7a4fb0', marks: 'blush', slim: true }, 'Fantasy'],
  ['Panda', { hair: 'curly', hairColor: '#17120f', skin: '#643a20', eyes: '#2b1d14', eyeStyle: 'big', top: 'onesie', topColor: '#1e2026', topColor2: '#f3f1ea', legs: 'track', legColor: '#1e2026', shoes: '#1e2026', hat: 'panda', hatColor: '#f3f1ea', marks: 'none' }, 'Animals'],
  ['Pirate', { hair: 'long', hairColor: '#17120f', skin: '#c68a5e', eyes: '#6b4428', top: 'vest', topColor: '#7a2020', topColor2: '#d0a030', legs: 'ripped', legColor: '#4a4f5a', shoes: '#1e2026', hat: 'pirate', hatColor: '#1e2026', glasses: 'eyepatch', beard: 'full', marks: 'none', mouth: 'grin' }, 'Fantasy'],
  ['Farmer', { hair: 'braids', hairColor: '#c98f45', skin: '#e8b98f', top: 'overalls', topColor: '#b03a3a', topColor2: '#3a5a86', legs: 'jeans', legColor: '#3a5a86', shoes: '#6e4526', hat: 'cowboy', hatColor: '#c98f45' }, 'Jobs'],
  ['Robot', { skin: '#8d939c', hair: 'bald', eyes: '#4cb8c0', eyeStyle: 'robot', brows: 'none', mouth: 'none', marks: 'none', top: 'robot', topColor: '#8d939c', topColor2: '#e07b2e', legs: 'armor', legColor: '#6a7078', shoes: '#4a4f5a', hat: 'headphones', hatColor: '#e07b2e' }, 'Fantasy'],
  ['Shark onesie', { hair: 'messy', hairColor: '#3c7bd6', skin: '#dba57e', eyes: '#3a6aa8', eyeStyle: 'happy', top: 'onesie', topColor: '#5a86a8', topColor2: '#eef2f4', legs: 'track', legColor: '#5a86a8', shoes: '#49708e', hat: 'shark', hatColor: '#5a86a8', marks: 'none', mouth: 'grin' }, 'Animals'],
  ['Wizard', { hair: 'long', hairColor: '#d8d8dc', skin: '#f6cfae', eyes: '#9a5cc8', beard: 'full', brows: 'thick', top: 'coat', topColor: '#3a3fa0', topColor2: '#d0a030', legs: 'track', legColor: '#2a2d70', shoes: '#6e4526', hat: 'wizard', hatColor: '#3a3fa0', marks: 'none' }, 'Fantasy'],
  ['Dragon kid', { skin: '#8fbf6a', hair: 'mohawk', hairColor: '#38b06a', eyes: '#e0a030', eyeStyle: 'angry', mouth: 'fangs', top: 'varsity', topColor: '#1e2026', topColor2: '#38b06a', emblem: 'flame', legs: 'cargo', legColor: '#2a303d', shoes: '#b03a3a', hat: 'horns', hatColor: '#ece4d2', back: 'dragon', backColor: '#38b06a', marks: 'none' }, 'Heroes'],
  ['Gamer', { hair: 'messy', hairColor: '#17120f', skin: '#a86d45', eyes: '#38b06a', top: 'hoodie', topColor: '#1e2026', topColor2: '#38e07a', emblem: 'number', legs: 'track', legColor: '#1e2026', shoes: '#38b06a', hat: 'headphones', hatColor: '#38b06a', marks: 'none' }, 'Everyday'],
  ['Fox', { hair: 'bun', hairColor: '#b3431f', skin: '#ffe0c8', eyes: '#6b4428', eyeStyle: 'big', top: 'onesie', topColor: '#d8752e', topColor2: '#f6ead8', legs: 'track', legColor: '#d8752e', shoes: '#3a2418', hat: 'fox', hatColor: '#d8752e', marks: 'freckles', slim: true }, 'Animals'],
  ['Superhero', { hair: 'swoop', hairColor: '#17120f', skin: '#c68a5e', eyes: '#3a6aa8', eyeStyle: 'angry', top: 'long', topColor: '#1f5fc0', topColor2: '#e8b820', emblem: 'bolt', legs: 'track', legColor: '#1f5fc0', shoes: '#d83030', marks: 'mask', back: 'cape', backColor: '#d83030', mouth: 'smile' }, 'Heroes'],
  ['Chef', { hair: 'short', hairColor: '#3a2418', skin: '#e8b98f', eyes: '#6b4428', beard: 'mustache', top: 'coat', topColor: '#f3f1ea', topColor2: '#d83030', legs: 'track', legColor: '#4a4f5a', shoes: '#1e2026', hat: 'chef', hatColor: '#f3f1ea', marks: 'blush' }, 'Jobs'],
  ['Dino', { hair: 'buzz', hairColor: '#6b4428', skin: '#87532f', eyes: '#2b1d14', eyeStyle: 'happy', top: 'onesie', topColor: '#3b9a5a', topColor2: '#f0dc88', legs: 'track', legColor: '#3b9a5a', shoes: '#2c7a44', hat: 'dino', hatColor: '#3b9a5a', marks: 'none', mouth: 'grin' }, 'Animals'],
  ['Rock star', { hair: 'mohawk', hairColor: '#d24a8e', skin: '#ffe0c8', eyes: '#3a6aa8', top: 'jacket', topColor: '#1e2026', topColor2: '#d45c95', emblem: 'skull', legs: 'ripped', legColor: '#2a303d', shoes: '#b03a3a', glasses: 'shades', marks: 'none', mouth: 'flat' }, 'Everyday'],
  ['Garden', { hair: 'long', hairColor: '#e8c86a', skin: '#f6cfae', eyes: '#5c8f3c', top: 'dress', topColor: '#f3a8c0', topColor2: '#f6f2e4', legs: 'track', legColor: '#f3a8c0', shoes: '#b8708c', hat: 'flowers', hatColor: '#f07a9a', marks: 'blush', slim: true }, 'Everyday'],
  ['Explorer', { hair: 'ponytail', hairColor: '#3a2418', skin: '#a86d45', eyes: '#6b4428', top: 'vest', topColor: '#7a6a3c', topColor2: '#c8a860', legs: 'cargo', legColor: '#8a7a50', shoes: '#6e4526', hat: 'cowboy', hatColor: '#8a6a3c', back: 'backpack', backColor: '#5a6a3a', marks: 'none', slim: true }, 'Jobs'],
  ['Spook', { skin: '#b79ad8', hair: 'spiky', hairColor: '#17120f', eyes: '#e0a030', eyeStyle: 'robot', mouth: 'fangs', brows: 'none', top: 'coat', topColor: '#1e2026', topColor2: '#7a4fb0', legs: 'ripped', legColor: '#2a2430', shoes: '#1e2026', hat: 'pumpkin', hatColor: '#e07b2e', marks: 'none' }, 'Fantasy'],
  ['Snow day', { hair: 'braids', hairColor: '#17120f', skin: '#c68a5e', eyes: '#2b1d14', top: 'puffer', topColor: '#4cb0d8', topColor2: '#f3f1ea', legs: 'track', legColor: '#35506e', shoes: '#ece4d2', hat: 'beanie', hatColor: '#d45c95', marks: 'blush', slim: true }, 'Everyday'],
  ['Zombie', { skin: '#8fbf6a', hair: 'bald', eyes: '#1e2026', eyeStyle: 'sleepy', mouth: 'open', brows: 'none', top: 'tee', topColor: '#3c8c96', topColor2: '#2a5a60', legs: 'ripped', legColor: '#45408a', shoes: '#4a4f5a', marks: 'scar' }, 'Fantasy'],
  ['Angel', { hair: 'curly', hairColor: '#f3e7c0', skin: '#643a20', eyes: '#e0a030', top: 'dress', topColor: '#f3f1ea', topColor2: '#d0a030', legs: 'track', legColor: '#ece4d2', shoes: '#d0a030', hat: 'halo', hatColor: '#d0a030', back: 'wings', backColor: '#f6f4ee', marks: 'none', slim: true }, 'Fantasy'],
  ['Viking', { hair: 'braids', hairColor: '#c98f45', skin: '#f6cfae', eyes: '#3a6aa8', beard: 'full', brows: 'thick', top: 'vest', topColor: '#6e4526', topColor2: '#8d939c', legs: 'cargo', legColor: '#5a4a34', shoes: '#3a2418', hat: 'viking', hatColor: '#8d939c', marks: 'none', mouth: 'flat' }, 'Heroes'],
  ['Diver', { hair: 'short', hairColor: '#96602f', skin: '#dba57e', eyes: '#4cb8c0', top: 'long', topColor: '#1e2a38', topColor2: '#2ba3a8', emblem: 'wave', legs: 'track', legColor: '#1e2a38', shoes: '#e0a030', glasses: 'goggles', glassesColor: '#2ba3a8', back: 'jetpack', backColor: '#e0a030', marks: 'none' }, 'Jobs'],
  ['Chick', { hair: 'swoop', hairColor: '#c98f45', skin: '#ffe0c8', eyes: '#2b1d14', eyeStyle: 'big', top: 'onesie', topColor: '#f4cf48', topColor2: '#fff2c0', legs: 'track', legColor: '#f4cf48', shoes: '#e88a2a', hat: 'chick', hatColor: '#f4cf48', marks: 'blush', mouth: 'open' }, 'Animals'],
  ['Agent', { hair: 'afro', hairColor: '#17120f', skin: '#643a20', eyes: '#2b1d14', top: 'suit', topColor: '#1e2026', topColor2: '#b03a3a', legs: 'track', legColor: '#1e2026', shoes: '#1e2026', glasses: 'shades', glassesColor: '#1e2026', marks: 'none', mouth: 'flat' }, 'Jobs'],
  ['Cat', { hair: 'short', hairColor: '#8a4fd0', skin: '#f6cfae', eyes: '#9a5cc8', eyeStyle: 'happy', top: 'stripes', topColor: '#1e2026', topColor2: '#8a4fd0', legs: 'ripped', legColor: '#1e2026', shoes: '#8a4fd0', hat: 'cat', hatColor: '#1e2026', marks: 'blush', slim: true }, 'Animals'],
  ['Lumberjack', { hair: 'short', hairColor: '#6b4428', skin: '#dba57e', eyes: '#5c8f3c', beard: 'full', brows: 'thick', top: 'flannel', topColor: '#b03a3a', topColor2: '#1e2026', legs: 'jeans', legColor: '#35506e', shoes: '#6e4526', hat: 'beanie', hatColor: '#35506e', marks: 'none' }, 'Jobs'],
  ['Kabloo fan', { hair: 'messy', hairColor: '#3c7bd6', skin: '#f6cfae', eyes: '#3a6aa8', eyeStyle: 'wide', top: 'hoodie', topColor: '#2a5ad0', topColor2: '#8fd0ff', emblem: 'kabloo', legs: 'track', legColor: '#1e2a50', shoes: '#2a5ad0', shoeStyle: 'hightops', hat: 'kabloo', hatColor: '#2a5ad0', marks: 'none', mouth: 'gap', hands: 'fingerless', handColor: '#1e2a50' }, 'Everyday'],
  ['Skate park', { hair: 'undercut', hairColor: '#17120f', dye: 'fringe', hairColor2: '#38e07a', skin: '#a86d45', eyes: '#6b4428', brows: 'slit', mouth: 'smirk', top: 'tee', topColor: '#ece4d2', topColor2: '#d45c95', pattern: 'splash', sleeves: 'short', legs: 'shorts', legColor: '#4a4f5a', shoeStyle: 'hightops', shoes: '#d45c95', hat: 'none', marks: 'plaster', neck: 'phones', neckColor: '#38e07a', hands: 'bands', handColor: '#38e07a', stance: 'cool', ears: 'studs' }, 'Everyday'],
  ['Bookworm', { hair: 'bob', hairColor: '#96602f', skin: '#ffe0c8', eyes: '#5c8f3c', eyeStyle: 'lashes', top: 'sweater', topColor: '#c98f45', topColor2: '#f3e7c0', legs: 'skirt', legColor: '#6e4526', shoeStyle: 'boots', shoes: '#4a3020', glasses: 'round', glassesColor: '#3a2418', marks: 'freckles', neck: 'scarf', neckColor: '#2c7a44', slim: true, back: 'backpack', backColor: '#b03a3a' }, 'Everyday'],
  ['Beach day', { hair: 'locs', hairColor: '#3a2418', dye: 'tips', hairColor2: '#e8c86a', skin: '#643a20', eyes: '#2b1d14', mouth: 'grin', top: 'hawaii', topColor: '#2ba3a8', topColor2: '#f4cf48', legs: 'shorts', legColor: '#e07b2e', shoeStyle: 'sandals', shoes: '#6e4526', glasses: 'shades', hat: 'straw', hatColor: '#d83030', marks: 'none', neck: 'beads', neckColor: '#f3a8c0' }, 'Everyday'],
  ['Pop star', { hair: 'pigtails', hairColor: '#d24a8e', dye: 'half', hairColor2: '#5fd0f0', skin: '#f6cfae', eyes: '#d24a8e', eyes2: '#4cb8c0', eyeStyle: 'sparkle', top: 'space', topColor: '#3a2468', topColor2: '#d45c95', legs: 'skirt', legColor: '#7a4fb0', shoeStyle: 'boots', shoes: '#f3a8c0', marks: 'stars', glasses: 'none', hat: 'bow', hatColor: '#d45c95', hands: 'long', handColor: '#7a4fb0', stance: 'bouncy', slim: true }, 'Everyday'],
  ['Champion', { hair: 'mullet', hairColor: '#e8c86a', skin: '#dba57e', eyes: '#3a6aa8', brows: 'thick', beard: 'handlebar', top: 'tank', topColor: '#d83030', topColor2: '#f4cf48', legs: 'twotone', legColor: '#1f5fc0', shoeStyle: 'boots', shoes: '#f4cf48', waist: 'champion', hands: 'wraps', hat: 'headband', hatColor: '#1f5fc0', marks: 'none', stance: 'hero', height: 'tall', mouth: 'grin' }, 'Heroes'],
  ['Karate', { hair: 'topknot', hairColor: '#17120f', skin: '#e8b98f', eyes: '#2b1d14', eyeStyle: 'angry', mouth: 'flat', top: 'gi', topColor: '#ece4d2', topColor2: '#1e2026', legs: 'track', legColor: '#ece4d2', shoeStyle: 'bare', hands: 'wraps', hat: 'headband', hatColor: '#d83030', marks: 'none', back: 'scroll', backColor: '#2c7a44' }, 'Heroes'],
  ['Storm hero', { hair: 'flame', hairColor: '#f3e7c0', dye: 'tips', hairColor2: '#5fd0f0', skin: '#87532f', eyes: '#5fd0f0', eyeStyle: 'robot', mouth: 'flat', top: 'long', topColor: '#1e2a50', topColor2: '#5fd0f0', pattern: 'zigzag', legs: 'leggings', legColor: '#1e2a50', shoeStyle: 'boots', shoes: '#5fd0f0', hands: 'gloves', handColor: '#5fd0f0', waist: 'belt', waistColor: '#f4cf48', back: 'longcape', backColor: '#1f5fc0', marks: 'circuit', stance: 'hero' }, 'Heroes'],
  ['Cyborg', { hair: 'undercut', hairColor: '#d8d8dc', skin: '#c68a5e', eyes: '#6b4428', eyes2: '#d83030', eyeStyle: 'void', top: 'leather', topColor: '#1e2026', topColor2: '#4a4f5a', legs: 'kneepads', legColor: '#2a303d', shoeStyle: 'boots', shoes: '#4a4f5a', hands: 'robot', handColor: '#5fd0f0', marks: 'circuit', mouth: 'flat', neck: 'collar', neckColor: '#1e2026' }, 'Heroes'],
  ['Scientist', { hair: 'flame', hairColor: '#d8d8dc', skin: '#f6cfae', eyes: '#38b06a', eyeStyle: 'wide', brows: 'raised', mouth: 'gap', beard: 'mustache', top: 'lab', topColor: '#d83030', topColor2: '#35639f', legs: 'track', legColor: '#4a4f5a', shoeStyle: 'plain', shoes: '#1e2026', glasses: 'round', glassesColor: '#4a4f5a', hands: 'gloves', handColor: '#5fd0f0', marks: 'none' }, 'Jobs'],
  ['Builder', { hair: 'short', hairColor: '#3a2418', skin: '#a86d45', eyes: '#6b4428', beard: 'chinstrap', top: 'tee', topColor: '#e07b2e', topColor2: '#f4cf48', pattern: 'sash', legs: 'jeans', legColor: '#35506e', shoeStyle: 'boots', shoes: '#c9a27a', hat: 'hardhat', hatColor: '#f4cf48', waist: 'tools', waistColor: '#6e4526', hands: 'gloves', handColor: '#c9a27a', marks: 'dirt' }, 'Jobs'],
  ['Footballer', { hair: 'cornrows', hairColor: '#17120f', skin: '#643a20', eyes: '#2b1d14', top: 'jersey', topColor: '#2c7a44', topColor2: '#f4cf48', emblem: 'number', legs: 'shorts', legColor: '#ece4d2', shoeStyle: 'sneakers', shoes: '#f4cf48', marks: 'none', mouth: 'grin', hands: 'bands', handColor: '#ece4d2', back: 'none', stance: 'bouncy' }, 'Jobs'],
  ['Musician', { hair: 'quiff', hairColor: '#17120f', skin: '#e8b98f', eyes: '#3a6aa8', beard: 'stubble', top: 'leather', topColor: '#1e2026', topColor2: '#ece4d2', legs: 'ripped', legColor: '#1e2026', shoeStyle: 'boots', shoes: '#1e2026', back: 'guitar', backColor: '#b03a3a', glasses: 'star', glassesColor: '#d0a030', marks: 'none', mouth: 'smirk', neck: 'chain', stance: 'cool' }, 'Jobs'],
  ['Tiger', { hair: 'spiky', hairColor: '#e07b2e', dye: 'streaks', hairColor2: '#1e2026', skin: '#e8a050', eyes: '#38b06a', eyeStyle: 'cat', mouth: 'fangs', top: 'tank', topColor: '#1e2026', topColor2: '#e07b2e', legs: 'shorts', legColor: '#4a4f5a', shoeStyle: 'bare', hat: 'cat', hatColor: '#e07b2e', marks: 'stripes', hands: 'claws', handColor: '#e07b2e', back: 'cattail', backColor: '#e07b2e' }, 'Animals'],
  ['Kitsune', { hair: 'long', hairColor: '#f3e7c0', dye: 'tips', hairColor2: '#e07b2e', skin: '#ffe0c8', eyes: '#e0a030', eyeStyle: 'cat', top: 'gi', topColor: '#b03a3a', topColor2: '#ece4d2', legs: 'skirt', legColor: '#ece4d2', shoeStyle: 'sandals', shoes: '#b03a3a', hat: 'foxears', hatColor: '#e07b2e', marks: 'whiskers', back: 'foxtail', backColor: '#e07b2e', slim: true }, 'Animals'],
  ['Piglet', { hair: 'bald', skin: '#f3a8b8', eyes: '#2b1d14', eyeStyle: 'dots', brows: 'none', nose: 'snout', mouth: 'smile', ears: 'big', top: 'overalls', topColor: '#5fd0f0', topColor2: '#35639f', legs: 'jeans', legColor: '#35639f', shoeStyle: 'rain', shoes: '#f4cf48', hat: 'straw', hatColor: '#d83030', marks: 'dirt', height: 'small' }, 'Animals'],
  ['Elf ranger', { hair: 'braids', hairColor: '#f3e7c0', skin: '#ffe0c8', eyes: '#38b06a', ears: 'elf', top: 'vest', topColor: '#2c7a44', topColor2: '#d0a030', legs: 'leggings', legColor: '#6e4526', shoeStyle: 'boots', shoes: '#4a3020', hat: 'laurel', back: 'quiver', backColor: '#6e4526', marks: 'moon', hands: 'fingerless', handColor: '#6e4526', waist: 'sash', waistColor: '#d0a030', slim: true }, 'Fantasy'],
  ['Dwarf', { hair: 'long', hairColor: '#b3431f', skin: '#e8b98f', eyes: '#3a6aa8', brows: 'thick', nose: 'big', beard: 'braided', top: 'knight', topColor: '#6a7078', topColor2: '#6e4526', legs: 'armor', legColor: '#4a4f5a', shoeStyle: 'boots', shoes: '#4a3020', hat: 'viking', hatColor: '#8d939c', back: 'shield', backColor: '#b03a3a', marks: 'none', height: 'small', stance: 'hero' }, 'Fantasy'],
  ['Fairy', { hair: 'spacebuns', hairColor: '#d24a8e', dye: 'streaks', hairColor2: '#f3a8c0', skin: '#87532f', eyes: '#9a5cc8', eyeStyle: 'sparkle', ears: 'elf', top: 'dress', topColor: '#8fd0a0', topColor2: '#f4cf48', legs: 'track', legColor: '#8fd0a0', shoeStyle: 'slippers', shoes: '#f3a8c0', back: 'fairy', backColor: '#5fd0f0', hat: 'flowers', hatColor: '#f3a8c0', marks: 'stars', height: 'mini', slim: true }, 'Fantasy'],
  ['Skeleton', { skin: '#ece8dc', hair: 'bald', eyes: '#1e2026', eyeStyle: 'void', brows: 'none', nose: 'none', ears: 'none', mouth: 'stitched', top: 'bones', topColor: '#1e2026', topColor2: '#ece4d2', legs: 'track', legColor: '#1e2026', hat: 'tophat', hatColor: '#7a4fb0', marks: 'none', neck: 'bowtie', neckColor: '#7a4fb0' }, 'Fantasy'],
  ['Trickster', { hair: 'spiky', hairColor: '#38b06a', skin: '#ffe0c8', eyes: '#3a6aa8', marks: 'clown', nose: 'clown', mouth: 'smile', top: 'suit', topColor: '#7a4fb0', topColor2: '#f4cf48', legs: 'twotone', legColor: '#d83030', shoes: '#d83030', hat: 'party', hatColor: '#f4cf48', neck: 'bowtie', neckColor: '#d83030', back: 'balloons', backColor: '#d83030', stance: 'bouncy' }, 'Fantasy'],
  ['Royal ruler', { hair: 'locs', hairColor: '#17120f', skin: '#46281a', eyes: '#2b1d14', mouth: 'lips', beard: 'none', top: 'royal', topColor: '#b03a3a', topColor2: '#ece4d2', legs: 'track', legColor: '#46285e', shoeStyle: 'boots', shoes: '#d0a030', hat: 'crown', marks: 'none', neck: 'medal', neckColor: '#1f5fc0', stance: 'hero', ears: 'studs', height: 'tall' }, 'Fantasy'],
  ['Little devil', { hair: 'bangs', hairColor: '#17120f', dye: 'tips', hairColor2: '#d83030', skin: '#d86a5a', eyes: '#f4cf48', eyeStyle: 'cat', mouth: 'fangs', top: 'hoodie', topColor: '#1e2026', topColor2: '#d83030', pattern: 'fade', legs: 'ripped', legColor: '#1e2026', shoeStyle: 'sneakers', shoes: '#d83030', hat: 'horns', hatColor: '#4a1a1a', back: 'devil', backColor: '#b03a3a', marks: 'none', height: 'small' }, 'Fantasy'],
  ['Toadstool', { hair: 'bowl', hairColor: '#f3e7c0', skin: '#f6cfae', eyes: '#6b4428', eyeStyle: 'big', nose: 'button', top: 'raincoat', topColor: '#f4cf48', topColor2: '#d83030', legs: 'pajama', legColor: '#3b8a4a', shoeStyle: 'rain', shoes: '#d83030', hat: 'mushroom', hatColor: '#d83030', marks: 'blush', back: 'teddy', backColor: '#96602f', height: 'mini' }, 'Fantasy'],
];

const HEX = /^#[0-9a-f]{6}$/i;
export const HEIGHTS = { mini: 0.76, small: 0.88, normal: 1, tall: 1.05, giant: 1.1 };
// Pixels painted by hand sit on top of everything else, five letters each: two for the place on the 64x64 skin, three for the colour.
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
export function readPaint(s) {
  const m = new Map(); if (!s) return m;
  for (let i = 0; i + 4 < s.length; i += 5) { const n = [0, 1, 2, 3, 4].map(k => B64.indexOf(s[i + k])); m.set(n[0] * 64 + n[1], [n[2] * 255 / 63, n[3] * 255 / 63, n[4] * 255 / 63]); }
  return m;
}
export function writePaint(m) { let s = ''; for (const [p, c] of m) s += B64[p >> 6] + B64[p & 63] + c.map(v => B64[Math.round(v * 63 / 255)]).join(''); return s || null; }
const withPaint = (data, paint) => { for (const [p, c] of readPaint(paint)) { data[p * 4] = c[0]; data[p * 4 + 1] = c[1]; data[p * 4 + 2] = c[2]; data[p * 4 + 3] = 255; } return data; };
// anything that is not a known choice falls back to the default (looks also arrive from other players)
export function normalizeLook(q) {
  const o = Object.assign({}, DEFAULT_LOOK);
  if (!q || typeof q !== 'object') return o;
  for (const k in DEFAULT_LOOK) {
    const v = q[k];
    if (OPTIONS[k]) { if (OPTIONS[k].some(c => c[0] === v)) o[k] = v; }
    else if (k === 'slim') o.slim = !!v;
    else if (k === 'paint') { if (typeof v === 'string' && v && v.length <= 20480 && v.length % 5 === 0 && /^[A-Za-z0-9+/]+$/.test(v)) o.paint = v; }
    else if (k === 'letter') { if (typeof v === 'string' && /^[A-Z0-9]$/.test(v)) o.letter = v; }
    else if (k === 'eyes2' || k === 'beardColor') o[k] = typeof v === 'string' && HEX.test(v) ? v.toLowerCase() : null;   // null: the same as the main colour
    else if (k === 'file') o.file = typeof v === 'string' && v.length < 40000 && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(v) ? v : null;
    else if (typeof v === 'string' && HEX.test(v)) o[k] = v.toLowerCase();
  }
  return o;
}
export function randomLook(rng = Math.random) {
  const pick = (a) => a[Math.floor(rng() * a.length)], o = {};
  for (const k in OPTIONS) o[k] = pick(OPTIONS[k])[0];
  for (const [k, l] of [['skin', SKIN_TONES.slice(0, 9)], ['eyes', EYE_COLORS], ['hairColor', HAIR_COLORS], ['topColor', CLOTH_COLORS], ['topColor2', CLOTH_COLORS], ['legColor', CLOTH_COLORS], ['shoes', CLOTH_COLORS], ['hatColor', CLOTH_COLORS], ['glassesColor', CLOTH_COLORS], ['backColor', CLOTH_COLORS]]) o[k] = pick(l);
  // most people are not wearing everything at once
  if (rng() < 0.45) o.hat = 'none'; if (rng() < 0.6) o.glasses = 'none'; if (rng() < 0.5) o.back = 'none'; if (rng() < 0.6) o.beard = 'none'; if (rng() < 0.5) o.marks = 'none';
  if (o.eyeStyle === 'robot' && rng() < 0.8) o.eyeStyle = 'normal';
  if (o.mouth === 'none') o.mouth = 'smile';
  for (const [k, l] of [['hairColor2', HAIR_COLORS], ['neckColor', CLOTH_COLORS], ['handColor', CLOTH_COLORS], ['waistColor', CLOTH_COLORS]]) o[k] = pick(l);
  for (const [k, chance] of [['dye', 0.65], ['ears', 0.7], ['nose', 0.75], ['pattern', 0.6], ['sleeves', 0.8], ['hands', 0.55], ['neck', 0.55], ['waist', 0.75], ['height', 0.6], ['stance', 0.5]]) if (rng() < chance) o[k] = DEFAULT_LOOK[k];
  if (o.eyeStyle === 'void' && rng() < 0.8) o.eyeStyle = 'sparkle'; if ((o.marks === 'clown' || o.marks === 'dirt') && rng() < 0.8) o.marks = 'none';
  if (rng() < 0.12) o.eyes2 = pick(EYE_COLORS); o.letter = pick([...'ABCDEFGHIJKLMNOPQRSTUVWXYZ']);
  return normalizeLook(o);
}

// ---------------------------------------------------------------- 64x64 layout: [u, v, width, height, depth]
export function skinLayout(slim) {
  const a = slim ? 3 : 4;
  return {
    head: [0, 0, 8, 8, 8], hat: [32, 0, 8, 8, 8], body: [16, 16, 8, 12, 4], jacket: [16, 32, 8, 12, 4],
    armR: [40, 16, a, 12, 4], sleeveR: [40, 32, a, 12, 4], armL: [32, 48, a, 12, 4], sleeveL: [48, 48, a, 12, 4],
    legR: [0, 16, 4, 12, 4], pantR: [0, 32, 4, 12, 4], legL: [16, 48, 4, 12, 4], pantL: [0, 48, 4, 12, 4],
  };
}
export const faceRect = ([u, v, w, h, d], f) => f === 'front' ? [u + d, v + d, w, h] : f === 'right' ? [u, v + d, d, h] : f === 'left' ? [u + d + w, v + d, d, h]
  : f === 'back' ? [u + 2 * d + w, v + d, w, h] : f === 'top' ? [u + d, v, w, d] : [u + d + w, v, w, d];
const SIDES = ['front', 'right', 'back', 'left'];

const rgb = (h) => { const v = parseInt(h.slice(1), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; };
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const lum = (c) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
const hash = (x, y) => { let n = Math.imul(x * 374761393 + y * 668265263, 1274126177); n ^= n >>> 13; n = Math.imul(n, 1103515245); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };

class Painter {
  constructor(slim) { this.L = skinLayout(slim); this.d = new Uint8ClampedArray(64 * 64 * 4); }
  // x from the left and y from the top of a face, exactly as it looks when you face that side
  px(part, face, x, y, c, vary = 0.09) {
    const [u, v, w, h] = faceRect(this.L[part], face);
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const X = u + x, Y = v + y, i = (Y * 64 + X) * 4, k = 1 + (hash(X, Y) - 0.5) * vary;
    this.d[i] = c[0] * k; this.d[i + 1] = c[1] * k; this.d[i + 2] = c[2] * k; this.d[i + 3] = 255;
  }
  rect(part, face, x0, y0, x1, y1, c, vary) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.px(part, face, x, y, c, vary); }
  // a band running right round a part, slightly shaded at the sides and the back
  band(part, y0, y1, c, vary) {
    const [, , w, , d] = this.L[part];
    for (const f of SIDES) this.rect(part, f, 0, y0, (f === 'front' || f === 'back' ? w : d) - 1, y1, f === 'front' ? c : mul(c, f === 'back' ? 0.95 : 0.9), vary);
  }
  cap(part, face, c, vary) { const [, , w, h] = faceRect(this.L[part], face); this.rect(part, face, 0, 0, w - 1, h - 1, c, vary); }
  all(part, c, vary) { this.band(part, 0, this.L[part][3] - 1, c, vary); this.cap(part, 'top', mul(c, 1.05), vary); this.cap(part, 'bottom', mul(c, 0.72), vary); }
  clear(part, y0, y1) { for (const f of SIDES) { const [u, v, w] = faceRect(this.L[part], f); for (let y = y0; y <= y1; y++) for (let x = 0; x < w; x++) this.d[((v + y) * 64 + u + x) * 4 + 3] = 0; } }
  // run a rule over the painted pixels of a part: fn(x, y, face, [r, g, b]) gives a new colour or nothing
  each(part, faces, fn) { for (const f of faces) { const [u, v, w, h] = faceRect(this.L[part], f); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = ((v + y) * 64 + u + x) * 4; if (!this.d[i + 3]) continue; const c = fn(x, y, f, [this.d[i], this.d[i + 1], this.d[i + 2]]); if (c) this.px(part, f, x, y, c, 0.06); } } }
  // rows of letters painted on a face: each letter is a key of `pal`, a space leaves the pixel alone
  art(part, face, x, y, rows, pal, vary = 0.05) { rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (pal[r[i]]) this.px(part, face, x + i, y + j, pal[r[i]], vary); }); }
}

const EMBLEM = {
  star: ['  y  ', 'yyyyy', ' yyy ', ' y y '], heart: ['r r', 'rrr', ' r '].map(s => ' ' + s), bolt: ['  y', ' yy', 'yy ', ' y '].map(s => ' ' + s),
  skull: ['www', 'kwk', 'www', 'w w'].map(s => ' ' + s), smile: ['yyyy', 'kyyk', 'yyyy', 'ykky'], j: [' ww', '  w', 'w w', ' w '].map(s => ' ' + s),
  flame: ['  o ', ' oy ', 'oyyo', ' yy '], wave: ['  bb', ' b  ', 'bb b', 'bbbb'], moon: [' yy', 'yy ', 'yy ', ' yy'].map(s => ' ' + s), leaf: ['  gg', ' ggG', ' gGg', ' g  '], gem: [' cc ', 'cwcc', 'cccC', ' cC '],
  paw: ['w ww', 'w  w', ' ww ', ' ww '], ghost: [' ww ', 'wkkw', 'wwww', 'w ww'], sword: ['   w', '  w ', 'yw  ', 'oy  '], sun: ['y yy', ' yy ', 'yyyy', ' y y'], rainbow: [' rr ', 'ryyr', 'ybby', 'b  b'], kabloo: ['bbbb', 'kbbk', 'bwwb', 'bbbb'], number: ['www', '  w', ' w ', ' w '].map(s => ' ' + s),
};

// a tiny alphabet for names on shirts: five rows of three, one digit per row (4 2 1 from the left)
const LETTERS = { A: '25755', B: '65656', C: '34443', D: '65556', E: '74647', F: '74644', G: '34553', H: '55755', I: '72227', J: '11152', K: '55655', L: '44447', M: '57755', N: '65555', O: '75557', P: '65644', Q: '75573', R: '65655', S: '34216', T: '72222', U: '55557', V: '55552', W: '55775', X: '55255', Y: '55222', Z: '71247', 0: '75557', 1: '26227', 2: '61247', 3: '61216', 4: '55711', 5: '74616', 6: '34757', 7: '71122', 8: '75757', 9: '75716' };

export function paintSkin(look) {
  const o = normalizeLook(look), P = new Painter(o.slim);
  const sk = rgb(o.skin), skD = mul(sk, 0.86), skDD = mul(sk, 0.68), hr = rgb(o.hairColor);
  const aw = P.L.armR[2];

  // ---- bare body
  P.all('head', sk, 0.05); P.cap('head', 'bottom', skD);
  P.all('body', sk, 0.05);
  for (const s of ['R', 'L']) { P.all('arm' + s, sk, 0.05); P.all('leg' + s, sk, 0.05); P.band('arm' + s, 11, 11, skD); }
  P.rect('head', 'front', 0, 7, 7, 7, skD, 0.04);
  if (o.ears !== 'none') for (const f of ['right', 'left']) P.rect('head', f, 3, 4, 4, 5, skD, 0.03);
  if (o.marks === 'clown') P.rect('head', 'front', 0, 2, 7, 7, mix(sk, [255, 255, 255], 0.82), 0.02);

  // ---- face
  const ey = rgb(o.eyes), e2 = o.eyes2 ? rgb(o.eyes2) : ey, W = [246, 246, 246], K = [26, 20, 18], brow = mul(hr, 0.7);
  const E = (x, y, c) => P.px('head', 'front', x, y, c, 0.02);
  switch (o.eyeStyle) {
    case 'big': for (const y of [3, 4]) { E(1, y, W); E(2, y, y === 3 ? mul(ey, 1.15) : mul(ey, 0.8)); E(5, y, y === 3 ? mul(e2, 1.15) : mul(e2, 0.8)); E(6, y, W); } break;
    case 'sleepy': E(1, 4, skDD); E(2, 4, mul(ey, 0.7)); E(5, 4, mul(e2, 0.7)); E(6, 4, skDD); break;
    case 'happy': E(1, 4, K); E(2, 3, K); E(5, 3, K); E(6, 4, K); break;
    case 'robot': for (const x of [1, 2, 5, 6]) E(x, 4, mix(x < 4 ? ey : e2, [255, 255, 255], x === 2 || x === 5 ? 0.55 : 0.2)); for (const x of [0, 3, 4, 7]) E(x, 4, K); break;
    case 'wide': for (const x of [1, 2, 5, 6]) E(x, 3, W); E(1, 4, W); E(2, 4, ey); E(5, 4, e2); E(6, 4, W); break;
    case 'sparkle': E(1, 3, mul(ey, 0.66)); E(2, 3, W); E(1, 4, ey); E(2, 4, mix(ey, W, 0.45)); E(5, 3, mul(e2, 0.66)); E(6, 3, W); E(5, 4, e2); E(6, 4, mix(e2, W, 0.45)); break;
    case 'lashes': E(1, 4, W); E(2, 4, ey); E(5, 4, e2); E(6, 4, W); for (const x of [0, 1, 2, 5, 6, 7]) E(x, 3, K); break;
    case 'cat': for (const y of [3, 4]) { E(1, y, mix(ey, W, y === 3 ? 0 : 0.25)); E(2, y, K); E(5, y, K); E(6, y, mix(e2, W, y === 3 ? 0 : 0.25)); } break;
    case 'wink': E(1, 4, W); E(2, 4, ey); E(5, 4, K); E(6, 4, K); break;
    case 'dots': E(2, 4, mul(ey, 0.4)); E(5, 4, mul(e2, 0.4)); break;
    case 'tired': E(1, 4, W); E(2, 4, ey); E(5, 4, e2); E(6, 4, W); for (const x of [1, 2, 5, 6]) E(x, 5, mix(skDD, [90, 60, 120], 0.35)); break;
    case 'void': for (const y of [3, 4]) { E(1, y, ey); E(2, y, ey); E(5, y, e2); E(6, y, e2); } break;
    default: E(1, 4, W); E(2, 4, ey); E(5, 4, e2); E(6, 4, W);
  }
  const by = ['big', 'happy', 'wide', 'sparkle', 'lashes', 'cat', 'void'].includes(o.eyeStyle) ? 2 : 3;
  if (o.brows !== 'none' && o.eyeStyle !== 'robot') {
    const bc = mix(brow, sk, o.brows === 'thick' ? 0 : 0.35);
    const up = o.brows === 'raised' ? [1, 1, 0, 0] : o.brows === 'worried' ? [0, 1, 1, 0] : [0, 0, 0, 0];
    [1, 2, 5, 6].forEach((x, i) => { if (o.brows !== 'slit' || x !== 6) { E(x, by - up[i], bc); if (up[i]) P.px('hat', 'front', x, by - up[i], bc, 0.02); } });
    if (o.brows === 'uni') { E(3, by, bc); E(4, by, bc); } if (o.brows === 'slit') E(7, by, bc);
    if (o.brows === 'thick') { E(0, by, bc); E(7, by, bc); }
    if (o.eyeStyle === 'angry') { E(1, by, skD); E(6, by, skD); E(3, by, bc); E(4, by, bc); E(0, by - 1, bc); E(7, by - 1, bc); }
  }
  if (o.nose !== 'none') { const n = o.nose === 'button' ? mix(sk, [230, 110, 110], 0.28) : skD; E(3, 5, n); E(4, 5, n); }
  const lip = mix(skDD, [150, 40, 40], 0.4);
  if (o.mouth === 'smile') { const c = mix(sk, lip, 0.45); E(2, 6, c); E(3, 6, lip); E(4, 6, lip); E(5, 6, c); }
  else if (o.mouth === 'flat') { E(3, 6, lip); E(4, 6, lip); }
  else if (o.mouth === 'grin') { E(2, 6, W); E(3, 6, W); E(4, 6, W); E(5, 6, W); E(1, 6, lip); E(6, 6, lip); for (const x of [2, 3, 4, 5]) E(x, 7, lip); }
  else if (o.mouth === 'open') { E(3, 6, K); E(4, 6, K); E(3, 7, [170, 60, 60]); E(4, 7, [170, 60, 60]); }
  else if (o.mouth === 'fangs') { for (const x of [2, 3, 4, 5]) E(x, 6, K); E(2, 7, W); E(5, 7, W); }
  else if (o.mouth === 'smirk') { E(3, 6, lip); E(4, 6, lip); E(5, 6, lip); E(6, 5, mix(sk, lip, 0.6)); }
  else if (o.mouth === 'frown') { const c = mix(sk, lip, 0.6); E(2, 7, c); E(3, 6, lip); E(4, 6, lip); E(5, 7, c); }
  else if (o.mouth === 'tongue') { for (const x of [2, 3, 4, 5]) E(x, 6, lip); E(4, 7, [236, 112, 132]); E(3, 7, [214, 88, 110]); }
  else if (o.mouth === 'lips') { const c = mix(skDD, [214, 60, 84], 0.66); E(3, 6, c); E(4, 6, c); E(2, 6, mix(sk, c, 0.5)); E(5, 6, mix(sk, c, 0.5)); E(3, 7, mul(c, 1.14)); E(4, 7, mul(c, 1.14)); }
  else if (o.mouth === 'gap' || o.mouth === 'gold') { for (const x of [2, 3, 4, 5]) { E(x, 6, W); E(x, 7, lip); } E(1, 6, lip); E(6, 6, lip); if (o.mouth === 'gap') E(3, 6, K); else E(4, 6, [244, 190, 54]); }
  else if (o.mouth === 'stitched') { for (const x of [1, 2, 3, 4, 5, 6]) E(x, 6, x % 2 ? K : lip); for (const x of [2, 5]) { E(x, 5, mix(sk, K, 0.6)); E(x, 7, mix(sk, K, 0.6)); } }
  const bd = o.beardColor ? rgb(o.beardColor) : mul(hr, 0.86);
  if (o.beard === 'stubble') { for (let x = 0; x < 8; x++) { E(x, 7, mix(sk, brow, 0.32)); if (x < 2 || x > 5) E(x, 6, mix(sk, brow, 0.25)); } }
  else if (o.beard === 'mustache') { for (const x of [2, 3, 4, 5]) P.px('hat', 'front', x, 5, bd); P.px('hat', 'front', 1, 6, bd); P.px('hat', 'front', 6, 6, bd); }
  else if (o.beard === 'goatee') { for (const x of [2, 3, 4, 5]) E(x, 5, bd); E(2, 6, bd); E(5, 6, bd); for (const x of [2, 3, 4, 5]) { E(x, 7, bd); P.px('hat', 'front', x, 7, bd); } }
  else if (o.beard === 'full' || o.beard === 'long' || o.beard === 'braided') {
    for (const x of [0, 1, 2, 3, 4, 5, 6, 7]) { if (x !== 3 && x !== 4) E(x, 5, bd); if (x !== 3 && x !== 4) E(x, 6, bd); E(x, 7, bd); P.px('hat', 'front', x, 7, bd); }
    P.px('hat', 'front', 0, 6, bd); P.px('hat', 'front', 7, 6, bd); E(3, 6, lip); E(4, 6, lip);
    for (const f of ['right', 'left']) for (let x = f === 'right' ? 4 : 0; x <= (f === 'right' ? 7 : 3); x++) for (const y of [5, 6, 7]) P.px('head', f, x, y, mul(bd, 0.92));
    P.cap('head', 'bottom', mul(bd, 0.8));
  }
  const jaw = (from, ys) => { for (const f of ['right', 'left']) for (let x = f === 'right' ? 8 - from : 0; x <= (f === 'right' ? 7 : from - 1); x++) for (const y of ys) P.px('head', f, x, y, mul(bd, 0.92)); };
  if (o.beard === 'chops') { for (const y of [5, 6, 7]) for (const x of [0, 7]) { E(x, y, bd); P.px('hat', 'front', x, y, bd); } E(1, 7, bd); E(6, 7, bd); jaw(4, [4, 5, 6, 7]); }
  else if (o.beard === 'handlebar') { for (const x of [2, 3, 4, 5]) P.px('hat', 'front', x, 5, bd); for (const x of [1, 6]) P.px('hat', 'front', x, 6, bd); for (const x of [0, 7]) P.px('hat', 'front', x, 5, bd); }
  else if (o.beard === 'chinstrap') { for (const y of [4, 5, 6]) { E(0, y, bd); E(7, y, bd); } for (let x = 0; x < 8; x++) E(x, 7, bd); jaw(3, [4, 5, 6, 7]); }
  if (o.marks === 'freckles') { const f = mix(sk, [120, 60, 30], 0.32); E(1, 5, f); E(6, 5, f); E(0, 6, f); E(7, 6, f); }
  else if (o.marks === 'blush') { const f = mix(sk, [235, 80, 90], 0.4); E(0, 5, f); E(1, 5, f); E(6, 5, f); E(7, 5, f); }
  else if (o.marks === 'scar') { const f = mix(sk, [140, 40, 40], 0.55); E(6, 2, f); E(6, 3, f); E(6, 5, f); E(5, 6, f); }
  else if (o.marks === 'paint') { const f = rgb(o.topColor); for (const x of [0, 1, 6, 7]) { E(x, 5, f); } E(1, 6, W); E(6, 6, W); }
  else if (o.marks === 'mask') { const m = [28, 28, 34]; for (const y of [3, 4]) { for (let x = 0; x < 8; x++) if (!(y === 4 && (x === 1 || x === 2 || x === 5 || x === 6))) E(x, y, m); for (const f of ['right', 'left', 'back']) P.rect('head', f, 0, y, 7, y, m); } }
  else if (o.marks === 'bandana') { const m = rgb(o.topColor2); for (let y = 5; y < 8; y++) { P.rect('hat', 'front', 0, y, 7, y, mul(m, y === 6 ? 0.9 : 1)); for (const f of ['right', 'left', 'back']) P.rect('hat', f, 0, y, 7, y, mul(m, 0.88)); } }

  else if (o.marks === 'whiskers') { const f = mix(sk, K, 0.55); for (const y of [5, 7]) { E(0, y, f); E(7, y, f); for (const k of [0, 1, 2]) { P.px('head', 'right', 7 - k, y, f); P.px('head', 'left', k, y, f); } } E(3, 5, [60, 40, 44]); E(4, 5, [60, 40, 44]); }
  else if (o.marks === 'stars') { const f = [255, 214, 70], g = mix(sk, f, 0.5); for (const [x, y, c] of [[1, 5, f], [6, 5, f], [0, 5, g], [7, 5, g], [1, 6, g], [6, 6, g]]) E(x, y, c); }
  else if (o.marks === 'hearts') { const f = [232, 52, 92]; for (const [x, y] of [[0, 5], [1, 5], [6, 5], [7, 5]]) E(x, y, f); E(1, 6, mix(sk, f, 0.55)); E(6, 6, mix(sk, f, 0.55)); }
  else if (o.marks === 'tears') { const f = [96, 176, 240]; for (const x of [1, 6]) { E(x, 5, mix(f, W, 0.35)); E(x, 6, f); } }
  else if (o.marks === 'stitches') { const f = mix(sk, [90, 30, 30], 0.6); for (const y of [5, 6, 7]) E(6, y, f); for (const [x, y] of [[5, 5], [7, 6], [5, 7]]) E(x, y, K); }
  else if (o.marks === 'circuit') { const f = mix(ey, [120, 240, 255], 0.6); for (const [x, y] of [[0, 4], [0, 5], [1, 5], [1, 6], [7, 3], [7, 4], [7, 5], [6, 6]]) E(x, y, f); for (const [x, y] of [[7, 5], [6, 5], [5, 5], [5, 6], [5, 7]]) P.px('head', 'right', x, y, f); for (const [x, y] of [[0, 5], [1, 5], [2, 5], [2, 4], [2, 3]]) P.px('head', 'left', x, y, f); }
  else if (o.marks === 'plaster') { const f = [236, 200, 156]; for (const x of [2, 3, 4, 5]) E(x, 5, x === 2 || x === 5 ? mul(f, 0.9) : f); }
  else if (o.marks === 'stripes') { const f = mix(sk, [36, 22, 12], 0.75); for (const [x, y] of [[0, 5], [1, 5], [0, 7], [1, 7], [6, 5], [7, 5], [6, 7], [7, 7]]) E(x, y, f); for (const y of [3, 5, 7]) { for (const k of [0, 1, 2, 3]) { P.px('head', 'right', 7 - k, y, f); P.px('head', 'left', k, y, f); } } for (const s of ['R', 'L']) for (const y of [2, 5, 8]) P.band('arm' + s, y, y, f); }
  else if (o.marks === 'moon') { for (const k of ['head', 'hat']) { P.px(k, 'front', 3, 2, [140, 214, 255], 0.02); P.px(k, 'front', 4, 2, [214, 244, 255], 0.02); P.px(k, 'front', 3, 1, [214, 244, 255], 0.02); P.px(k, 'front', 4, 1, [140, 214, 255], 0.02); } }
  else if (o.marks === 'dirt') { const f = mix(sk, [70, 48, 30], 0.55); for (let y = 5; y < 8; y++) for (let x = 0; x < 8; x++) if (hash(x + 11, y * 3) > 0.62 && !(y === 6 && x > 1 && x < 6)) E(x, y, f); for (const s of ['R', 'L']) for (const q of SIDES) for (let y = 4; y < 12; y++) for (let x = 0; x < 4; x++) if (hash(x + y * 5, 77) > 0.7) P.px('arm' + s, q, x, y, f); }
  else if (o.marks === 'clown') { const r = [226, 50, 60], b = [60, 110, 220]; for (const x of [0, 1, 6, 7]) E(x, 5, r); E(1, by, b); E(6, by, b); E(2, 6, r); E(5, 6, r); E(3, 7, r); E(4, 7, r); }

  // ---- hair: how many rows of hair hang down each column, for the front, the two sides (front edge first) and the back
  const H = {
    messy: { f: [3, 2, 2, 1, 2, 1, 2, 3], s: [3, 3, 4, 4, 5, 5, 6, 6], b: [6, 7, 6, 6, 7, 6, 7, 6], up: 1 },
    short: { f: [2, 2, 1, 1, 1, 1, 2, 2], s: [3, 3, 3, 4, 4, 5, 5, 5], b: [5, 5, 5, 5, 5, 5, 5, 5], up: 1 },
    buzz: { f: [1, 1, 1, 1, 1, 1, 1, 1], s: [2, 2, 3, 3, 4, 4, 4, 4], b: [4, 4, 4, 4, 4, 4, 4, 4], thin: 0.35 },
    spiky: { f: [2, 1, 2, 1, 1, 2, 1, 2], s: [3, 3, 4, 3, 4, 4, 5, 5], b: [5, 6, 5, 6, 5, 6, 5, 6], up: 1 },
    swoop: { f: [1, 1, 2, 2, 3, 3, 4, 4], s: [4, 4, 4, 5, 5, 5, 6, 6], b: [6, 6, 6, 6, 6, 6, 6, 6], up: 1 },
    curly: { f: [3, 2, 3, 2, 2, 3, 2, 3], s: [5, 5, 5, 6, 6, 6, 7, 7], b: [7, 7, 7, 7, 7, 7, 7, 7], up: 1 },
    afro: { f: [2, 2, 2, 2, 2, 2, 2, 2], s: [4, 4, 5, 5, 6, 6, 7, 7], b: [7, 7, 7, 7, 7, 7, 7, 7] },
    long: { f: [4, 2, 1, 1, 1, 1, 2, 4], s: [8, 8, 8, 8, 8, 8, 8, 8], b: [8, 8, 8, 8, 8, 8, 8, 8], up: 1, down: 5 },
    ponytail: { f: [3, 2, 1, 1, 1, 2, 2, 3], s: [5, 4, 4, 4, 5, 5, 5, 5], b: [6, 6, 6, 6, 6, 6, 6, 6], up: 1 },
    bun: { f: [3, 2, 2, 1, 1, 1, 2, 3], s: [5, 4, 4, 4, 5, 5, 5, 5], b: [6, 6, 6, 6, 6, 6, 6, 6], up: 1 },
    braids: { f: [3, 2, 1, 1, 1, 1, 2, 3], s: [6, 6, 5, 5, 6, 6, 7, 7], b: [7, 7, 7, 6, 6, 7, 7, 7], up: 1 },
    mohawk: { f: [0, 0, 0, 1, 1, 0, 0, 0], s: [1, 1, 1, 1, 1, 1, 1, 1], b: [0, 0, 0, 7, 7, 0, 0, 0], thin: 0.72, strip: true },
    bangs: { f: [4, 3, 3, 3, 3, 3, 3, 4], s: [6, 6, 6, 7, 7, 7, 8, 8], b: [8, 8, 8, 8, 8, 8, 8, 8], up: 1, even: true, down: 2 },
    bob: { f: [6, 3, 2, 1, 1, 2, 3, 6], s: [8, 8, 7, 7, 7, 8, 8, 8], b: [8, 8, 8, 8, 8, 8, 8, 8], up: 1, even: true },
    pigtails: { f: [3, 2, 1, 1, 1, 1, 2, 3], s: [5, 5, 5, 5, 5, 5, 5, 5], b: [6, 6, 6, 5, 5, 6, 6, 6], up: 1 },
    undercut: { f: [1, 1, 2, 2, 3, 3, 2, 1], s: [2, 2, 2, 2, 2, 2, 2, 2], b: [3, 3, 3, 3, 3, 3, 3, 3], up: 1, shave: 5 },
    locs: { f: [3, 2, 1, 1, 1, 1, 2, 3], s: [8, 8, 8, 8, 8, 8, 8, 8], b: [8, 8, 8, 8, 8, 8, 8, 8], up: 1, rows: true },
    topknot: { f: [1, 1, 1, 1, 1, 1, 1, 1], s: [2, 2, 3, 3, 3, 3, 3, 3], b: [4, 4, 4, 4, 4, 4, 4, 4], thin: 0.25 },
    quiff: { f: [2, 1, 1, 1, 1, 1, 1, 2], s: [3, 3, 3, 4, 4, 4, 5, 5], b: [5, 5, 5, 5, 5, 5, 5, 5], up: 1 },
    bowl: { f: [3, 3, 3, 3, 3, 3, 3, 3], s: [3, 3, 3, 3, 3, 3, 3, 3], b: [4, 4, 4, 4, 4, 4, 4, 4], up: 1, even: true },
    spacebuns: { f: [3, 2, 1, 1, 1, 1, 2, 3], s: [5, 4, 4, 4, 5, 5, 5, 5], b: [6, 6, 6, 6, 6, 6, 6, 6], up: 1 },
    mullet: { f: [2, 2, 1, 1, 1, 1, 2, 2], s: [3, 3, 3, 4, 5, 7, 8, 8], b: [8, 8, 8, 8, 8, 8, 8, 8], up: 1, down: 4 },
    flame: { f: [2, 1, 2, 1, 1, 2, 1, 2], s: [3, 3, 4, 4, 5, 4, 5, 4], b: [5, 6, 5, 6, 6, 5, 6, 5], up: 1 },
    cornrows: { f: [1, 1, 1, 1, 1, 1, 1, 1], s: [4, 4, 5, 5, 6, 6, 6, 6], b: [7, 7, 7, 7, 7, 7, 7, 7], rows: true, gap: true },
  }[o.hair];
  const h2c = rgb(o.hairColor2);
  if (H) {
    // which hairs take the second colour
    const dyed = (face, x, y, top) => o.dye === 'tips' ? y >= top - 1 && top > 1 && face !== 'top' : o.dye === 'streaks' ? x % 3 === 1 : o.dye === 'half' ? (face === 'left' || (face === 'back' ? x < 4 : face !== 'right' && x >= 4)) : o.dye === 'fringe' ? (face === 'front' && (x === 1 || x === 2)) || (face === 'top' && y > 3 && (x === 1 || x === 2)) : false;
    const shadeOf = (c, x, y, top) => { const r = hash(x * 7 + 3, 91), q = o.dye === 'roots' && y < 1 ? mul(c, 0.4) : c; return H.gap && x % 2 ? mix(q, sk, 0.62) : H.rows && x % 2 ? mul(q, 0.7) : y === top ? mul(q, 0.76) : r > 0.7 ? mix(q, [255, 240, 210], 0.16) : r < 0.3 ? mul(q, 0.76) : q; };
    const col = (x, y, top, face = 'back') => { const c = dyed(face, x, y, top) ? h2c : hr; return H.thin ? mix(c, sk, H.thin) : H.shave && face !== 'front' && face !== 'top' ? mix(c, sk, 0.4) : shadeOf(c, x, y, top); };
    const put = (part, face, n, x) => { for (let y = 0; y < Math.min(8, n); y++) P.px(part, face, x, y, col(x, y, n - 1, face)); };
    const jag = (x) => (H.even ? 0 : x % 2);
    for (let x = 0; x < 8; x++) {
      put('head', 'front', H.f[x], x); put('head', 'back', H.b[x], x);
      put('head', 'right', H.s[7 - x], x); put('head', 'left', H.s[x], x);
      if (H.up) { put('hat', 'front', Math.max(1, H.f[x] - jag(x)), x); if (!H.shave) { put('hat', 'back', H.b[x] - jag(x), x); put('hat', 'right', H.s[7 - x] - jag(x), x); put('hat', 'left', H.s[x] - jag(x), x); } }
      for (let y = 0; y < 8; y++) if (!H.strip || x === 3 || x === 4) {
        const c = dyed('top', x, y, 9) ? h2c : o.dye === 'roots' ? mul(hr, 0.5) : hr, l = mix(c, [255, 240, 210], 0.16);
        P.px('head', 'top', x, y, H.gap && x % 2 ? mix(c, sk, 0.62) : H.thin && !H.strip ? mix(c, sk, H.thin) : hash(x, y + 40) > 0.6 ? l : c); if (H.up) P.px('hat', 'top', x, y, hash(x, y + 50) > 0.55 ? l : c);
      }
    }
    if (H.strip) for (let y = 0; y < 8; y++) for (const x of [0, 1, 2, 5, 6, 7]) P.px('head', 'top', x, y, mix(hr, sk, 0.8));
    // ears stay visible under short hair
    if (H.down) for (let y = 0; y < H.down; y++) for (let x = 0; x < 8; x++) if (y < H.down - (x % 3 === 1 ? 1 : 0)) P.px('jacket', 'back', x, y, col(x, y, H.down - 1));
  }

  // ---- legs and shoes
  const lg = rgb(o.legColor), lgD = mul(lg, 0.84), lgL = mix(lg, [255, 255, 255], 0.14), sh = rgb(o.shoes), shD = mul(sh, 0.68), shL = mix(sh, [255, 255, 255], lum(sh) > 150 ? 0.4 : 0.22);
  for (const s of ['R', 'L']) {
    const L = 'leg' + s, len = o.legs === 'shorts' ? 5 : 11;
    P.band(L, 0, len - 1, lg); P.cap(L, 'top', lg);
    P.band(L, 0, 0, lgD);
    const out = s === 'R' ? 'right' : 'left';
    if (o.legs === 'jeans' || o.legs === 'ripped') { for (let y = 1; y < len; y++) P.px(L, out, 1, y, y % 2 ? lgL : lg); P.rect(L, 'front', 1, 5, 2, 6, lgL); P.px(L, 'back', 1, 1, lgL); P.px(L, 'back', 2, 1, lgL); }
    if (o.legs === 'ripped') { P.rect(L, 'front', 0, 5, 2, 5, sk); P.rect(L, 'front', 1, 6, 3, 6, mul(sk, 0.93)); P.px(L, 'front', 3, 3, [230, 230, 235]); }
    if (o.legs === 'track') for (let y = 0; y < len; y++) { P.px(L, out, 1, y, [240, 240, 244]); P.px(L, out, 2, y, [240, 240, 244]); }
    if (o.legs === 'cargo') { P.rect(L, out, 0, 3, 2, 6, lgD); P.rect(L, out, 0, 3, 2, 3, lgL); for (let y = 1; y < 10; y += 4) P.px(L, 'front', 1, y, lgD); }
    if (o.legs === 'armor') { P.rect(L, 'front', 0, 4, 3, 6, lgL); P.band(L, 7, 7, lgD); P.band(L, 3, 3, lgD); P.px(L, 'front', 1, 5, rgb(o.topColor2)); P.px(L, 'front', 2, 5, rgb(o.topColor2)); }
    if (o.legs === 'shorts') { P.band(L, 4, 4, lgD); P.band(L, 7, 8, [236, 236, 240]); }
    if (o.legs === 'skirt') { P.band(L, 0, 8, sk); P.band(L, 0, 3, lgD); P.band('pant' + s, 0, 4, lg); for (const f of SIDES) for (const x of [0, 2]) for (let y = 1; y < 5; y++) P.px('pant' + s, f, x, y, lgD); P.band('pant' + s, 4, 4, lgL); }
    if (o.legs === 'camo') for (const f of SIDES) for (let y = 0; y < len; y++) for (let x = 0; x < 4; x++) { const r = hash((x >> 1) + (f === 'back' ? 9 : 0), (y >> 1) + (s === 'R' ? 20 : 40)); P.px(L, f, x, y, r > 0.66 ? lgD : r > 0.33 ? lg : mix(lg, [60, 44, 24], 0.45)); }
    if (o.legs === 'pajama') for (const f of SIDES) for (let y = 0; y < len; y++) for (let x = 0; x < 4; x++) if ((x + (y >> 1)) % 4 === 1 && y % 3 === 1) P.px(L, f, x, y, [250, 244, 214]);
    if (o.legs === 'stripe') for (const f of SIDES) for (let y = 0; y < len; y++) for (const x of [0, 2]) P.px(L, f, x, y, lgL);
    if (o.legs === 'leggings') { for (let y = 1; y < len; y++) P.px(L, 'front', 1, y, lgL, 0.02); P.band(L, 0, 1, lgD); }
    if (o.legs === 'kneepads') { for (const q of [L, 'pant' + s]) { P.rect(q, 'front', 0, 4, 3, 6, [58, 62, 72]); P.rect(q, 'front', 1, 5, 2, 5, [120, 126, 138]); } P.band(L, 5, 5, [40, 42, 50]); P.rect(L, 'front', 1, 5, 2, 5, [120, 126, 138]); }
    if (o.legs === 'twotone' && s === 'L') { const c2 = rgb(o.topColor2); P.band(L, 0, len - 1, c2); P.band(L, 0, 0, mul(c2, 0.84)); }
    P.band(L, 9, 11, sh); P.band(L, 11, 11, shD); P.cap(L, 'bottom', shD);
    P.rect(L, 'front', 1, 9, 2, 9, shL); P.rect(L, 'front', 1, 10, 2, 10, mul(sh, 1.12)); P.band(L, 8, 8, o.legs === 'shorts' ? [236, 236, 240] : o.legs === 'skirt' ? sk : lgD);
  }
  // shoes are drawn after the tops, because some of those reach down the legs
  const shoes = () => {
    const G = 'pant', w = [242, 242, 246], dk = [42, 40, 44];
    if (o.shoeStyle === 'plain') return;
    for (const s of ['R', 'L']) {
      const L = 'leg' + s, O = G + s, out = s === 'R' ? 'right' : 'left';
      switch (o.shoeStyle) {
        case 'sneakers': P.band(L, 9, 10, sh); P.band(L, 11, 11, w); P.rect(L, 'front', 1, 9, 2, 9, w); P.rect(L, 'front', 0, 10, 3, 10, shL); P.px(L, out, 1, 9, w); P.px(L, out, 2, 10, w); P.cap(L, 'bottom', [200, 200, 206]); break;
        case 'hightops': for (const q of [L, O]) { P.band(q, 7, 10, sh); P.band(q, 11, 11, w); P.rect(q, 'front', 0, 10, 3, 10, w); for (const y of [7, 9]) P.rect(q, 'front', 1, y, 2, y, w); P.px(q, out, 1, 8, w); } P.cap(L, 'bottom', [200, 200, 206]); break;
        case 'boots': for (const q of [L, O]) { P.band(q, 6, 10, sh); P.band(q, 6, 6, shL); P.band(q, 11, 11, dk); for (const y of [7, 9]) P.rect(q, 'front', 1, y, 2, y, shD); } P.cap(L, 'bottom', dk); break;
        case 'rain': for (const q of [L, O]) { P.band(q, 5, 11, sh); P.band(q, 5, 5, shL); P.band(q, 11, 11, shD); for (let y = 6; y < 10; y++) P.px(q, 'front', 1, y, shL); } break;
        case 'sandals': P.band(L, 8, 10, sk); P.band(L, 9, 9, sh); P.rect(L, 'front', 1, 10, 2, 10, sh); P.band(L, 11, 11, shD); break;
        case 'bare': P.band(L, 8, 11, sk); P.band(L, 11, 11, skD); for (const x of [0, 2]) P.px(L, 'front', x, 11, sk); P.cap(L, 'bottom', skD); break;
        case 'slippers': for (const q of [L, O]) { P.band(q, 9, 11, shL); P.px(q, 'front', 0, 10, K); P.px(q, 'front', 3, 10, K); P.rect(q, 'front', 1, 11, 2, 11, [240, 150, 170]); } P.cap(L, 'bottom', shD); break;
      }
    }
  };

  // ---- tops
  const a = rgb(o.topColor), aD = mul(a, 0.82), aL = mix(a, [255, 255, 255], 0.16), b = rgb(o.topColor2), bD = mul(b, 0.84), belt = [74, 48, 30], buckle = [214, 172, 72];
  const arms = (fn) => { for (const s of ['R', 'L']) fn('arm' + s, 'sleeve' + s, s === 'R' ? 'right' : 'left'); };
  const sleeve = (n, c = a, cuff = null) => arms((A) => { P.band(A, 0, n - 1, c); P.cap(A, 'top', mul(c, 1.04)); if (cuff) P.band(A, n - 1, n - 1, cuff); });
  const torso = (c) => { P.band('body', 0, 11, c); P.cap('body', 'top', c); P.cap('body', 'bottom', mul(c, 0.8)); };
  const neck = (d = 1) => { P.rect('body', 'front', 3, 0, 4, d - 1, skD); };
  const withBelt = () => { P.band('body', 11, 11, belt); P.rect('body', 'front', 3, 11, 4, 11, buckle, 0.02); };
  switch (o.top) {
    case 'tee': torso(a); sleeve(4, a, aD); neck(); P.band('body', 10, 10, aD); withBelt(); break;
    case 'tank': torso(a); neck(2); P.rect('body', 'front', 0, 0, 0, 1, sk); P.rect('body', 'front', 7, 0, 7, 1, sk); P.rect('body', 'back', 0, 0, 1, 1, sk); P.rect('body', 'back', 6, 0, 7, 1, sk); P.rect('body', 'front', 0, 9, 7, 9, b); withBelt(); break;
    case 'long': torso(a); sleeve(10, a, b); neck(); P.rect('body', 'front', 2, 0, 2, 0, b); P.rect('body', 'front', 5, 0, 5, 0, b); withBelt(); break;
    case 'stripes': torso(a); sleeve(10, a, aD); for (const y of [1, 3, 5, 7, 9]) P.band('body', y, y, b); arms((A) => { for (const y of [1, 3, 5, 7]) P.band(A, y, y, b); }); neck(); withBelt(); break;
    case 'flannel': torso(a); sleeve(10, a, aD);
      for (const f of SIDES) for (let y = 0; y < 11; y++) for (let x = 0; x < 8; x++) { const g = (x % 3 === 1 ? 1 : 0) + (y % 3 === 1 ? 1 : 0); if (g) P.px('body', f, x, y, mix(a, b, g * 0.36)); }
      arms((A) => { for (const f of SIDES) for (let y = 0; y < 9; y++) for (let x = 0; x < 4; x++) { const g = (x % 3 === 1 ? 1 : 0) + (y % 3 === 1 ? 1 : 0); if (g) P.px(A, f, x, y, mix(a, b, g * 0.36)); } });
      neck(); for (let y = 2; y < 11; y += 2) P.px('body', 'front', 4, y, [235, 228, 210]); withBelt(); break;
    case 'jacket': case 'varsity': {
      torso(a); const v = o.top === 'varsity';
      sleeve(10, v ? b : a, v ? aD : b); P.rect('body', 'front', 2, 0, 5, 10, v ? [238, 236, 230] : b); neck(2);
      for (let y = 0; y < 11; y++) { P.px('body', 'front', 2, y, aD); P.px('body', 'front', 5, y, aD); P.px('jacket', 'front', 1, y, a); P.px('jacket', 'front', 6, y, a); P.px('jacket', 'front', 0, y, a); P.px('jacket', 'front', 7, y, a); }
      P.rect('jacket', 'front', 0, 7, 1, 8, aD); P.rect('jacket', 'front', 6, 7, 7, 8, aD);
      for (const f of ['right', 'left']) P.rect('jacket', f, 0, 0, 3, 10, mul(a, 0.9)); P.rect('jacket', 'back', 0, 0, 7, 10, mul(a, 0.95));
      if (v) { P.rect('jacket', 'front', 0, 10, 1, 10, b); P.rect('jacket', 'front', 6, 10, 7, 10, b); for (const f of ['right', 'left', 'back']) P.rect('jacket', f, 0, 10, 7, 10, b); }
      else { P.rect('jacket', 'back', 1, 0, 6, 2, aD); P.rect('jacket', 'back', 2, 0, 5, 0, bD); }
      arms((A, S) => { P.band(S, 8, 9, v ? aD : a); P.band(S, 9, 9, v ? b : bD); }); withBelt(); break;
    }
    case 'hoodie': case 'space':
      torso(a); sleeve(11, a, aD); P.rect('body', 'front', 1, 7, 6, 10, aD); P.rect('body', 'front', 2, 7, 5, 7, aL); P.band('body', 11, 11, aD);
      P.rect('jacket', 'front', 1, 0, 6, 0, aL); P.px('jacket', 'front', 1, 1, a); P.px('jacket', 'front', 6, 1, a); P.px('body', 'front', 3, 0, skD); P.px('body', 'front', 4, 0, skD);
      for (const y of [1, 2, 3]) { P.px('jacket', 'front', 2, y, b); P.px('jacket', 'front', 5, y, b); }
      P.rect('jacket', 'back', 1, 0, 6, 3, aD); P.rect('jacket', 'back', 2, 1, 5, 2, mul(a, 0.66)); for (const f of ['right', 'left']) P.rect('jacket', f, 0, 0, 3, 1, aL); break;
    case 'suit': {
      torso(a); sleeve(11, a, [240, 240, 244]);
      P.art('body', 'front', 2, 0, ['wkkw', 'wttw', ' tt ', ' tt ', ' tt ', ' t  '], { w: [242, 242, 246], k: b, t: b });
      for (const [x, y] of [[1, 0], [1, 1], [2, 2], [2, 3], [6, 0], [6, 1], [5, 2], [5, 3]]) P.px('body', 'front', x, y, aL);
      P.px('body', 'front', 4, 7, buckle); P.px('body', 'front', 4, 9, buckle); P.px('body', 'front', 1, 3, b); P.band('body', 11, 11, aD); break;
    }
    case 'overalls':
      torso(a); sleeve(5, a, aD); neck();
      P.rect('body', 'front', 1, 4, 6, 11, b); P.rect('body', 'front', 1, 0, 1, 4, bD); P.rect('body', 'front', 6, 0, 6, 4, bD); P.px('body', 'front', 1, 4, buckle); P.px('body', 'front', 6, 4, buckle); P.rect('body', 'front', 2, 6, 5, 7, bD);
      for (const f of ['right', 'left']) P.rect('body', f, 0, 7, 3, 11, mul(b, 0.9)); P.rect('body', 'back', 0, 6, 7, 11, mul(b, 0.95)); P.rect('body', 'back', 1, 0, 1, 6, bD); P.rect('body', 'back', 6, 0, 6, 6, bD); break;
    case 'ninja':
      torso(a); sleeve(11, a, null); for (let k = 0; k < 7; k++) { P.px('body', 'front', k + 1, k, aL); P.px('body', 'front', 7 - k, k, aL); } neck();
      P.band('body', 9, 10, b); P.rect('body', 'front', 2, 11, 3, 11, bD); arms((A) => { P.band(A, 7, 10, aD); for (const y of [7, 9]) P.band(A, y, y, b); });
      for (const s of ['R', 'L']) { P.band('leg' + s, 6, 8, aD); P.band('leg' + s, 7, 7, b); } break;
    case 'astronaut':
      torso(a); sleeve(10, a, b); arms((A) => { P.band(A, 10, 11, [70, 74, 84]); P.band(A, 4, 4, aD); }); P.band('body', 0, 0, b);
      P.rect('body', 'front', 2, 3, 5, 7, [70, 76, 88]); P.art('body', 'front', 2, 4, ['rgby', '    ', 'wwww'], { r: [230, 70, 60], g: [90, 210, 110], b: [80, 150, 240], y: [240, 200, 80], w: [190, 200, 212] });
      P.band('body', 9, 9, b); P.px('jacket', 'front', 1, 1, [60, 90, 190]); P.px('jacket', 'front', 6, 1, b); break;
    case 'robot':
      torso(a); sleeve(12, a, null); P.rect('body', 'front', 1, 1, 6, 8, aD); P.rect('body', 'front', 2, 2, 5, 5, [30, 36, 44]);
      P.art('body', 'front', 2, 2, ['  g ', ' gg ', 'g  g', '    '], { g: mix(rgb(o.eyes), [255, 255, 255], 0.35) }); for (const [x, y] of [[1, 1], [6, 1], [1, 8], [6, 8]]) P.px('body', 'front', x, y, [210, 214, 222]);
      P.rect('body', 'front', 2, 7, 5, 7, b); P.band('body', 10, 10, [60, 64, 72]); arms((A) => { P.band(A, 5, 6, [60, 64, 72]); P.band(A, 3, 3, b); P.band(A, 10, 11, mul(a, 0.7)); }); break;
    case 'onesie':
      torso(a); sleeve(11, a, aD); P.rect('body', 'front', 2, 1, 5, 11, b); P.rect('body', 'front', 1, 4, 6, 10, b); for (const y of [2, 5, 8]) P.px('body', 'front', 4, y, bD);
      for (const s of ['R', 'L']) { P.band('leg' + s, 0, 10, a); P.band('leg' + s, 8, 8, aD); P.band('leg' + s, 9, 11, aD); P.rect('leg' + s, 'front', 1, 11, 2, 11, aL); } break;
    case 'dress':
      torso(a); sleeve(3, a, aL); neck(2); P.rect('body', 'front', 2, 0, 2, 1, aL); P.rect('body', 'front', 5, 0, 5, 1, aL); P.band('body', 6, 6, b); P.px('body', 'front', 3, 6, bD); P.px('body', 'front', 4, 6, bD);
      for (const s of ['R', 'L']) { P.band('leg' + s, 0, 8, sk); P.band('leg' + s, 0, 6, aD); P.band('pant' + s, 0, 6, a); P.band('pant' + s, 6, 6, b); for (const f of SIDES) for (const x of [1, 3]) for (let y = 1; y < 6; y++) P.px('pant' + s, f, x, y, aD); } break;
    case 'knight':
      torso(a); sleeve(12, aD, null); P.band('body', 0, 0, aL); P.rect('body', 'front', 2, 1, 5, 9, b); P.rect('body', 'front', 3, 2, 4, 6, buckle); P.rect('body', 'front', 2, 3, 5, 4, buckle);
      P.rect('body', 'front', 1, 1, 1, 9, aL); P.rect('body', 'front', 6, 1, 6, 9, aL); for (const y of [3, 6, 9]) for (const f of ['right', 'left', 'back']) P.rect('body', f, 0, y, 7, y, aD); withBelt();
      arms((A, S) => { P.band(S, 0, 3, a); P.band(S, 3, 3, aL); P.band(A, 7, 7, aL); P.band(S, 8, 11, a); P.band(S, 8, 8, aL); }); break;
    case 'coat':
      torso([238, 236, 230]); sleeve(11, a, b); P.rect('body', 'front', 3, 0, 4, 0, skD); P.rect('body', 'front', 3, 1, 4, 10, mix([238, 236, 230], b, 0.18)); P.band('body', 9, 9, b);
      P.rect('jacket', 'front', 0, 0, 2, 11, a); P.rect('jacket', 'front', 5, 0, 7, 11, a); P.rect('jacket', 'front', 2, 0, 2, 11, b); P.rect('jacket', 'front', 5, 0, 5, 11, b); for (const f of ['right', 'left']) P.rect('jacket', f, 0, 0, 3, 11, mul(a, 0.92)); P.rect('jacket', 'back', 0, 0, 7, 11, mul(a, 0.95)); P.rect('jacket', 'back', 1, 0, 6, 0, b);
      for (const s of ['R', 'L']) { for (const f of ['right', 'left', 'back']) P.rect('pant' + s, f, 0, 0, 3, 6, mul(a, 0.92)); P.rect('pant' + s, 'front', s === 'R' ? 0 : 2, 0, s === 'R' ? 1 : 3, 6, a); for (const f of ['right', 'left', 'back']) P.rect('pant' + s, f, 0, 6, 3, 6, b); P.rect('pant' + s, 'front', s === 'R' ? 0 : 2, 6, s === 'R' ? 1 : 3, 6, b); } break;
    case 'vest': {
      const shirt = [236, 230, 214]; torso(shirt); sleeve(9, shirt, mul(shirt, 0.84)); neck(3); P.rect('body', 'front', 2, 1, 2, 1, mul(shirt, 0.86));
      P.rect('jacket', 'front', 0, 0, 1, 10, a); P.rect('jacket', 'front', 6, 0, 7, 10, a); P.rect('jacket', 'front', 1, 0, 1, 10, b); P.rect('jacket', 'front', 6, 0, 6, 10, b); for (const f of ['right', 'left']) P.rect('jacket', f, 0, 1, 3, 10, mul(a, 0.9)); P.rect('jacket', 'back', 0, 0, 7, 10, mul(a, 0.95)); P.rect('jacket', 'front', 0, 6, 0, 7, aD); P.rect('jacket', 'front', 7, 6, 7, 7, aD);
      arms((A, S) => { P.band(S, 7, 8, shirt); }); withBelt(); break;
    }
    case 'puffer':
      torso(a); sleeve(11, a, b); for (const k of ['body', 'armR', 'armL']) for (const y of [2, 5, 8]) P.band(k, y, y, aD); for (const y of [0, 3, 6, 9]) P.band('jacket', y, y + 1, y % 2 ? a : aL); arms((A, S) => { for (const y of [0, 3, 6]) P.band(S, y, y + 1, a); P.band(S, 9, 10, b); });
      P.rect('jacket', 'front', 3, 0, 4, 10, aD); P.band('jacket', 0, 0, b); P.band('body', 11, 11, aD); break;
  }
  const white = [242, 242, 246], jacketAll = (c, y1 = 10) => { for (const f of ['right', 'left']) P.rect('jacket', f, 0, 0, 3, y1, mul(c, 0.9)); P.rect('jacket', 'back', 0, 0, 7, y1, mul(c, 0.95)); };
  switch (o.top) {
    case 'jersey': torso(a); sleeve(4, a, b); neck(); P.rect('body', 'front', 2, 0, 2, 0, b); P.rect('body', 'front', 5, 0, 5, 0, b); for (const f of ['right', 'left']) P.rect('body', f, 1, 0, 2, 11, b); P.band('body', 11, 11, aD); break;
    case 'polo': torso(a); sleeve(4, a, b); P.rect('body', 'front', 2, 0, 5, 0, b); P.px('body', 'front', 3, 1, skD); P.px('body', 'front', 4, 1, b); P.px('body', 'front', 4, 3, white); for (const f of ['right', 'left', 'back']) P.rect('body', f, 0, 0, 7, 0, b); withBelt(); break;
    case 'sweater': torso(a); sleeve(11, a, aD); P.band('body', 0, 0, aL); P.band('body', 11, 11, aD); for (const f of SIDES) for (let x = 0; x < 8; x++) { P.px('body', f, x, 3 + (x % 2), b); P.px('body', f, x, 6 + (x % 2), b); if (x % 2) P.px('body', f, x, 9, aL); } arms((A) => { for (const f of SIDES) for (let x = 0; x < 4; x++) P.px(A, f, x, 4 + (x % 2), b); }); break;
    case 'hawaii': torso(a); sleeve(4, a, aD); neck(3); P.px('body', 'front', 2, 0, aL); P.px('body', 'front', 2, 1, aL); P.px('body', 'front', 5, 0, aL); P.px('body', 'front', 5, 1, aL);
      for (const q of ['body', 'armR', 'armL']) for (const f of SIDES) for (let y = 0; y < (q === 'body' ? 11 : 4); y++) for (let x = 0; x < 8; x++) { const r = hash(x * 3 + (f === 'back' ? 50 : 0), y * 5 + q.length); if (r > 0.82 && !(q === 'body' && f === 'front' && x > 2 && x < 5 && y < 3)) P.px(q, f, x, y, r > 0.91 ? b : [72, 150, 84]); } for (const y of [5, 8]) P.px('body', 'front', 4, y, white); break;
    case 'gi': torso(a); sleeve(8, a, aL); neck(3); for (let k = 0; k < 8; k++) { P.px('body', 'front', k, k, aD); if (k < 4) P.px('body', 'front', 7 - k, k, aD); } P.band('body', 8, 9, b); P.rect('body', 'front', 3, 8, 4, 9, bD); P.px('body', 'front', 3, 10, b); P.px('body', 'front', 3, 11, b); P.px('body', 'front', 5, 10, b); P.band('body', 11, 11, aD); break;
    case 'leather': torso(b); sleeve(11, a, aD); neck(1); P.rect('jacket', 'front', 0, 0, 2, 10, a); P.rect('jacket', 'front', 5, 0, 7, 10, a); jacketAll(a); for (const x of [2, 5]) { P.px('jacket', 'front', x, 0, aL); P.px('jacket', 'front', x === 2 ? 1 : 6, 1, aL); P.px('jacket', 'front', x, 2, aL); }
      for (const y of [3, 5, 7, 9]) P.px('jacket', 'front', 5, y, [206, 210, 220]); P.rect('jacket', 'front', 0, 7, 1, 7, [206, 210, 220]); arms((A, S) => { P.band(S, 0, 1, aL); P.band(S, 9, 10, a); P.band(A, 9, 9, [206, 210, 220]); }); P.band('body', 11, 11, [36, 34, 38]); P.rect('body', 'front', 3, 11, 4, 11, [206, 210, 220]); break;
    case 'raincoat': torso(a); sleeve(11, a, aD); P.rect('jacket', 'front', 0, 0, 7, 11, a); jacketAll(a, 11); for (let y = 0; y < 12; y++) P.px('jacket', 'front', 4, y, aD); for (const y of [2, 5, 8]) P.px('jacket', 'front', 3, y, b); P.rect('jacket', 'front', 1, 0, 6, 0, aL); P.rect('jacket', 'back', 1, 0, 6, 3, aD); P.rect('jacket', 'front', 0, 9, 1, 9, aD); P.rect('jacket', 'front', 6, 9, 7, 9, aD); for (const s of ['R', 'L']) { P.band('pant' + s, 0, 3, a); P.band('pant' + s, 3, 3, b); } break;
    case 'royal': torso(b); sleeve(11, a, [246, 244, 238]); P.rect('jacket', 'front', 0, 0, 2, 11, a); P.rect('jacket', 'front', 5, 0, 7, 11, a); jacketAll(a, 11); P.rect('jacket', 'front', 2, 0, 2, 11, buckle); P.rect('jacket', 'front', 5, 0, 5, 11, buckle); P.band('jacket', 0, 1, [246, 244, 238]); for (const f of SIDES) for (const x of [1, 4, 6]) P.px('jacket', f, x, x % 2, [34, 30, 36]); P.px('body', 'front', 3, 4, buckle); P.px('body', 'front', 4, 7, buckle); P.px('jacket', 'front', 3, 2, buckle); P.px('jacket', 'front', 4, 2, [226, 54, 70]);
      for (const s of ['R', 'L']) { const O = 'pant' + s; for (const f of ['right', 'left', 'back']) P.rect(O, f, 0, 0, 3, 7, mul(a, 0.92)); P.rect(O, 'front', s === 'R' ? 0 : 2, 0, s === 'R' ? 1 : 3, 7, a); for (const f of ['right', 'left', 'back']) P.rect(O, f, 0, 7, 3, 7, [246, 244, 238]); P.rect(O, 'front', s === 'R' ? 0 : 2, 7, s === 'R' ? 1 : 3, 7, [246, 244, 238]); } break;
    case 'bones': { torso(a); sleeve(12, a); const w = mix(b, white, 0.7), wd = mul(w, 0.82); for (const f of ['front', 'back']) { P.rect('body', f, 3, 0, 4, 11, wd); for (const y of [1, 3, 5]) { P.rect('body', f, 1, y, 6, y, w); } P.px('body', f, 1, 6, w); P.px('body', f, 6, 6, w); P.rect('body', f, 2, 9, 5, 10, w); P.px('body', f, 1, 9, w); P.px('body', f, 6, 9, w); }
      for (const s of ['R', 'L']) for (const k of ['arm', 'leg']) { P.band(k + s, 0, 11, a); for (const f of ['front', 'back', 'right', 'left']) { P.rect(k + s, f, 1, 0, 2, 4, w); P.rect(k + s, f, 1, 6, 2, 10, w); P.rect(k + s, f, 0, 5, 3, 5, wd); } P.rect(k + s, 'front', 0, 11, 3, 11, w); } break; }
    case 'lab': torso(b); sleeve(11, white, mul(white, 0.86)); neck(1); P.rect('jacket', 'front', 0, 0, 2, 11, white); P.rect('jacket', 'front', 5, 0, 7, 11, white); jacketAll(white, 11); P.rect('jacket', 'front', 2, 0, 2, 4, mul(white, 0.84)); P.rect('jacket', 'front', 5, 0, 5, 4, mul(white, 0.84)); P.px('jacket', 'front', 6, 3, [60, 110, 220]); P.px('jacket', 'front', 7, 3, [220, 60, 60]); P.rect('jacket', 'front', 6, 4, 7, 5, mul(white, 0.88)); P.rect('body', 'front', 3, 1, 4, 8, a); P.rect('body', 'front', 3, 1, 4, 1, aD);
      for (const s of ['R', 'L']) { const O = 'pant' + s; for (const f of ['right', 'left', 'back']) P.rect(O, f, 0, 0, 3, 5, mul(white, 0.92)); P.rect(O, 'front', s === 'R' ? 0 : 2, 0, s === 'R' ? 1 : 3, 5, white); } break;
    case 'camo': { torso(a); sleeve(10, a, aD); const c3 = mix(a, b, 0.5); for (const q of ['body', 'armR', 'armL']) for (const f of SIDES) for (let y = 0; y < (q === 'body' ? 11 : 9); y++) for (let x = 0; x < 8; x++) { const r = hash((x >> 1) + (f === 'back' ? 9 : f === 'left' ? 5 : 0), (y >> 1) + q.charCodeAt(3) * 3); if (r > 0.4) P.px(q, f, x, y, r > 0.78 ? b : r > 0.58 ? aD : c3); } neck(); withBelt(); break; }
    case 'space': for (const q of ['body', 'jacket', 'armR', 'armL']) P.each(q, SIDES, (x, y, f, c) => { const r = hash(x * 5 + (f === 'back' ? 31 : 0), y * 7 + q.length * 3); if (q === 'body' && f === 'front' && y === 0 && (x === 3 || x === 4)) return null; return r > 0.93 ? [255, 250, 220] : mix(mul(c, 0.8), mix(b, [120, 60, 200], 0.35), Math.max(0, Math.sin(y * 0.55 + x * 0.35)) * 0.6); }); break;
  }
  // ---- a pattern over the main colour of the top
  const near = (c, q) => Math.abs(c[0] - q[0]) + Math.abs(c[1] - q[1]) + Math.abs(c[2] - q[2]) < 40;
  const isMain = (c) => near(c, a) || near(c, aD) || near(c, aL) || near(c, mul(a, 0.95)) || near(c, mul(a, 0.9));
  const plainTop = ['suit', 'robot', 'astronaut', 'knight', 'bones', 'space', 'camo', 'lab', 'hawaii', 'flannel'].includes(o.top);
  if (o.pattern !== 'none' && !plainTop) {
    const rule = {
      fade: (x, y) => Math.min(1, y / 10), dots: (x, y) => (x % 3 === 1 && y % 3 === 1 ? 1 : 0), checks: (x, y) => ((x >> 1) + (y >> 1)) % 2, stars: (x, y, f) => (hash(x * 3 + f.length, y * 5) > 0.84 ? 1 : 0), splash: (x, y, f) => (hash((x >> 1) + f.length * 3, (y >> 1) + 60) > 0.58 ? 1 : hash(x + f.length, y + 90) > 0.86 ? 1 : 0),
      sash: (x, y, f) => (f === 'front' ? Math.abs(x - (7 - y * 0.66)) < 1.3 : f === 'back' ? Math.abs(x - y * 0.66) < 1.3 : 0) ? 1 : 0, halves: (x, y, f, q) => (q === 'armL' || q === 'sleeveL' || (q !== 'armR' && q !== 'sleeveR' && (f === 'left' || (f === 'front' ? x > 3 : f === 'back' && x < 4))) ? 1 : 0), zigzag: (x, y) => ((y + [0, 1, 2, 1][x % 4]) % 4 === 0 ? 1 : 0),
    }[o.pattern];
    for (const q of ['body', 'jacket', 'armR', 'armL', 'sleeveR', 'sleeveL']) if (o.pattern !== 'sash' || q === 'body' || q === 'jacket') P.each(q, SIDES, (x, y, f, c) => { if (!isMain(c)) return null; const t = rule(x, y, f, q); return t ? mix(c, b, t) : null; });
  }
  // ---- sleeves cut or sewn on
  if (o.sleeves !== 'auto') for (const s of ['R', 'L']) {
    const A = 'arm' + s, S = 'sleeve' + s, c = o.sleeves === 'odd' ? (s === 'L' ? b : a) : a;
    if (o.sleeves === 'none' || o.sleeves === 'short') { const n = o.sleeves === 'none' ? 0 : 4; if (n) { P.band(A, 0, 3, a); P.band(A, 3, 3, aD); } P.band(A, n, 11, sk, 0.05); P.band(A, 11, 11, skD); P.cap(A, 'top', n ? a : sk); P.cap(A, 'bottom', skD); P.clear(S, n, 11); } else { P.band(A, 0, 10, c); P.band(A, 10, 10, mul(c, 0.82)); P.cap(A, 'top', c); P.clear(S, 0, 11); }
  }
  // ---- what is worn round the waist, neck and hands
  const wc = rgb(o.waistColor), wcD = mul(wc, 0.72);
  if (o.waist !== 'auto') {
    for (const f of SIDES) { const [u, v, w] = faceRect(P.L.body, f); for (let x = 0; x < w; x++) { const i = ((v + 9) * 64 + u + x) * 4; P.px('body', f, x, 11, [P.d[i], P.d[i + 1], P.d[i + 2]], 0.02); } }
    if (o.waist !== 'none') { for (const q of ['body', 'jacket']) { P.band(q, 10, 11, wc); P.band(q, 11, 11, wcD); } if (o.waist === 'belt' || o.waist === 'tools') P.rect('jacket', 'front', 3, 10, 4, 11, buckle, 0.02); if (o.waist === 'sash') { P.band('jacket', 9, 9, mix(wc, white, 0.15)); for (let x = 0; x < 8; x += 2) P.px('jacket', 'front', x, 10, wcD); } }
    if (o.waist === 'hipbag') for (let k = 0; k < 10; k++) { P.px('jacket', 'front', Math.round(k * 0.7), k, wcD); P.px('jacket', 'back', 7 - Math.round(k * 0.7), k, wcD); }
  }
  const nc = rgb(o.neckColor), ncD = mul(nc, 0.72), gold = [240, 192, 64], goldD = [196, 146, 36], J = (x, y, c) => P.px('jacket', 'front', x, y, c, 0.03);
  if (o.neck === 'chain') { for (const [x, y] of [[1, 0], [2, 1], [3, 2], [4, 2], [5, 1], [6, 0]]) J(x, y, (x + y) % 2 ? gold : goldD); J(3, 3, gold); J(4, 3, gold); }
  else if (o.neck === 'medal') { for (const [x, y] of [[1, 0], [2, 1], [2, 2], [3, 3], [4, 3], [5, 2], [5, 1], [6, 0]]) J(x, y, nc); }
  else if (o.neck === 'collar') { P.band('jacket', 0, 0, ncD); for (const f of SIDES) for (const x of [0, 2, 4, 6]) P.px('jacket', f, x, 0, [214, 218, 228]); }
  else if (o.neck === 'beads') { for (const f of SIDES) for (let x = 0; x < 8; x++) P.px('jacket', f, x, 0, x % 2 ? nc : mix(nc, white, 0.6)); for (const [x, y] of [[1, 1], [2, 2], [3, 3], [4, 3], [5, 2], [6, 1]]) J(x, y, x % 2 ? nc : mix(nc, white, 0.6)); }
  else if (o.neck === 'kerchief') { P.band('jacket', 0, 0, nc); for (const [y, x0, x1] of [[1, 1, 6], [2, 2, 5], [3, 3, 4]]) for (let x = x0; x <= x1; x++) J(x, y, (x + y) % 3 ? nc : ncD); }
  const hdC = rgb(o.handColor), hdD = mul(hdC, 0.74), hdL = mix(hdC, white, 0.22);
  if (o.hands !== 'none') for (const s of ['R', 'L']) {
    const A = 'arm' + s, S = 'sleeve' + s, out = s === 'R' ? 'right' : 'left';
    if (o.hands === 'gloves' || o.hands === 'claws') { for (const q of [A, S]) { P.band(q, 9, 11, hdC); P.band(q, 9, 9, hdL); } P.cap(A, 'bottom', hdD); P.cap(S, 'bottom', hdD); }
    else if (o.hands === 'fingerless') { P.clear(S, 8, 11); P.band(A, 8, 10, hdC); P.band(A, 8, 8, hdL); P.band(A, 11, 11, sk); for (const x of [0, 2]) P.px(A, 'front', x, 10, sk); }
    else if (o.hands === 'wraps') { P.clear(S, 7, 11); for (let y = 7; y < 12; y++) P.band(A, y, y, y % 2 ? [238, 232, 216] : [204, 196, 176]); P.cap(A, 'bottom', [204, 196, 176]); }
    else if (o.hands === 'bands') for (const q of [A, S]) { P.band(q, 8, 9, hdC); P.band(q, 9, 9, hdD); }
    else if (o.hands === 'watch' && s === 'L') { for (const q of [A, S]) { P.band(q, 9, 9, hdC); P.rect(q, out, 1, 8, 2, 10, [214, 218, 228]); P.rect(q, out, 1, 9, 2, 9, [120, 226, 255], 0.02); } }
    else if (o.hands === 'long') { P.clear(S, 0, 11); P.band(A, 4, 11, hdC); P.band(A, 4, 4, hdL); P.cap(A, 'bottom', hdD); }
    else if (o.hands === 'robot' && s === 'R') { const m = [150, 158, 172]; P.clear(S, 0, 11); P.band(A, 0, 11, m); P.cap(A, 'top', m); P.cap(A, 'bottom', [92, 98, 110]); for (const y of [0, 5, 9]) P.band(A, y, y, [78, 84, 96]); for (const f of SIDES) { P.rect(A, f, 1, 2, 2, 3, hdC, 0.02); P.px(A, f, 1, 7, hdL, 0.02); P.px(A, f, 2, 7, hdL, 0.02); } }
  }
  shoes();

  if (o.emblem === 'letter' && !['suit', 'robot', 'astronaut', 'onesie', 'dress', 'knight', 'coat', 'royal', 'bones', 'lab', 'gi', 'leather', 'raincoat', 'hawaii'].includes(o.top)) {
    const big = lum(a) > 150 ? [34, 34, 42] : white, R = LETTERS[o.letter] || LETTERS.J, on = (part, face, x0) => { for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) if ((+R[y] >> (2 - x)) & 1) P.px(part, face, x0 + x, 3 + y, big, 0.02); };
    on('body', 'front', 3); if (['jacket', 'varsity', 'hoodie', 'space'].includes(o.top)) on('jacket', 'back', 3); else on('body', 'back', 3);
  }
  if (o.emblem !== 'none' && EMBLEM[o.emblem] && !['suit', 'robot', 'astronaut', 'overalls', 'onesie', 'dress', 'knight', 'coat', 'vest', 'royal', 'bones', 'lab', 'gi', 'leather', 'raincoat', 'hawaii'].includes(o.top)) {
    const pal = { y: [250, 208, 70], r: [226, 62, 72], w: [244, 244, 248], k: [28, 26, 30], o: [236, 110, 40], b: [90, 180, 240], g: [96, 190, 84], G: [54, 130, 56], c: [110, 226, 240], C: [54, 160, 196] };
    const back = o.top === 'jacket' || o.top === 'varsity' || o.top === 'hoodie' || o.top === 'space';                       // jackets wear it on the back too
    P.art('body', 'front', 2 - (o.emblem === 'star' ? 1 : 0), back ? 3 : 3, EMBLEM[o.emblem], pal);
    if (back) P.art('jacket', 'back', 1, 4, EMBLEM[o.emblem], pal);
  }

  // ---- glasses that sit flat on the face
  const g = rgb(o.glassesColor), G = (x, y, c) => P.px('hat', 'front', x, y, c, 0.03), arm = (y) => { for (const f of ['right', 'left']) P.rect('hat', f, 0, y, 7, y, mul(g, 0.9)); };
  if (o.glasses === 'round' || o.glasses === 'square') { for (const x of [0, 3, 4, 7]) G(x, 4, g); if (o.glasses === 'square') for (const x of [0, 1, 2, 3, 4, 5, 6, 7]) G(x, 3, g); else { for (const x of [1, 2, 5, 6]) G(x, 3, g); } for (const x of [1, 2, 5, 6]) G(x, 5, g); arm(3); }
  else if (o.glasses === 'shades') { for (const x of [0, 1, 2, 3, 4, 5, 6, 7]) G(x, 3, g); for (const x of [0, 1, 2, 5, 6, 7]) G(x, 4, x === 1 || x === 6 ? mix(g, [255, 255, 255], 0.3) : mul(g, 0.75)); arm(3); }
  else if (o.glasses === 'visor') { for (let x = 0; x < 8; x++) { G(x, 3, mix(g, [255, 255, 255], 0.25)); G(x, 4, x === 2 || x === 3 ? mix(g, [255, 255, 255], 0.6) : g); } arm(3); arm(4); }
  else if (o.glasses === 'eyepatch') { G(5, 4, g); G(6, 4, g); G(5, 3, g); G(6, 3, g); G(6, 5, g); for (const [x, y] of [[4, 2], [3, 2], [2, 1], [1, 1], [0, 0], [7, 3]]) G(x, y, g); }
  else if (o.glasses === 'heart' || o.glasses === 'star') { const l = mix(g, [255, 255, 255], 0.35), S = o.glasses === 'heart' ? [[0, 3], [2, 3], [0, 4], [1, 4], [2, 4], [1, 5]] : [[1, 3], [0, 4], [1, 4], [2, 4], [0, 5], [2, 5]]; for (const [x, y] of S) for (const X of [x, 7 - x]) G(X, y, x === 1 && y === 4 ? l : g); G(3, 4, g); G(4, 4, g); arm(3); }
  else if (o.glasses === 'monocle') { for (const [x, y] of [[5, 3], [6, 3], [4, 4], [7, 4], [5, 5], [6, 5], [7, 6], [7, 7]]) G(x, y, g); }
  else if (o.glasses === 'threed') { for (let x = 0; x < 8; x++) { G(x, 3, [244, 244, 246]); G(x, 4, x === 1 || x === 2 ? [228, 50, 50] : x === 5 || x === 6 ? [50, 120, 236] : [244, 244, 246]); G(x, 5, x === 3 || x === 4 ? sk : [244, 244, 246]); } for (const f of ['right', 'left']) P.rect('hat', f, 0, 3, 7, 3, [226, 226, 230]); }
  else if (o.glasses === 'ski') { for (let x = 0; x < 8; x++) for (let y = 3; y < 6; y++) G(x, y, x === 0 || x === 7 ? mul(g, 0.5) : mix(mix(g, [255, 180, 80], (5 - y) * 0.3), [255, 255, 255], x === 2 || x === 3 - (y - 3) ? 0.45 : 0)); for (const y of [3, 4, 5]) arm(y); }
  else if (o.glasses === 'pixel') { for (let x = 0; x < 8; x++) G(x, 3, [18, 18, 22]); for (const k of [0, 4]) { for (const x of [0, 1, 2]) G(k + x + (k ? 1 : 0), 4, [18, 18, 22]); G(k + 1 + (k ? 1 : 0), 5, [18, 18, 22]); G(k + (k ? 1 : 0), 4, white); G(k + 1 + (k ? 1 : 0), 5, white); } for (const f of ['right', 'left']) P.rect('hat', f, 0, 3, 7, 3, [18, 18, 22]); }
  return withPaint(P.d, o.paint);
}

// ---------------------------------------------------------------- skin files
const cv64 = () => Object.assign(document.createElement('canvas'), { width: 64, height: 64 });
// Turn a loaded picture into 64x64 pixels. Old 64x32 skins have one arm and one leg, which are mirrored for the other side.
export function skinFromImage(img) {
  const c = cv64(), x = c.getContext('2d', { willReadFrequently: true });
  x.imageSmoothingEnabled = false;
  const W = img.naturalWidth || img.width, H = img.naturalHeight || img.height;
  if (!(W === H || W === H * 2) || W < 64 || W > 1024 || W % 64) throw new Error('A skin picture must be 64×64 pixels.');
  x.drawImage(img, 0, 0, W, H, 0, 0, 64, W === H ? 64 : 32);
  if (W === H * 2) {
    const S = skinLayout(false);
    for (const [from, to] of [['armR', 'armL'], ['legR', 'legL']]) for (const [ff, tf] of [['front', 'front'], ['back', 'back'], ['right', 'left'], ['left', 'right'], ['top', 'top'], ['bottom', 'bottom']]) {
      const [a, b, w, h] = faceRect(S[from], ff), [p, q] = faceRect(S[to], tf);
      x.save(); x.translate(p + w, q); x.scale(-1, 1); x.drawImage(c, a, b, w, h, 0, 0, w, h); x.restore();
    }
  }
  const id = x.getImageData(0, 0, 64, 64), solid = skinLayout(false);
  // the inner layer is never see-through
  for (const k of ['head', 'body', 'armR', 'armL', 'legR', 'legL']) for (const f of ['front', 'back', 'left', 'right', 'top', 'bottom']) { const [u, v, w, h] = faceRect(solid[k], f); for (let j = v; j < v + h; j++) for (let i = u; i < u + w; i++) id.data[(j * 64 + i) * 4 + 3] = 255; }
  x.putImageData(id, 0, 0);
  return { data: id.data, url: c.toDataURL('image/png') };
}
export function loadSkinUrl(url) { return new Promise((res, rej) => { const i = new Image(); i.onload = () => { try { res(skinFromImage(i)); } catch (e) { rej(e); } }; i.onerror = () => rej(new Error('That file is not a picture the game can read.')); i.src = url; }); }

// ---------------------------------------------------------------- 3D extras. Boxes are in the part's own space: the head runs
// from y 0 to 8, the body from 0 to 12, x and z are centred, and the face looks towards -z.
const flip = (b) => Object.assign({}, b, { o: [-(b.o[0] + b.s[0]), b.o[1], b.o[2]] });
export const pair = (...bs) => bs.concat(bs.map(flip));
const dark = (h, k) => { const c = mul(rgb(h), k); return '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''); };
const lite = (h, t) => { const c = mix(rgb(h), [255, 255, 255], t); return '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join(''); };

// helmet: hair and headgear are hidden under it; noHat: hair shows but no hat (crowns); noBack: a cloak covers the back
export function lookBoxes(look, { helmet = false, noHat = false, noBack = false, noChest = false } = {}) {
  const o = noHat && look.hat !== 'none' ? Object.assign({}, look, { hat: 'none' }) : look, out = { head: [], body: [], parts: [] };
  const N = PAT.noise, C = PAT.cloth, M = PAT.metal, h = o.hairColor, h2 = dark(h, 0.72);
  const hc = o.hatColor, hd = dark(hc, 0.72), hl = lite(hc, 0.3);
  if (!helmet) {
    const painted = !!o.file;                                                                          // a loaded skin brings its own hair
    const covered = out.covered = !['none', 'headphones', 'cat', 'bunny', 'horns', 'halo', 'crown', 'flowers', 'headband', 'antennae', 'unicorn', 'bow', 'antlers', 'foxears', 'laurel'].includes(o.hat);
    if (!painted && o.hair === 'afro' && !covered) out.head.push(box([-5.5, 4.4, -4.9], [11, 6.8, 10.8], h, PAT.wool, h2), box([-5.2, 1.6, -1.6], [10.4, 3.4, 7.4], h, PAT.wool, h2));
    else if (!painted && o.hair === 'afro') out.head.push(...pair(box([4, 1.4, -2.6], [2, 4.4, 7.4], h, PAT.wool, h2)), box([-5, 1.4, 3], [10, 5, 2.6], h, PAT.wool, h2));
    if (!painted && o.hair === 'mohawk' && !covered) out.head.push(box([-1, 7.6, -4.4], [2, 3, 3], h, N, h2), box([-1, 7.6, -1.6], [2, 3.8, 3], h, N, h2), box([-1, 6.8, 1.2], [2, 3.8, 3.4], h, N, h2), box([-1, 3.4, 3.9], [2, 4.2, 1.5], h, N, h2));
    if (!painted && o.hair === 'spiky' && !covered) for (const [x, y, z, w, t] of [[-3.8, 8, -4, 2.2, 2], [-1.2, 8, -3.8, 2.4, 3], [1.6, 8, -4, 2.2, 2.2], [-3.2, 8, -0.8, 2.2, 2.6], [0.4, 8, -0.8, 2.6, 3], [-1.4, 8, 1.8, 2.6, 2.4], [2, 8, 1.4, 2, 2]]) out.head.push(box([x, y, z], [w, t, w], h, N, h2));
    if (!painted && o.hair === 'curly' && !covered) for (const [x, y, z] of [[-4.6, 6.6, -4.8], [-1.6, 7.2, -5], [1.6, 6.6, -4.8], [-4.9, 6.4, -1], [2, 7, -1], [-2, 7.6, 1], [-4.6, 5, 2.4], [1.6, 5.4, 2.6]]) out.head.push(box([x, y, z], [3, 2.6, 3], h, PAT.wool, h2));
    if (!painted && o.hair === 'bun' && !covered) out.head.push(box([-2, 7.6, 0.6], [4, 3.4, 4], h, N, h2), box([-1.6, 7.4, 0.2], [3.2, 0.9, 4.8], '#c8a040', PAT.flat));
    if (!painted && o.hair === 'ponytail') { out.head.push(box([-1.2, 4.6, 4], [2.4, 2.4, 1.4], '#b03a3a', PAT.flat)); out.parts.push({ name: 'tail', parent: 'head', at: [0, 6, 4.9], rest: [-0.25, 0, 0], sway: 0.5, boxes: [box([-1.4, -7, -0.4], [2.8, 7.4, 2], h, N, h2), box([-0.9, -8.6, 0], [1.8, 1.8, 1.4], h2, N, h2)] }); }
    if (!painted && o.hair === 'braids') out.head.push(...pair(box([4, -2.6, -1.2], [1.6, 5, 1.8], h, N, h2), box([4.1, -3.4, -1.1], [1.4, 0.9, 1.6], '#c84a3a', PAT.flat), box([4.2, -4.8, -1], [1.2, 1.5, 1.4], h, N, h2)));
    if (!painted && o.hair === 'swoop' && !covered) out.head.push(box([-4.6, 7.4, -4.9], [7, 1.9, 5], h, N, h2), box([-4.8, 5.4, -4.9], [3, 2.4, 1.4], h, N, h2));

    const t2 = o.dye === 'none' ? h : o.hairColor2, t3 = dark(t2, 0.72), W2 = PAT.wool;                          // ends of long hair take the second colour
    if (!painted) switch (o.hair) {
      case 'pigtails': for (const s of [1, -1]) out.parts.push({ name: 'pig' + (s > 0 ? 'R' : 'L'), parent: 'head', at: [s * 4.5, 5.6, 1], rest: [0, 0, s * 0.3], sway: 0.3, boxes: [box([-1.2, -0.8, -1.2], [2.4, 1.2, 2.4], '#d84a5a', PAT.flat), box([-1.5, -6.6, -1.5], [3, 6, 3], h, N, h2), box([-1, -8.4, -1], [2, 2, 2], t2, N, t3)] }); break;
      case 'undercut': if (!covered) out.head.push(box([-4.4, 7.5, -4.9], [8.8, 1.7, 8], h, N, h2), box([0.2, 5.6, -4.95], [4.5, 2.2, 1.2], t2, N, t3)); break;
      case 'locs': out.head.push(...pair(...[-2.6, -0.6, 1.4].map((z, i) => box([4.1, -2.8 - i * 0.5, z], [1.2, 6.6 + i * 0.5, 1.3], h, N, h2)), ...[-2.6, -0.6, 1.4].map((z, i) => box([4.15, -3.9 - i * 0.5, z + 0.1], [1.1, 1.2, 1.1], t2, N, t3))), ...[-4.2, -2.1, 0, 2.1].flatMap((x, i) => [box([x, -3.6 - (i % 2), 4.1], [1.5, 7 + (i % 2), 1.2], h, N, h2), box([x + 0.1, -4.8 - (i % 2), 4.15], [1.3, 1.3, 1.1], t2, N, t3)])); break;
      case 'topknot': if (!covered) out.head.push(box([-1.4, 7.9, -0.4], [2.8, 0.8, 2.8], '#2a2420', PAT.flat), box([-1.9, 8.6, -0.9], [3.8, 2.8, 3.8], h, W2, h2), box([-1.1, 11.2, -0.1], [2.2, 0.9, 2.2], t2, W2, t3)); break;
      case 'quiff': if (!covered) out.head.push(box([-4.2, 7.6, -4.9], [8.4, 2.2, 3.6], h, N, h2), box([-3.6, 9.6, -5.3], [7.2, 1.9, 3], t2, N, t3), box([-4.2, 7.6, -1.4], [8.4, 1.3, 5.6], h, N, h2)); break;
      case 'bowl': if (!covered) out.head.push(box([-4.8, 6.9, -4.8], [9.6, 1.9, 9.6], h, N, h2)); break;
      case 'spacebuns': if (!covered) out.head.push(...pair(box([1.7, 7.4, -1.8], [3.4, 0.8, 3.4], '#d84a5a', PAT.flat), box([1.6, 8.1, -1.9], [3.6, 3, 3.6], t2, W2, t3))); break;
      case 'mullet': out.head.push(box([-4.1, -2.6, 3.9], [8.2, 5, 1.3], h, N, h2), box([-3.6, -4, 4], [7.2, 1.6, 1.1], t2, N, t3)); break;
      case 'bob': out.head.push(...pair(box([3.9, -0.8, -2.6], [0.9, 3, 6.8], h, N, h2)), box([-4.6, -0.8, 3.9], [9.2, 3, 0.9], h, N, h2)); break;
      case 'flame': if (!covered) out.head.push(box([-4.3, 7.5, -4.4], [8.6, 2.2, 8.6], h, N, h2), box([-3.3, 9.6, -3.4], [3, 2.6, 3], h, N, t2), box([0.4, 9.6, -3], [3, 3.4, 3], h, N, t2), box([-2.4, 9.6, 0.4], [4, 3.8, 3.2], h, N, t2), box([-2.6, 12.1, -2.8], [1.6, 1.8, 1.6], t2, N, t3), box([1.1, 12.9, -2.3], [1.6, 2.2, 1.6], t2, N, t3), box([-1.2, 13.3, 1.2], [1.8, 2.2, 1.6], t2, N, t3)); break;
    }
    if (!painted) {
      const sk = o.marks === 'clown' ? '#f2ece6' : o.skin, s2 = dark(sk, 0.84), bd = o.beardColor || dark(h, 0.86), bd2 = dark(bd, 0.76);
      if (o.ears === 'elf') out.head.push(...pair(box([4, 2.9, -0.9], [1.1, 2.1, 1.9], sk, PAT.flat), box([4.5, 4.2, -0.3], [1, 1.7, 1.5], sk, PAT.flat), box([4.9, 5.6, 0.3], [0.7, 1.3, 1], s2, PAT.flat)));
      if (o.ears === 'big') out.head.push(...pair(box([4, 1.9, -0.7], [1.7, 3.6, 1.5], sk, PAT.flat), box([4.5, 2.6, -0.85], [0.9, 2, 0.3], s2, PAT.flat)));
      if (o.ears === 'studs') out.head.push(...pair(box([4.4, 1.5, -0.5], [0.5, 1.1, 1], '#f0c040', M, '#b48a12')));
      if (o.nose === 'big') out.head.push(box([-0.9, 1.9, -5.3], [1.8, 2.3, 1.4], sk, PAT.flat), box([-1.3, 1.9, -5], [2.6, 1, 1.1], s2, PAT.flat));
      if (o.nose === 'clown') out.head.push(box([-1.2, 1.8, -5.7], [2.4, 2.3, 1.8], '#e23a3a', PAT.flat));
      if (o.nose === 'snout') out.head.push(box([-1.8, 1.3, -5.4], [3.6, 2.2, 1.5], lite(sk, 0.18), PAT.flat), ...pair(box([0.5, 2, -5.55], [0.7, 0.8, 0.3], s2, PAT.flat)));
      if (o.beard === 'long') out.head.push(box([-3.4, -2.2, -4.7], [6.8, 3, 2.2], bd, N, bd2), box([-2.5, -5, -4.5], [5, 3, 1.8], bd, N, bd2), box([-1.3, -6.6, -4.3], [2.6, 1.8, 1.4], bd, N, bd2));
      if (o.beard === 'braided') out.head.push(box([-3, -1.4, -4.7], [6, 2, 2.2], bd, N, bd2), ...pair(box([0.5, -4.4, -4.6], [1.6, 3.2, 1.6], bd, N, bd2), box([0.4, -5.2, -4.7], [1.8, 0.9, 1.8], '#e0b040', M, '#a07818'), box([0.7, -6.6, -4.5], [1.2, 1.5, 1.3], bd, N, bd2)));
      if (o.glasses === 'monocle') out.head.push(box([0.9, 2.5, -4.9], [3.1, 3.1, 0.35], o.glassesColor, M, dark(o.glassesColor, 0.7)), box([1.5, 3.1, -5], [1.9, 1.9, 0.3], '#cfe8f4', PAT.ice));
    }

    const ring = (y, t, e, c, p, c2) => [box([-e, y, -e], [2 * e, t, 0.9], c, p, c2), box([-e, y, e - 0.9], [2 * e, t, 0.9], c, p, c2), ...pair(box([e - 0.9, y, -e + 0.9], [0.9, t, 2 * e - 1.8], c, p, c2))];
    const hood = (c, c2, p = C) => [box([-4.8, 7.2, -4.9], [9.6, 1.7, 9.7], c, p, c2), box([-4.8, -0.4, 3.9], [9.6, 7.6, 0.9], c, p, c2), ...pair(box([3.95, -0.4, -4.7], [0.85, 7.6, 8.6], c, p, c2))];
    switch (o.hat) {
      case 'cap': case 'backcap': { const s = o.hat === 'cap' ? 1 : -1; out.head.push(box([-4.6, 5.8, -4.6], [9.2, 3, 9.2], hc, C, hd), box([-0.6, 8.8, -0.6], [1.2, 0.5, 1.2], hl, PAT.flat), box([-3.8, 5.8, s > 0 ? -8 : 4.6], [7.6, 0.8, 3.4], hd, C, hd), box([-1.6, 6.6, s > 0 ? -4.9 : 4.4], [3.2, 1.6, 0.5], hl, PAT.flat)); break; }
      case 'propeller': out.head.push(...pair(box([0, 5.8, -4.6], [4.6, 3, 4.6], hc, C, hd), box([0, 5.8, 0], [4.6, 3, 4.6], hl, C, hc)), box([-3.6, 5.8, -7.4], [7.2, 0.7, 2.9], hd, C, hd), box([-0.4, 8.8, -0.4], [0.8, 1.6, 0.8], '#d8c040', PAT.flat)); out.parts.push({ name: 'prop', parent: 'head', at: [0, 10.4, 0], spin: 9, boxes: [box([-4, 0, -0.6], [8, 0.4, 1.2], '#e04848', PAT.flat)] }); break;
      case 'beanie': out.head.push(box([-4.6, 5.4, -4.6], [9.2, 3.6, 9.2], hc, C, hd), box([-4.9, 4.8, -4.9], [9.8, 2, 9.8], hd, C, hc), box([-1.4, 9, -1.4], [2.8, 2.6, 2.8], hl, PAT.wool, hc)); break;
      case 'headphones': out.head.push(box([-4.8, 8, -0.9], [9.6, 1, 1.8], '#2a2c32', N), ...pair(box([4.1, 4, -0.9], [0.8, 4.4, 1.8], '#2a2c32', N), box([4.2, 1.8, -2], [1.7, 4, 4], hc, M, hd), box([5.9, 2.8, -1], [0.3, 2, 2], hl, PAT.glow, hl, 0, 1.2))); break;
      case 'crown': out.head.push(...ring(6.6, 2, 4.7, '#e8bc28', M, '#b48a12')); for (const x of [-4.7, -0.8, 3.1]) for (const z of [-4.7, 3.1]) out.head.push(box([x, 8.6, z], [1.6, 1.8, 1.6], '#e8bc28', M, '#b48a12')); out.head.push(...pair(box([3.1, 8.6, -0.8], [1.6, 1.8, 1.6], '#e8bc28', M, '#b48a12')), box([-0.7, 7, -5], [1.4, 1.3, 0.5], hc, PAT.glow, hc, 0, 0.5)); break;
      case 'tophat': out.head.push(box([-6.2, 7.6, -6.2], [12.4, 0.9, 12.4], '#1c1c22', C, '#0e0e12'), box([-4.2, 8.5, -4.2], [8.4, 7, 8.4], '#1c1c22', C, '#0e0e12'), box([-4.4, 8.5, -4.4], [8.8, 1.8, 8.8], hc, C, hd)); break;
      case 'cowboy': out.head.push(box([-6.4, 7.2, -7.2], [12.8, 0.8, 14.4], hc, PAT.leather, hd), ...pair(box([6.2, 7.4, -5.8], [1.2, 1.8, 11.6], hc, PAT.leather, hd)), box([-4, 8, -4.2], [8, 3.6, 8.4], hc, PAT.leather, hd), ...pair(box([1.2, 11.6, -3.6], [2.4, 0.9, 7.2], hc, PAT.leather, hd)), box([-4.2, 8, -4.4], [8.4, 1, 8.8], '#4a2e1a', PAT.leather)); break;
      case 'wizard': out.head.push(box([-6.8, 7, -6.8], [13.6, 0.9, 13.6], hc, C, hd), box([-4.4, 7.9, -4.4], [8.8, 3, 8.8], hc, C, hd), box([-4.6, 7.9, -4.6], [9.2, 1.2, 9.2], '#d8b040', C), box([-3.2, 10.9, -3], [6.4, 3, 6.4], hc, C, hd), box([-2, 13.9, -1.4], [4, 2.8, 4.2], hc, C, hd), box([-1, 16.2, 0.4], [2, 2, 3.2], hc, C, hd), box([-1, 9.4, -4.7], [2, 2, 0.4], '#ffe070', PAT.glow, '#ffe070', 0, 0.8)); break;
      case 'viking': out.head.push(box([-4.7, 5.6, -4.7], [9.4, 3.2, 9.4], '#a8adb6', M, '#7a808a'), box([-3.4, 8.8, -3.4], [6.8, 1.2, 6.8], '#a8adb6', M, '#7a808a'), box([-4.9, 5.2, -4.9], [9.8, 1.4, 9.8], '#c8963a', M, '#8a6420'), box([-0.7, 2.6, -5.1], [1.4, 3, 0.7], '#c8963a', M), ...pair(box([4.7, 6.4, -1.2], [2.4, 2.4, 2.4], '#efe6d0', N, '#cbbf9f'), box([6.4, 7.6, -1], [2, 3, 2], '#efe6d0', N, '#cbbf9f'), box([6.8, 10.4, -0.7], [1.3, 2.2, 1.4], '#fffaf0', N, '#e0d6ba'))); break;
      case 'cat': out.head.push(...pair(box([1.6, 8, -1.6], [2.6, 1.4, 1.4], hc, N, hd), box([2, 9.4, -1.6], [1.8, 1.1, 1.4], hc, N, hd), box([2.6, 10.5, -1.6], [0.9, 0.9, 1.4], hc, N, hd), box([2.2, 8.2, -1.8], [1.4, 1.5, 0.3], '#f0a0b0', PAT.flat))); break;
      case 'bunny': out.head.push(...pair(box([0.9, 8, -1], [2.2, 7.6, 1.2], hl, N, hc), box([1.4, 8.6, -1.2], [1.2, 6, 0.3], '#f0a0b0', PAT.flat))); break;
      case 'party': [[3.4, 2.4], [2.6, 2.2], [1.8, 2.2], [1, 2]].reduce((y, [r, t], i) => { out.head.push(box([-r, y, -r], [2 * r, t, 2 * r], i % 2 ? hl : hc, C, hd)); return y + t; }, 8); out.head.push(box([-1.1, 16.6, -1.1], [2.2, 2, 2.2], '#ffe070', PAT.wool, '#f0a030')); break;
      case 'santa': out.head.push(box([-4.9, 5.6, -4.9], [9.8, 2.2, 9.8], '#f4f4f8', PAT.wool, '#d8dce6'), box([-4.3, 7.8, -4.3], [8.6, 2.6, 8.6], hc, C, hd), box([-3, 10.4, -2.4], [6.6, 2.2, 6.4], hc, C, hd), box([1.4, 10.8, -1], [4.4, 1.8, 3.6], hc, C, hd), box([5.2, 8.6, -0.6], [2.6, 2.6, 2.6], '#f4f4f8', PAT.wool, '#d8dce6')); break;
      case 'horns': out.head.push(...pair(box([2.4, 7.6, -3.4], [2, 2, 2], hc, N, hd), box([3.4, 9.2, -3.2], [1.7, 2, 1.7], hc, N, hd), box([3.8, 11, -3.6], [1.1, 1.8, 1.4], lite(hc, 0.5), N, hc))); break;
      case 'hood': out.head.push(...hood(hc, hd), box([-5, -0.6, -4.9], [10, 1.3, 9.8], hd, C, hc)); break;
      case 'frog': out.head.push(...hood(hc, hd), ...pair(box([1.6, 8.4, -4.6], [3, 3, 2.8], hc, C, hd), box([2.1, 9, -4.9], [2, 2, 0.5], '#fbfbf4', PAT.flat), box([2.6, 9.3, -5.1], [1, 1.3, 0.4], '#1a1a20', PAT.flat))); break;
      case 'panda': out.head.push(...hood(hc, hd), ...pair(box([2.8, 8, -1.8], [3, 2.8, 1.8], '#1c1c22', PAT.wool, '#0e0e12'), box([1, 7.4, -5], [1.8, 1.5, 0.4], '#1c1c22', PAT.flat))); break;
      case 'chick': out.head.push(...hood(hc, hd), box([-0.6, 9, -1.4], [1.2, 2, 1], hc, PAT.wool, hd), box([-0.5, 10.4, -0.6], [1, 1.2, 1.6], hc, PAT.wool, hd), box([-1.4, 7.2, -6.2], [2.8, 1.2, 1.6], '#e88a2a', PAT.flat), ...pair(box([2, 7.9, -5], [1, 1, 0.4], '#1a1a20', PAT.flat))); break;
      case 'fox': out.head.push(...hood(hc, hd), ...pair(box([1.8, 8.6, -2.6], [3, 1.6, 1.6], hc, C, hd), box([2.3, 10.2, -2.6], [2, 1.4, 1.6], hc, C, hd), box([2.8, 11.6, -2.6], [1, 1, 1.6], '#2a1c16', PAT.flat), box([2.3, 8.9, -2.8], [1.6, 1.8, 0.3], '#f6ead8', PAT.flat))); break;
      case 'shark': out.head.push(...hood(hc, hd), box([-0.7, 8.8, -1.6], [1.4, 2, 5], hd, C, hc), box([-0.6, 10.6, 0.2], [1.2, 1.8, 3.2], hd, C, hc), ...pair(box([3, 7.6, -5], [1.1, 1, 0.4], '#14161c', PAT.flat), ...[0.1, 1.5, 2.9].map(x => box([x, 6, -5], [1, 1, 0.5], '#fbfbf4', PAT.flat)), box([4.5, 1.4, -1], [0.5, 2.6, 0.5], hd, PAT.flat), box([4.5, 1.4, 0.6], [0.5, 2.6, 0.5], hd, PAT.flat))); break;
      case 'dino': out.head.push(...hood(hc, hd), ...[[-3.4, 2.2], [-0.6, 2.8], [2.2, 2.2]].map(([z, t]) => box([-0.8, 8.8, z], [1.6, t, 2], '#e8a030', C, '#b87818')), box([-0.8, 4.6, 4.7], [1.6, 2.4, 1.8], '#e8a030', C, '#b87818'), box([-0.8, 1.2, 4.7], [1.6, 2.2, 1.4], '#e8a030', C, '#b87818'), ...pair(box([2, 8.7, -4.6], [2, 1.6, 1.8], hc, C, hd), box([2.5, 9, -4.9], [1, 1, 0.4], '#1a1a20', PAT.flat), box([1.3, 6.2, -5], [0.9, 1, 0.4], '#fbfbf4', PAT.flat))); break;
      case 'chef': out.head.push(box([-4.6, 6.4, -4.6], [9.2, 2.8, 9.2], '#e6e4dc', C, '#cfccc2'), box([-5.4, 9.2, -5.4], [10.8, 3.4, 10.8], hc, PAT.wool, hd), box([-4, 12.4, -4], [8, 1.6, 8], hc, PAT.wool, hd)); break;
      case 'pirate': out.head.push(box([-4.6, 6.4, -4.6], [9.2, 2, 9.2], hc, C, hd), box([-6.4, 7, -5.9], [12.8, 3.6, 1.3], hc, C, hd), box([-3.6, 10.6, -5.7], [7.2, 1.4, 1.1], hc, C, hd), box([-6.4, 7, 4.2], [12.8, 2.6, 1.3], hc, C, hd), box([-3.8, 8.4, -4], [7.6, 1.8, 8], hd, C, hc), box([-6.5, 10.1, -6.1], [12.9, 0.7, 0.4], '#d8b040', M), box([-1.2, 8.3, -6.2], [2.4, 1.9, 0.4], '#f2eee0', PAT.flat), box([-0.7, 7.6, -6.2], [1.4, 0.8, 0.4], '#f2eee0', PAT.flat), ...pair(box([0.2, 8.9, -6.35], [0.7, 0.7, 0.3], '#1a1a20', PAT.flat))); break;
      case 'helm': out.head.push(...hood('#a8adb6', '#7a808a', M), box([-4.8, 6, -5], [9.6, 1.2, 0.9], '#c8ccd4', M, '#8a909a'), box([-0.6, 1.6, -5.1], [1.2, 5, 0.7], '#c8ccd4', M, '#8a909a'), ...pair(box([3.4, 0, -5], [1.4, 6, 1], '#8a909a', M, '#6a7078')), box([-0.8, 9, -3.6], [1.6, 2.4, 3], hc, PAT.wool, hd), box([-0.8, 9, -0.6], [1.6, 3, 3], hc, PAT.wool, hd), box([-0.8, 7.6, 2.4], [1.6, 3.4, 3.4], hc, PAT.wool, hd)); break;
      case 'flowers': out.head.push(...ring(6.7, 0.9, 4.8, '#4f8a3a', PAT.moss, '#356628'), ...[[-4.4, -5.2, hc], [-1, -5.4, '#fbf6e8'], [2.4, -5.2, '#f4cf48'], [4.2, -1.4, hc], [-5.6, -1.4, '#a878d8'], [4.2, 2.4, '#fbf6e8'], [-5.6, 2.4, hc], [-1, 4, '#f4cf48']].flatMap(([x, z, c]) => [box([x, 6.4, z], [2, 1.8, 1.4], c, PAT.flat), box([x + 0.6, 6.9, z - 0.2], [0.8, 0.8, 1.8], '#f8d860', PAT.flat)])); break;
      case 'pumpkin': out.head.push(box([-5, -0.6, -5], [10, 9.6, 10], hc, PAT.stripes, hd, 0.4), box([-0.9, 9, -0.9], [1.8, 1.8, 1.8], '#5a7a34', PAT.bark), ...pair(box([1.2, 4.2, -5.2], [2.2, 2, 0.4], '#ffd060', PAT.glow, '#ffd060', 0, 1.1), box([0, 1.2, -5.2], [3.4, 1.2, 0.4], '#ffd060', PAT.glow, '#ffd060', 0, 1.1), box([2.4, 2.2, -5.2], [1.1, 0.9, 0.4], '#ffd060', PAT.glow, '#ffd060', 0, 1.1))); break;
      case 'headband': out.head.push(...ring(4.9, 1.5, 4.75, hc, C, hd), box([-1.9, 2, 4.6], [1.5, 3.4, 0.5], hc, C, hd), box([0.3, 2.8, 4.6], [1.5, 2.6, 0.5], hd, C, hc)); break;
      case 'beret': out.head.push(box([-4.7, 6.9, -4.7], [9.4, 1.2, 9.4], hd, C, hc), box([-3.9, 7.9, -4.9], [9.6, 1.9, 10], hc, C, hd), box([0.6, 9.7, -0.4], [0.9, 0.9, 0.9], hd, C)); break;
      case 'fedora': out.head.push(box([-6, 6.9, -6.4], [12, 0.8, 12.8], hc, C, hd), box([-4.5, 7.7, -4.7], [9, 3.2, 9.4], hc, C, hd), box([-4.7, 7.7, -4.9], [9.4, 1.3, 9.8], hl, C, hc), ...pair(box([0.9, 10.9, -3.9], [3.2, 0.9, 7.8], hc, C, hd))); break;
      case 'hardhat': out.head.push(box([-4.8, 6.2, -4.8], [9.6, 2.5, 9.6], hc, M, hd), box([-3.9, 8.7, -4], [7.8, 1.3, 8], hc, M, hd), box([-0.9, 9.5, -4.3], [1.8, 1, 8.6], hl, M, hc), box([-4.9, 5.8, -6.8], [9.8, 0.8, 11.6], hd, M, hc), box([-1.3, 6.9, -5.7], [2.6, 2.2, 1], '#4a4f5a', M), box([-0.9, 7.3, -5.9], [1.8, 1.4, 0.4], '#fff2b0', PAT.glow, '#fff2b0', 0, 1.2)); break;
      case 'ushanka': out.head.push(box([-4.8, 6.2, -4.8], [9.6, 3, 9.6], hc, C, hd), box([-4.9, 6, -5.7], [9.8, 3, 1.3], hl, W2, hc), ...pair(box([4.2, -0.6, -2.2], [1.3, 7, 4.8], hl, W2, hc)), box([-4.4, 2.4, 4.2], [8.8, 4, 1.2], hl, W2, hc)); break;
      case 'bucket': out.head.push(box([-4.7, 7, -4.7], [9.4, 2.6, 9.4], hc, C, hd), box([-5.9, 5.6, -5.9], [11.8, 1.5, 11.8], hd, C, hc), box([-4.8, 7, -4.8], [9.6, 0.8, 9.6], hl, C, hc)); break;
      case 'antennae': out.head.push(box([-4.7, 7.9, -0.7], [9.4, 0.7, 1.4], hd, N), ...pair(box([4.1, 4.4, -0.7], [0.7, 4, 1.4], hd, N), box([1.9, 8.5, -0.3], [0.6, 3.6, 0.6], '#2a2c32', N), box([1.2, 12, -1], [2, 2, 2], hc, PAT.glow, hl, 0, 0.7))); break;
      case 'unicorn': out.head.push(box([-1.1, 7.7, -4.3], [2.2, 2, 2.2], hl, M, hc), box([-0.8, 9.6, -4.4], [1.6, 2, 1.6], hc, M, hl), box([-0.5, 11.5, -4.5], [1, 2, 1], hl, M, hc), ...pair(box([2, 7.9, -1.4], [1.8, 2.4, 1], '#f6f2ee', N, '#e0d8d0'), box([2.4, 8.2, -1.6], [1, 1.5, 0.3], '#f0a0b0', PAT.flat))); break;
      case 'bow': out.head.push(...pair(box([0.7, 7.9, -1], [3.6, 3.8, 1.8], hc, C, hd), box([3.9, 8.5, -0.8], [0.9, 2.6, 1.4], hd, C, hc)), box([-0.9, 8.8, -1.3], [1.8, 2, 2.3], hl, C, hc)); break;
      case 'antlers': out.head.push(...pair(box([1.8, 7.9, -0.9], [1.1, 3, 1.1], hc, PAT.bark, hd), box([2.6, 10.3, -0.9], [3.2, 1, 1.1], hc, PAT.bark, hd), box([5, 11, -0.9], [1, 2.8, 1.1], hc, PAT.bark, hd), box([3, 11, -0.9], [0.9, 2, 1.1], hl, PAT.bark, hc))); break;
      case 'foxears': out.head.push(...pair(box([1.6, 7.9, -1.6], [3, 1.6, 1.5], hc, N, hd), box([2.1, 9.5, -1.6], [2, 1.4, 1.5], hc, N, hd), box([2.6, 10.9, -1.6], [1, 1, 1.5], '#2a1c16', PAT.flat), box([2.2, 8.2, -1.85], [1.7, 1.7, 0.3], '#f6ead8', PAT.flat))); break;
      case 'mushroom': out.head.push(box([-4.6, 6.4, -4.6], [9.2, 1, 9.2], '#f0e6d0', N, '#d8ccb0'), box([-6, 7.2, -6], [12, 2.9, 12], hc, N, hd), box([-4.5, 10, -4.5], [9, 1.9, 9], hc, N, hd), box([-2.4, 11.8, -2.4], [4.8, 0.9, 4.8], hc, N, hd), box([-3.6, 8, -6.2], [2.2, 1.6, 0.4], '#fbf6ec', PAT.flat), box([1.6, 8.6, -6.2], [1.6, 1.2, 0.4], '#fbf6ec', PAT.flat), ...pair(box([6, 8, -1.4], [0.3, 1.7, 2.4], '#fbf6ec', PAT.flat)), box([-3.4, 11.7, -3.6], [2, 0.5, 2], '#fbf6ec', PAT.flat), box([1.6, 11.7, 0.8], [2.2, 0.5, 2.2], '#fbf6ec', PAT.flat)); break;
      case 'space': out.head.push(box([-5.5, 8.1, -5.3], [11, 1.1, 10.8], '#e8ebf0', M, '#b8bec8'), box([-5.5, -0.5, 4.7], [11, 8.7, 1], '#e8ebf0', M, '#b8bec8'), ...pair(box([4.6, -0.5, -2.4], [1, 8.7, 7.2], '#e8ebf0', M, '#b8bec8'), box([5.5, 2.4, -0.6], [0.8, 3, 3], hc, M, hd), box([4.5, -0.5, -5.3], [1, 8.7, 0.9], '#c8ced8', M)), box([-5.5, 6.7, -5.9], [11, 1.8, 1.2], hc, M, hd), box([-5.5, -1.1, -5.3], [11, 1.1, 10.8], '#b8bec8', M)); break;
      case 'kabloo': out.head.push(box([-4.9, 8.4, -4.9], [9.8, 1.5, 9.8], hc, N, hd), box([-3.6, 9.8, -3.6], [7.2, 1, 7.2], hl, N, hc), box([-0.5, 10.7, -0.5], [1, 2, 1], '#d8c8a0', C, '#a89468'), box([-0.8, 12.6, -0.8], [1.6, 1.6, 1.6], '#ffb040', PAT.glow, '#ffe070', 0, 1.3)); break;
      case 'laurel': out.head.push(...ring(6.3, 0.7, 4.7, '#d8b040', M, '#a07c1c'), ...pair(...[-4.4, -2.4, -0.4, 1.6].map((z, i) => box([4.5, 6.5 + (i % 2) * 0.5, z], [0.8, 1.7, 1.5], i % 2 ? '#f0cc58' : '#d8b040', M, '#a07c1c')), box([2.6, 6.8, -5.2], [1.6, 1.5, 0.7], '#f0cc58', M, '#a07c1c'), box([0.8, 6.6, -5.2], [1.4, 1.3, 0.7], '#d8b040', M, '#a07c1c'))); break;
      case 'straw': out.head.push(box([-7.2, 6.9, -7.2], [14.4, 0.8, 14.4], '#dcbc68', PAT.cloth, '#b8963e'), box([-4.5, 7.7, -4.5], [9, 2.9, 9], '#dcbc68', PAT.cloth, '#b8963e'), box([-4.7, 7.7, -4.7], [9.4, 1.2, 9.4], hc, C, hd)); break;
      case 'halo': out.head.push(...ring(11.4, 0.9, 3.8, '#fff0a0', PAT.glow, '#fff0a0').map(q => Object.assign(q, { e: 1.6 }))); break;
    }
    if (o.glasses === 'goggles') out.head.push(box([-4.6, 3, -4.5], [9.2, 0.9, 9], '#3a2a20', PAT.leather), ...pair(box([0.4, 2.4, -5.2], [3.4, 2.6, 1], o.glassesColor, M, dark(o.glassesColor, 0.7)), box([1, 2.9, -5.4], [2.2, 1.6, 0.4], '#7fe0ff', PAT.glow, '#7fe0ff', 0, 0.35)));
  }
  const gear = (names, boxes) => { for (const s of names) out.parts.push({ name: 'on' + s, parent: s, at: [0, 0, 0], boxes: boxes(s) }); };
  if (o.hands === 'claws') { const q = o.slim ? 1.5 : 2; gear(['armR', 'armL'], () => [-1, 0, 1].map(k => box([k * (q - 0.5) - 0.25, -12, -2.9], [0.5, 2.8, 0.7], '#e4e8f0', M, '#9aa2b0'))); }
  if (o.shoeStyle === 'slippers') { const c = lite(o.shoes, 0.3); gear(['legR', 'legL'], () => [box([-1.7, -9.6, -3], [1, 2.6, 0.8], c, PAT.wool, o.shoes), box([0.7, -9.6, -3], [1, 2.6, 0.8], c, PAT.wool, o.shoes)]); }
  if (!noChest) {
    const nc = o.neckColor, n2 = dark(nc, 0.72), nl = lite(nc, 0.25), wc = o.waistColor, w2 = dark(wc, 0.72);
    switch (o.neck) {
      case 'scarf': out.body.push(box([-4.5, 10.3, -2.8], [9, 2, 5.6], nc, C, n2), box([1.2, 4.6, -3.1], [2.3, 5.9, 0.8], nc, C, n2), box([1.2, 5.4, -3.2], [2.3, 0.9, 1], nl, C, nc), box([1.2, 3.9, -3], [2.3, 0.8, 0.6], n2, C, nc)); break;
      case 'bowtie': out.body.push(box([-0.6, 10.2, -3], [1.2, 1.3, 0.8], nl, C, nc), ...pair(box([0.5, 9.9, -2.9], [2.1, 1.9, 0.6], nc, C, n2))); break;
      case 'medal': out.body.push(box([-1.3, 5.9, -2.9], [2.6, 2.6, 0.6], '#f0c040', M, '#b48a12'), box([-0.6, 6.6, -3.05], [1.2, 1.2, 0.3], '#fff0b0', M, '#f0c040')); break;
      case 'chain': out.body.push(box([-0.9, 7, -2.7], [1.8, 1.8, 0.5], '#f0c040', M, '#b48a12')); break;
      case 'phones': out.body.push(box([-4.4, 10.6, 1.9], [8.8, 1.3, 1.3], '#2a2c32', N), ...pair(box([3.9, 10.6, -1.6], [0.9, 1.3, 4], '#2a2c32', N), box([2.2, 9.2, -3.4], [2.6, 2.8, 1.8], nc, M, n2))); break;
    }
    switch (o.waist) {
      case 'tools': out.body.push(...pair(box([2.4, -1, -2.9], [1.9, 2.6, 1], wc, PAT.leather, w2)), box([-4.7, -0.8, -1.2], [0.9, 2.4, 2.4], w2, PAT.leather, wc), box([-3.1, 1, -2.7], [0.5, 1.6, 0.5], '#c8ccd4', M), box([2.8, 1, -2.7], [0.6, 1.4, 0.5], '#d8402f', PAT.flat)); break;
      case 'champion': out.body.push(box([-2.3, -0.4, -3], [4.6, 3, 0.9], '#f0c040', M, '#b48a12'), box([-1, 0.4, -3.2], [2, 1.5, 0.4], '#e0384a', PAT.ice, '#a01828'), ...pair(box([2.6, 0, -2.8], [1.3, 2, 0.6], '#f0c040', M, '#b48a12'))); break;
      case 'hipbag': out.body.push(box([3.9, -2.4, -1.9], [1.7, 4, 3.8], wc, PAT.leather, w2), box([4.1, -0.4, -2.1], [1.7, 1.8, 4.2], w2, PAT.leather, wc), box([5.6, -0.6, -0.5], [0.4, 1, 1], '#d8b040', M)); break;
      case 'sash': out.body.push(box([-3.4, -3.6, -2.7], [1.8, 4.2, 0.6], wc, C, w2), box([-1.9, -2.6, -2.75], [1.5, 3.2, 0.5], w2, C, wc)); break;
    }
  }
  if (!noBack) {
    const bc = o.backColor, b2 = dark(bc, 0.72), bl = lite(bc, 0.35);
    switch (o.back) {
      case 'cape': out.parts.push({ name: 'cape', parent: 'body', at: [0, 11.8, 2.3], rest: [-0.08, 0, 0], sway: 1, boxes: [box([-5, -16, 0], [10, 16, 0.8], bc, C, b2), box([-5.1, -16.4, -0.1], [10.2, 1.2, 1], bl, C, bc), box([-5.2, -1, -0.3], [10.4, 1.4, 1.2], bl, C, bc)] }); break;
      case 'backpack': out.body.push(box([-3.6, 1.2, 2.2], [7.2, 9.4, 3.8], bc, C, b2), box([-3.8, 7.4, 2.1], [7.6, 3.4, 4.2], b2, C, bc), box([-2.4, 2, 6], [4.8, 3.6, 1.2], bl, C, bc), box([-0.7, 6.6, 6.2], [1.4, 1.4, 0.5], '#d8b040', M), ...pair(box([1.6, 2, -2.5], [1.2, 9.6, 0.5], b2, C), box([1.6, 11.4, -2.5], [1.2, 0.8, 5], b2, C), box([3.6, 1.6, 2.8], [1, 3.4, 2.4], bl, C, bc))); break;
      case 'longcape': out.parts.push({ name: 'cape', parent: 'body', at: [0, 11.8, 2.3], rest: [-0.05, 0, 0], sway: 1, boxes: [box([-5.4, -20, 0], [10.8, 20, 0.8], bc, C, b2), box([-5.5, -20.4, -0.1], [11, 1.4, 1], '#e8c040', C, '#b89020')] }); out.body.push(...pair(box([3.2, 10.8, -2.9], [1.9, 2.2, 5.8], bc, C, b2)), box([-5, 10.8, 2.2], [10, 2.8, 1], bc, C, b2), box([-0.9, 10, -2.9], [1.8, 1.6, 0.6], '#e8c040', M)); break;
      case 'guitar': out.parts.push({ name: 'guitar', parent: 'body', at: [0.4, 5.4, 2.4], rest: [0, 0, 0.6], boxes: [box([-3.2, -5.4, 0], [6.4, 4.6, 1.7], bc, PAT.bark, b2), box([-2.5, -1, 0], [5, 3.2, 1.7], bc, PAT.bark, b2), box([-1.1, -2.6, 1.6], [2.2, 2.2, 0.3], '#1a1410', PAT.flat), box([-0.7, 2, 0.5], [1.4, 8, 1], '#4a3020', PAT.bark), box([-1.2, 9.8, 0.4], [2.4, 2.2, 1], b2, PAT.bark), box([-0.35, -4.6, 1.65], [0.7, 14, 0.25], '#e8e4d8', PAT.flat)] }); break;
      case 'quiver': out.parts.push({ name: 'quiver', parent: 'body', at: [0, 6, 2.4], rest: [0, 0, -0.45], boxes: [box([-1.8, -5, 0], [3.6, 8.6, 2.8], bc, PAT.leather, b2), box([-2, 2.8, -0.2], [4, 1.1, 3.2], b2, PAT.leather, bc), ...[[-1.2, 0.5, '#e8e4d8'], [0.3, 1.2, '#d8402f'], [-0.4, 1.9, '#e8e4d8']].flatMap(([x, z, c]) => [box([x, 3.6, z], [0.5, 2.4, 0.5], '#9a7a4a', PAT.flat), box([x - 0.4, 5.4, z - 0.3], [1.3, 2, 1.1], c, PAT.flat)])] }); break;
      case 'teddy': out.body.push(box([-2.2, 2, 2.3], [4.4, 4.8, 3], bc, PAT.wool, b2), box([-2.3, 6.6, 2.2], [4.6, 4, 3.4], bc, PAT.wool, b2), ...pair(box([1.3, 10.1, 3], [1.7, 1.7, 1.1], bc, PAT.wool, b2), box([2, 4.6, 1], [1.6, 1.8, 3.4], bc, PAT.wool, b2), box([1, 0.8, 2.6], [1.8, 1.8, 3], bc, PAT.wool, b2), box([0.7, 8.8, 5.5], [0.7, 0.8, 0.3], '#17120f', PAT.flat)), box([-1.1, 7.1, 5.4], [2.2, 1.6, 0.7], bl, PAT.wool, bc), box([-0.4, 8, 6], [0.8, 0.6, 0.3], '#17120f', PAT.flat)); break;
      case 'shield': out.body.push(box([-4, 1, 2.3], [8, 10, 1], bc, PAT.bark, b2), box([-5, 2, 2.3], [10, 8, 1], bc, PAT.bark, b2), box([-5.2, 5.4, 3.2], [10.4, 1.2, 0.4], '#a8adb6', M), box([-0.6, 0.8, 3.2], [1.2, 10.4, 0.4], '#a8adb6', M), box([-1.6, 4.4, 3.3], [3.2, 3.2, 1.1], '#c8ccd4', M, '#8a909a')); break;
      case 'scroll': out.parts.push({ name: 'scroll', parent: 'body', at: [0, 5.6, 2.3], rest: [0, 0, 0.5], boxes: [box([-6, -1.7, 0], [12, 3.4, 3.2], '#efe4bc', N, '#d8c890'), ...pair(box([5.8, -1.2, 0.4], [1.6, 2.4, 2.4], bc, PAT.bark, b2)), box([-1.1, -1.9, -0.2], [2.2, 3.8, 3.6], bc, C, b2)] }); break;
      case 'balloons': [[0, 0, bc], [-3.4, -3, lite(bc, 0.35)], [3.2, -2, dark(bc, 0.78)]].forEach(([x, y, c], i) => out.parts.push({ name: 'balloon' + i, parent: 'body', at: [x * 0.3, 7, 2.6], rest: [-0.12 - i * 0.05, 0, -x * 0.055], sway: 0.25, boxes: [box([-0.15, 0, 0], [0.3, 13 + y, 0.3], '#e8e8ec', PAT.flat), box([-1.9, 13 + y, -1.7], [3.8, 4.6, 3.8], c, M, dark(c, 0.85)), box([-0.5, 12.4 + y, -0.2], [1, 0.8, 1], dark(c, 0.7), PAT.flat)] })); break;
      case 'foxtail': case 'cattail': case 'devil': {
        const fx = o.back === 'foxtail', dv = o.back === 'devil';
        out.parts.push({ name: 'tailB', parent: 'body', at: [0, 1.4, 1.8], rest: [fx ? -0.75 : -0.6, 0, 0], sway: 0.35, boxes: fx ? [box([-1.3, -3, -1], [2.6, 3.4, 2.4], bc, N, b2), box([-2, -8.4, -1.7], [4, 5.6, 3.8], bc, PAT.wool, b2), box([-1.5, -11.2, -1.2], [3, 3, 2.8], '#f6f2ea', PAT.wool, '#dcd4c8')] : [box([-0.6, -8.6, -0.6], [1.2, 9, 1.2], bc, N, b2), dv ? box([-1.7, -10.4, -0.5], [3.4, 1.9, 1], bc, N, b2) : box([-0.7, -10.4, -0.7], [1.4, 2, 1.4], bl, N, bc), ...(dv ? [box([-0.8, -11.9, -0.45], [1.6, 1.7, 0.9], bc, N, b2)] : [])] }); break;
      }
      case 'fairy': case 'butterfly': case 'bat':
        for (const s of [1, -1]) {
          const X = (x, w) => s > 0 ? x : -x - w, k = '#1e1a22', q = o.back === 'bat' ? [box([X(0, 10), 4, 0], [10, 1.1, 1], k, N), box([X(0.4, 3), -2.4, 0.3], [3, 6.6, 0.5], bc, C, b2), box([X(3.4, 3), -3.8, 0.3], [3, 8, 0.5], bc, C, b2), box([X(6.4, 2.8), -2, 0.3], [2.8, 6.2, 0.5], bc, C, b2), box([X(9.4, 0.9), 1, 0], [0.9, 3.4, 0.8], k, N)]
            : o.back === 'butterfly' ? [box([X(0.4, 8.6), -0.4, 0], [8.6, 9, 0.5], k, N), box([X(1, 7.2), 0.4, 0.15], [7.2, 7.4, 0.5], bc, N, b2), box([X(5.4, 2), 5, 0.3], [2, 2, 0.5], bl, PAT.flat), box([X(0.4, 6.4), -7.4, 0], [6.4, 7.2, 0.5], k, N), box([X(1, 5), -6.6, 0.15], [5, 5.8, 0.5], bl, N, bc), box([X(3, 1.8), -5.4, 0.3], [1.8, 1.8, 0.5], bc, PAT.flat)]
              : [box([X(0.4, 3), 0, 0], [3, 7, 0.3], bl, PAT.glow, bc, 0, 0.35), box([X(3.4, 3), 2, 0], [3, 7.4, 0.3], bl, PAT.glow, bc, 0, 0.35), box([X(6.4, 1.8), 4.6, 0], [1.8, 4.4, 0.3], bc, PAT.glow, bl, 0, 0.35), box([X(0.4, 4), -5.4, 0], [4, 5, 0.3], bc, PAT.glow, bl, 0, 0.3)];
          out.parts.push({ name: 'wing' + (s > 0 ? 'R' : 'L'), parent: 'body', at: [s * 0.9, 7, 2.4], rest: [0, s * -0.45, s * 0.08], flap: s, boxes: q });
        }
        break;
      case 'shell': out.body.push(box([-4.8, 0.4, 2.1], [9.6, 11, 1.4], '#e8dcb0', N, '#c8b888'), box([-4.2, 1, 3.3], [8.4, 9.8, 1.6], bc, PAT.scales, b2), box([-3, 2.4, 4.8], [6, 7, 1.3], bc, PAT.scales, b2)); break;
      case 'jetpack': out.body.push(box([-1, 3, 2.2], [2, 6, 1.8], '#3a3e46', M), ...pair(box([0.6, 1.4, 2.4], [3.2, 8.6, 3.2], bc, M, b2), box([1, 10, 2.8], [2.4, 1.6, 2.4], '#e0483a', M), box([1, 0.2, 2.8], [2.4, 1.4, 2.4], '#2c2f36', M), box([1.4, -0.9, 3.2], [1.6, 1.2, 1.6], '#ffb040', PAT.glow, '#ffb040', 0, 1.6), box([1.6, 1, -2.4], [1, 10.4, 0.4], '#3a3e46', C))); break;
      case 'katanas': for (const s of [1, -1]) out.parts.push({ name: 'blade' + s, parent: 'body', at: [0, 6, 3 + s * 0.35], rest: [0, 0, s * 0.72], boxes: [box([-0.7, -8, -0.4], [1.4, 12, 0.9], '#23252b', N, '#141519'), box([-1.2, 4, -0.8], [2.4, 0.6, 1.6], '#d8b040', M), box([-0.6, 4.6, -0.5], [1.2, 4.4, 1], bc, C, b2)] }); break;
      case 'wings': case 'dragon': {
        const dr = o.back === 'dragon';
        for (const s of [1, -1]) {
          const X = (x, w) => s > 0 ? x : -x - w, q = [];
          if (dr) { q.push(box([X(0, 11), 3, 0], [11, 1.2, 1.2], b2, PAT.scales, bc), box([X(10, 1.2), -7, 0], [1.2, 10.6, 1], b2, PAT.scales, bc)); for (const [x, w, y, t] of [[0.6, 3, -5, 8], [3.6, 3.2, -7, 10], [6.8, 3.4, -5.6, 8.6]]) q.push(box([X(x, w), y, 0.3], [w, t, 0.5], bc, N, b2)); for (const x of [3.2, 6.4]) q.push(box([X(x, 0.7), -7.6, 0.1], [0.7, 10.6, 0.8], b2, N)); }
          else for (const [x, w, y, t] of [[0, 2.6, -2, 5], [2.4, 2.6, -4.4, 8.6], [4.8, 2.6, -6.4, 11.6], [7.2, 2.4, -5, 11], [9.4, 1.8, -1.6, 7.6]]) q.push(box([X(x, w), y, (x % 5) * 0.12], [w, t, 0.8], bl, PAT.feathers, bc));
          out.parts.push({ name: 'wing' + (s > 0 ? 'R' : 'L'), parent: 'body', at: [s * 1.2, 8, 2.4], rest: [0, s * -0.5, s * 0.12], flap: s, boxes: q });
        }
        break;
      }
    }
  }
  return out;
}

// ---------------------------------------------------------------- finished skins, remembered per look
const done = new Map(), files = new Map();
export function skinData(look) {
  if (look.file) {
    let f = files.get(look.file);
    if (!f) { files.set(look.file, f = { data: null }); loadSkinUrl(look.file).then(q => { f.data = q.data; }, () => { f.data = paintSkin(look); }); }
    if (f.data && look.paint) { if (f.paint !== look.paint) { f.paint = look.paint; f.over = withPaint(new Uint8ClampedArray(f.data), look.paint); } return f.over; }
    if (f.data) return f.data;
  }
  const key = JSON.stringify(look);
  let d = done.get(key);
  if (!d) { if (done.size > 60) done.clear(); done.set(key, d = paintSkin(look)); }
  return d;
}
