export type LearningStageMode =
  | 'nature_tree'
  | 'water_cycle'
  | 'volcano_cutaway'
  | 'space_cosmos'
  | 'animal_anatomy'
  | 'chemistry_bench';

export type AnimalSpeciesId = 'mammal' | 'bird' | 'fish' | 'amphibian';

export interface LessonStep {
  label: string;
  title: string;
  explanation: string;
  focusTarget: string;
  keyTerm: string;
}

export interface InteractiveLesson {
  id: string;
  topic: string;
  title: string;
  summary: string;
  mode: LearningStageMode;
  recommendedAnimal?: AnimalSpeciesId;
  equationOrFormula?: string;
  steps: LessonStep[];
  quickTakeaway: string;
  funFact: string;
  source: 'ai' | 'preset';
}

export const DEFAULT_LESSONS: Record<string, InteractiveLesson> = {
  photosynthesis: {
    id: 'lesson-photosynthesis',
    topic: 'Photosynthesis',
    title: 'How Photosynthesis Works',
    summary: 'Watch a living tree turn sunlight, water, and air into food and fresh oxygen — no complicated lab jargon.',
    mode: 'nature_tree',
    equationOrFormula: 'Sunlight + Water + CO₂  →  Sugar (Food) + Oxygen',
    steps: [
      {
        label: '1 · Roots',
        title: 'Roots drink water from the soil',
        explanation: 'Tiny root hairs underground pull water and dissolved minerals out of the damp earth. That water travels straight up inside hollow tubes in the trunk called xylem.',
        focusTarget: 'roots',
        keyTerm: 'Xylem flow (Water rising)',
      },
      {
        label: '2 · Sunlight',
        title: 'Green leaves soak up sunlight',
        explanation: 'Inside each green leaf are microscopic solar panels called chloroplasts filled with chlorophyll. They absorb warm golden energy from the sun to power the tree.',
        focusTarget: 'sun',
        keyTerm: 'Chlorophyll (Solar energy)',
      },
      {
        label: '3 · Air (CO₂)',
        title: 'Leaves breathe in carbon dioxide',
        explanation: 'Tiny pores under each leaf (stomata) open gently to pull carbon dioxide gas right out of the surrounding breeze.',
        focusTarget: 'air',
        keyTerm: 'Stomata (Breathing pores)',
      },
      {
        label: '4 · Food & O₂',
        title: 'Sugar feeds the tree, oxygen floats free',
        explanation: 'Using sunlight energy, the leaf combines water and carbon dioxide into sweet sugar (glucose) to help the tree grow, and releases fresh oxygen back into the sky for us to breathe!',
        focusTarget: 'oxygen',
        keyTerm: 'Glucose + Oxygen release',
      },
    ],
    quickTakeaway: 'Trees literally build their solid trunks, branches, and fruit out of sunlight, water, and invisible carbon dioxide in the air.',
    funFact: 'One large mature tree can produce enough fresh oxygen each day for about 2 to 4 people!',
    source: 'preset',
  },
  waterCycle: {
    id: 'lesson-water-cycle',
    topic: 'The Water Cycle',
    title: 'How Water Travels Around Earth',
    summary: 'Follow a single droplet from sunlit lake evaporation up into fluffy clouds and back down as gentle rain.',
    mode: 'water_cycle',
    equationOrFormula: 'Evaporation  →  Condensation  →  Rain  →  Collection',
    steps: [
      {
        label: '1 · Warm Up',
        title: 'Sun heats rivers and lakes',
        explanation: 'Warm sunlight gives water molecules on the surface enough energy to turn into invisible vapor and float gently upward into the sky.',
        focusTarget: 'evaporation',
        keyTerm: 'Evaporation',
      },
      {
        label: '2 · Clouds Form',
        title: 'Cool air gathers vapor into clouds',
        explanation: 'High above the ground where the air is cool, rising vapor turns back into millions of tiny floating water droplets that bunch together as white clouds.',
        focusTarget: 'clouds',
        keyTerm: 'Condensation',
      },
      {
        label: '3 · Rainfall',
        title: 'Heavy droplets fall back as rain',
        explanation: 'When enough cloud droplets bump and merge together, they grow too heavy to float and drift down to nourish hills, trees, and soil.',
        focusTarget: 'rain',
        keyTerm: 'Precipitation',
      },
      {
        label: '4 · Flow Back',
        title: 'Streams return water to the lake',
        explanation: 'Rain soaks into underground soil to feed roots and trickles downhill into streams and lakes — ready to begin the loop again.',
        focusTarget: 'collection',
        keyTerm: 'Runoff & Groundwater',
      },
    ],
    quickTakeaway: 'Earth never creates brand-new water — every glass you drink has been recycled through clouds, rivers, and oceans for billions of years.',
    funFact: 'A single water droplet spends about 9 days drifting in the sky before falling back down as rain or snow!',
    source: 'preset',
  },
  volcano: {
    id: 'lesson-volcano',
    topic: 'How Volcanoes Erupt',
    title: 'Inside a Volcano',
    summary: 'Peek inside a cutaway mountain to see molten magma rise from deep underground to the glowing crater.',
    mode: 'volcano_cutaway',
    equationOrFormula: 'Deep Heat + Trapped Gas  →  Rising Magma  →  Eruption',
    steps: [
      {
        label: '1 · Magma Chamber',
        title: 'Molten rock collects deep below',
        explanation: 'Extreme heat far underground melts rock into thick glowing magma that gathers in a natural pocket beneath the mountain.',
        focusTarget: 'chamber',
        keyTerm: 'Magma Chamber',
      },
      {
        label: '2 · Pressure Builds',
        title: 'Trapped gases push upward',
        explanation: 'Just like shaking a fizzy bottle, dissolved gas bubbles expand and push the hot lighter magma straight up the central pipe.',
        focusTarget: 'vent',
        keyTerm: 'Main Vent',
      },
      {
        label: '3 · Eruption',
        title: 'Lava & ash spill into open air',
        explanation: 'When pressure pops open the crater, glowing magma becomes lava streaming down the slopes while ash drifts into the sky.',
        focusTarget: 'crater',
        keyTerm: 'Lava Flow',
      },
      {
        label: '4 · New Land',
        title: 'Cooled lava builds fresh rock',
        explanation: 'As glowing lava cools, it hardens into dark solid basalt rock, slowly growing taller volcanic islands and mineral-rich soil.',
        focusTarget: 'slope',
        keyTerm: 'Igneous Rock',
      },
    ],
    quickTakeaway: 'Underground it is called magma; once it breaks out into open air, it is called lava.',
    funFact: 'Volcanic soil cools rich in minerals, making slopes near old volcanoes some of the best farmland on Earth!',
    source: 'preset',
  },
  cosmos: {
    id: 'lesson-cosmos',
    topic: 'Solar System Orbits',
    title: 'Why Planets Orbit the Sun',
    summary: 'See how gravity keeps Earth and neighboring planets smoothly gliding in calm elliptical loops around our star.',
    mode: 'space_cosmos',
    equationOrFormula: 'Gravity Pull  +  Forward Speed  =  Stable Orbit',
    steps: [
      {
        label: '1 · The Sun',
        title: 'A massive star anchors the center',
        explanation: 'The Sun holds over 99% of the entire solar system’s mass, creating a deep gentle gravitational pull reaching billions of kilometers.',
        focusTarget: 'sun',
        keyTerm: 'Solar Gravity',
      },
      {
        label: '2 · Sideways Speed',
        title: 'Planets move fast sideways',
        explanation: 'Instead of falling straight inward, each planet travels quickly forward — constantly curving around the Sun in a graceful orbit.',
        focusTarget: 'earth',
        keyTerm: 'Orbital Velocity',
      },
      {
        label: '3 · Habitable Zone',
        title: 'Earth sits at the just-right distance',
        explanation: 'Close enough for warm liquid oceans, far enough not to boil — Earth’s calm path sustains trees, rivers, and life.',
        focusTarget: 'zone',
        keyTerm: 'Goldilocks Zone',
      },
      {
        label: '4 · Outer Giants',
        title: 'Ringed worlds patrol far out',
        explanation: 'Further from the Sun, giant gas planets like Saturn carry icy sparkling rings and dozens of drifting moons.',
        focusTarget: 'saturn',
        keyTerm: 'Gas Giants',
      },
    ],
    quickTakeaway: 'An orbit is simply falling gently toward the Sun while moving sideways fast enough to keep missing it!',
    funFact: 'Earth zooms around the Sun at roughly 107,000 km/h — yet we feel completely still because everything moves smoothly together.',
    source: 'preset',
  },
};
