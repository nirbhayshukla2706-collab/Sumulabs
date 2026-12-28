import { BadgeDef, ExperimentMeta, LabId } from '../types';

export const LAB_META: Record<
  LabId,
  {
    name: string;
    shortName: string;
    tagline: string;
    accentText: string;
    accentBorder: string;
    accentBg: string;
    image?: string;
  }
> = {
  physics: {
    name: 'Physics Lab',
    shortName: 'Physics',
    tagline: 'Mechanics, circuits, and wave optics',
    accentText: 'text-cyan-600 dark:text-cyan-400',
    accentBorder: 'border-cyan-500/30',
    accentBg: 'bg-cyan-500/10',
    image: '/src/assets/images/lab_physics_thumb_1797852915039.jpg',
  },
  chemistry: {
    name: 'Chemistry Lab',
    shortName: 'Chemistry',
    tagline: 'Elements, reactions, matter states, and pH',
    accentText: 'text-violet-600 dark:text-violet-400',
    accentBorder: 'border-violet-500/30',
    accentBg: 'bg-violet-500/10',
    image: '/src/assets/images/lab_chemistry_thumb_1797852914674.jpg',
  },
  biology: {
    name: 'Biology Lab',
    shortName: 'Biology',
    tagline: 'Cells, body systems, photosynthesis, and ecosystems',
    accentText: 'text-emerald-600 dark:text-emerald-400',
    accentBorder: 'border-emerald-500/30',
    accentBg: 'bg-emerald-500/10',
    image: '/src/assets/images/lab_biology_thumb_1797852914968.jpg',
  },
  astronomy: {
    name: 'Astronomy Lab',
    shortName: 'Astronomy',
    tagline: '3D solar system, planetary gravity, and lunar cycles',
    accentText: 'text-blue-600 dark:text-blue-400',
    accentBorder: 'border-blue-500/30',
    accentBg: 'bg-blue-500/10',
  },
  mathematics: {
    name: 'Mathematics Lab',
    shortName: 'Mathematics',
    tagline: 'Graphing, geometry, and visual algebra',
    accentText: 'text-indigo-600 dark:text-indigo-400',
    accentBorder: 'border-indigo-500/30',
    accentBg: 'bg-indigo-500/10',
  },
};

export const EXPERIMENTS: ExperimentMeta[] = [
  // PHYSICS
  {
    id: 'pendulum',
    title: 'Pendulum Simulator',
    lab: 'physics',
    shortDescription: 'Investigate harmonic oscillation, gravity, string length, and energy conservation.',
    difficulty: 'Beginner',
    duration: '8 min',
    xp: 50,
    tags: ['mechanics', 'oscillation', 'gravity', 'period', 'energy'],
    popular: true,
    objectives: [
      'Measure how pendulum length affects its oscillation period.',
      'Compare oscillation speed across Earth, Moon, Mars, and Jupiter gravity.',
      'Observe continuous exchange between potential and kinetic energy.',
    ],
    instructions: [
      'Adjust Length, Gravity, and Starting Angle sliders to configure the pendulum.',
      'Press Start to release the bob and count oscillations in real time.',
      'Compare the live measured period with the small-angle formula T = 2π√(L/g).',
    ],
    equations: [
      { label: 'Small-Angle Period', formula: 'T = 2π √(L / g)', meaning: 'Valid accurately when initial angle θ₀ is small (< 15°).' },
      { label: 'Equation of Motion', formula: 'd²θ/dt² = −(g / L) sin(θ)', meaning: 'Exact nonlinear angular acceleration integrated via RK4.' },
      { label: 'Mechanical Energy', formula: 'E = mgh + ½mv²', meaning: 'Total energy stays constant when air damping is zero.' },
    ],
    explanation:
      'A simple pendulum swings back and forth because gravity pulls the displaced bob toward its lowest equilibrium point. Its inertia carries it past the center, converting kinetic energy back into gravitational potential energy. Surprisingly, for small angles, the period depends on length and gravity—not on mass.',
    teacherGuide: {
      objective: 'Help students discover the square-root relationship between string length and period.',
      demoPrompt: 'Ask the class: "If we quadruple the string length from 0.5 m to 2.0 m, does the period quadruple or double?"',
      presetSuggestion: 'Compare L = 0.5 m vs L = 2.0 m at θ₀ = 15° on Earth (9.81 m/s²).',
      misconception: 'Many students assume heavier bobs or larger starting angles dramatically speed up a pendulum.',
    },
  },
  {
    id: 'projectile',
    title: 'Projectile Motion Simulator',
    lab: 'physics',
    shortDescription: 'Launch projectiles with live trajectory arcs, velocity vectors, and range equations.',
    difficulty: 'Intermediate',
    duration: '10 min',
    xp: 60,
    tags: ['kinematics', 'trajectory', 'velocity', 'gravity', 'angle'],
    popular: true,
    objectives: [
      'Find the launch angle that maximizes horizontal range on level ground.',
      'Observe how horizontal velocity stays constant while vertical velocity accelerates.',
      'Compare flight paths across different planets or initial heights.',
    ],
    instructions: [
      'Set Launch Angle, Initial Velocity, Gravity, and Launch Height.',
      'Click Launch to animate the trajectory and store previous trails for comparison.',
      'Toggle Velocity Vectors to inspect vx and vy components along the arc.',
    ],
    equations: [
      { label: 'Horizontal Position', formula: 'x(t) = v₀ cos(θ) · t', meaning: 'Constant horizontal speed without air drag.' },
      { label: 'Vertical Position', formula: 'y(t) = h₀ + v₀ sin(θ) · t − ½gt²', meaning: 'Parabolic curve shaped by uniform gravity.' },
      { label: 'Level Range', formula: 'R = (v₀² sin 2θ) / g', meaning: 'Peaks at θ = 45° when launch height h₀ = 0.' },
    ],
    explanation:
      'Projectile motion combines two independent motions: uniform horizontal drift and vertically accelerated free fall. Because gravity acts strictly downward, the horizontal component vₓ never changes while vᵧ shrinks to zero at the peak before reversing downward.',
    teacherGuide: {
      objective: 'Demonstrate complementary launch angles (e.g. 30° and 60°) producing identical horizontal ranges.',
      demoPrompt: 'Keep velocity at 28 m/s and height at 0 m, launch at 30°, then launch at 60° without clearing trails.',
      presetSuggestion: 'v₀ = 28 m/s, h₀ = 0 m, g = 9.81 m/s², compare 30°, 45°, and 60°.',
      misconception: 'Students often think velocity is zero at the peak—emphasize that only vᵧ = 0 while vₓ continues unchanged.',
    },
  },
  {
    id: 'circuit',
    title: 'Electric Circuit Simulator',
    lab: 'physics',
    shortDescription: 'Build low-voltage series and parallel circuits, flip switches, and measure Ohm’s law.',
    difficulty: 'Intermediate',
    duration: '12 min',
    xp: 65,
    tags: ['electricity', 'ohms law', 'voltage', 'resistors', 'current'],
    popular: true,
    objectives: [
      'Verify Ohm’s law (I = V / R) by adjusting battery voltage and resistance.',
      'Contrast total resistance and current in series vs. parallel circuits.',
      'Observe how opening or closing switches interrupts current flow.',
    ],
    instructions: [
      'Switch between Series and Parallel circuit topologies.',
      'Adjust safe low-voltage DC supply (1.5–12 V) and resistor values.',
      'Click the main or branch switches directly on the diagram or panel to measure current.',
    ],
    equations: [
      { label: "Ohm's Law", formula: 'V = I · R', meaning: 'Voltage equals current times equivalent resistance.' },
      { label: 'Series Resistance', formula: 'R_eq = R₁ + R₂ + R₃', meaning: 'Adding resistors in series raises total resistance.' },
      { label: 'Parallel Resistance', formula: '1/R_eq = 1/R₁ + 1/R₂ + 1/R₃', meaning: 'Parallel paths lower equivalent resistance.' },
      { label: 'Electrical Power', formula: 'P = V · I = I²R', meaning: 'Rate of electrical energy converted to heat/light.' },
    ],
    explanation:
      'A voltage source creates an electric potential difference that pushes charge through closed conductive loops. In series, identical current flows through every component. In parallel, each branch receives the full source voltage while total current splits inversely with resistance.',
    teacherGuide: {
      objective: 'Show why household outlets are wired in parallel instead of series.',
      demoPrompt: 'Ask students what happens to bulb 1 in parallel vs series when switch 2 is opened.',
      presetSuggestion: '9 V source, R₁ = 100 Ω, R₂ = 200 Ω, toggle Series ↔ Parallel.',
      misconception: 'Clarify that current is not "used up" as it passes through a resistor—only electrical potential energy drops.',
    },
  },
  {
    id: 'optics',
    title: 'Optics Laboratory',
    lab: 'physics',
    shortDescription: 'Trace light rays through mirrors, lenses, and refractive media using Snell’s law.',
    difficulty: 'Advanced',
    duration: '12 min',
    xp: 70,
    tags: ['optics', 'mirrors', 'lenses', 'refraction', 'reflection', 'snell'],
    objectives: [
      'Predict whether an image is real or virtual, upright or inverted.',
      'Observe image magnification as an object crosses the focal point.',
      'Measure bending angles and total internal reflection with Snell’s law.',
    ],
    instructions: [
      'Select Mirror/Lens Ray Tracing or Snell’s Law Refraction mode.',
      'Adjust focal length, object distance, and optical element type.',
      'Track where solid (real) or dashed (virtual) principal rays intersect.',
    ],
    equations: [
      { label: 'Thin Lens / Mirror', formula: '1/f = 1/dₒ + 1/dᵢ', meaning: 'Links focal length f, object distance dₒ, and image distance dᵢ.' },
      { label: 'Magnification', formula: 'M = −dᵢ / dₒ = hᵢ / hₒ', meaning: 'Negative M indicates an inverted image.' },
      { label: "Snell's Law", formula: 'n₁ sin(θ₁) = n₂ sin(θ₂)', meaning: 'Governs refraction across media boundaries.' },
    ],
    explanation:
      'Mirrors redirect light via reflection while lenses bend rays via refraction. Principal rays (parallel to axis, through focal point, and through center) pinpoint where light converges to form a real image—or appears to diverge behind the element as a virtual image.',
    teacherGuide: {
      objective: 'Demonstrate the critical angle and total internal reflection in glass or diamond.',
      demoPrompt: 'Switch to Refraction mode, set medium 1 to Glass (1.52) and medium 2 to Air (1.00), then sweep past 41.1°.',
      presetSuggestion: 'Converging Lens f = 10 cm, sweep dₒ from 30 cm down to 6 cm.',
      misconception: 'Remind students that virtual images can be seen directly by the eye or camera—they just cannot be projected on a screen.',
    },
  },

  // CHEMISTRY
  {
    id: 'periodic-table',
    title: 'Periodic Table Explorer',
    lab: 'chemistry',
    shortDescription: 'Explore all 118 elements with atomic structure shells, trends, and category filters.',
    difficulty: 'Beginner',
    duration: '10 min',
    xp: 50,
    tags: ['elements', 'atoms', 'periodic', 'electrons', 'chemistry'],
    popular: true,
    objectives: [
      'Locate elements by atomic number, symbol, name, or chemical family.',
      'Visualize electron shell configurations using a Bohr-style diagram.',
      'Compare atomic mass, phase at room temperature, and electronegativity.',
    ],
    instructions: [
      'Click any element tile to inspect its properties and shell diagram.',
      'Use category filter buttons to highlight metals, nonmetals, noble gases, and more.',
      'Search by name, symbol, or atomic number to jump quickly.',
    ],
    equations: [
      { label: 'Atomic Mass Number', formula: 'A ≈ Z + N', meaning: 'Sum of protons (Z) and neutrons (N) in the nucleus.' },
      { label: 'Max Shell Capacity', formula: 'e⁻ₘₐₓ = 2n²', meaning: 'Upper electron capacity of principal quantum level n.' },
    ],
    explanation:
      'The periodic table organizes elements by increasing atomic number (proton count). Columns (groups) share similar valence electron counts, which explains why elements in the same group display matching chemical reactivity.',
    teacherGuide: {
      objective: 'Connect column position to valence electrons and bonding behavior.',
      demoPrompt: 'Compare Group 1 alkali metals (Li, Na, K) against Group 18 noble gases (He, Ne, Ar).',
      presetSuggestion: 'Filter by Alkali Metals, then click Carbon to highlight its 4 valence electrons.',
      misconception: 'Clarify that the Bohr ring diagram models energy levels conceptually rather than literal planetary paths.',
    },
  },
  {
    id: 'reactions',
    title: 'Chemical Reaction Simulator',
    lab: 'chemistry',
    shortDescription: 'Combine verified reactants to observe animated reactions and balanced equations.',
    difficulty: 'Intermediate',
    duration: '10 min',
    xp: 65,
    tags: ['reactions', 'equations', 'acids', 'combustion', 'synthesis'],
    popular: true,
    objectives: [
      'Identify synthesis, decomposition, combustion, neutralization, and precipitation reactions.',
      'Verify balanced stoichiometry conserving atoms on both sides of the arrow.',
      'Distinguish exothermic heat release from endothermic absorption.',
    ],
    instructions: [
      'Choose Reactant A and Reactant B from the curated substance selector.',
      'Press Run Reaction to animate valid reactions in the laboratory vessel.',
      'Unsupported combinations accurately report no supported reaction instead of guessing.',
    ],
    equations: [
      { label: 'Neutralization', formula: 'HCl + NaOH → NaCl + H₂O', meaning: 'Strong acid and base form neutral salt water.' },
      { label: 'Combustion', formula: 'CH₄ + 2O₂ → CO₂ + 2H₂O', meaning: 'Hydrocarbon oxidizes exothermically.' },
      { label: 'Precipitation', formula: 'AgNO₃ + NaCl → AgCl↓ + NaNO₃', meaning: 'Forms insoluble white silver chloride solid.' },
    ],
    explanation:
      'Chemical reactions rearrange atomic bonds without creating or destroying atoms. Every supported reaction in SimuLab obeys strict conservation of mass with verified balanced coefficients and observable cues such as bubbles, flame, color shifts, or precipitates.',
    teacherGuide: {
      objective: 'Highlight observable evidence of chemical change (gas, precipitate, temperature shift, color).',
      demoPrompt: 'Have students predict the product before clicking Run Reaction on AgNO₃ + NaCl.',
      presetSuggestion: 'Run HCl + NaOH (thermal release), then Zn + HCl (hydrogen gas evolution).',
      misconception: 'Make sure students recognize that dissolving or boiling is a physical change, not a chemical reaction.',
    },
  },
  {
    id: 'states-of-matter',
    title: 'States of Matter',
    lab: 'chemistry',
    shortDescription: 'Simulate solid, liquid, and gas particles as temperature shifts kinetic energy.',
    difficulty: 'Beginner',
    duration: '8 min',
    xp: 50,
    tags: ['states', 'matter', 'temperature', 'particles', 'solid', 'liquid', 'gas'],
    objectives: [
      'Observe how rising temperature accelerates particle speed and spacing.',
      'Compare melting and boiling transitions for Water, Neon, Oxygen, and CO₂.',
      'Relate molecular collisions to container pressure.',
    ],
    instructions: [
      'Pick a substance (Water, Neon, Oxygen, or Carbon Dioxide).',
      'Drag the Temperature slider from 10 K to 600 K to cross phase boundaries.',
      'Watch particles transition between rigid lattice, fluid clusters, and fast gas.',
    ],
    equations: [
      { label: 'Average Kinetic Energy', formula: 'KE_avg = ³⁄₂ k_B T', meaning: 'Directly proportional to absolute temperature in Kelvin.' },
      { label: 'Kelvin Conversion', formula: 'K = °C + 273.15', meaning: 'Absolute temperature scale starting at 0 K.' },
    ],
    explanation:
      'Phase changes occur when thermal energy competes with intermolecular attractions. At low temperatures particles stay locked in a vibrating solid lattice. Heating breaks rigid bonds into flowing liquids and eventually free-moving gas molecules.',
    teacherGuide: {
      objective: 'Compare intermolecular forces by observing Neon’s low boiling point (27 K) vs Water (373 K).',
      demoPrompt: 'Ask why water remains liquid at 300 K while oxygen is already a rapidly moving gas.',
      presetSuggestion: 'Start Water at 200 K, heat steadily to 320 K, then to 430 K.',
      misconception: 'Particles themselves do not expand or soften when heated—only their motion and spacing change.',
    },
  },
  {
    id: 'ph-simulator',
    title: 'pH Simulator',
    lab: 'chemistry',
    shortDescription: 'Test acidic, neutral, and basic solutions on a live universal indicator scale.',
    difficulty: 'Beginner',
    duration: '7 min',
    xp: 45,
    tags: ['ph', 'acids', 'bases', 'ions', 'indicator'],
    objectives: [
      'Explore the logarithmic nature of the 0–14 pH scale.',
      'Observe universal indicator color transitions from crimson acid to violet base.',
      'Track hydrogen [H⁺] and hydroxide [OH⁻] ion concentrations.',
    ],
    instructions: [
      'Select a real household or laboratory solution preset, or adjust pH directly.',
      'Test Dilution with Pure Water to observe how pH drifts toward neutral 7.',
      'Compare [H⁺] and [OH⁻] magnitudes on the live readout.',
    ],
    equations: [
      { label: 'pH Definition', formula: 'pH = −log₁₀[H⁺]', meaning: 'Each unit change represents a 10× shift in acidity.' },
      { label: 'Ion Product of Water', formula: 'pH + pOH = 14', meaning: 'At 25 °C in aqueous solution.' },
    ],
    explanation:
      'The pH scale quantifies hydrogen ion concentration logarithmically. Solutions below 7 contain excess H⁺ ions (acidic), neutral pure water sits at 7, and solutions above 7 contain excess OH⁻ ions (basic/alkaline).',
    teacherGuide: {
      objective: 'Emphasize that moving from pH 5 to pH 3 increases acidity 100-fold, not 2-fold.',
      demoPrompt: 'Compare Lemon Juice (pH 2.2) with Coffee (pH 5.0) and ask how many times more acidic lemon juice is.',
      presetSuggestion: 'Toggle Lemon Juice → Pure Water → Ammonia with Dilution slider.',
      misconception: 'Students often assume adding water to an acid can push its pH above 7.',
    },
  },

  // BIOLOGY
  {
    id: 'human-cell',
    title: 'Interactive Human Cell',
    lab: 'biology',
    shortDescription: 'Inspect clickable eukaryotic organelles inside an animated cross-section.',
    difficulty: 'Beginner',
    duration: '9 min',
    xp: 50,
    tags: ['cell', 'organelles', 'biology', 'nucleus', 'mitochondria'],
    popular: true,
    objectives: [
      'Identify major organelles in an animal eukaryotic cell.',
      'Explain how nucleus, ER, Golgi, and vesicles collaborate to produce proteins.',
      'Describe how mitochondria convert glucose into usable ATP energy.',
    ],
    instructions: [
      'Click any organelle directly inside the cell diagram or select from the directory.',
      'Use Find Mode to test yourself by locating a named organelle.',
      'Toggle Animation to pause or play cytoplasmic flow.',
    ],
    equations: [
      { label: 'Cellular Respiration', formula: 'C₆H₁₂O₆ + 6O₂ → 6CO₂ + 6H₂O + ATP', meaning: 'Mitochondria harvest chemical energy from glucose.' },
    ],
    explanation:
      'Every human tissue is built from eukaryotic cells—self-contained biological factories with specialized membrane-bound organelles. DNA instructions leave the nucleus, proteins assemble on ribosomes, mature in the ER and Golgi, and fuel every process via mitochondrial ATP.',
    teacherGuide: {
      objective: 'Walk through the endomembrane protein pathway from nucleus to secretion.',
      demoPrompt: 'Click Nucleus → Rough ER → Golgi Apparatus → Plasma Membrane in sequence.',
      presetSuggestion: 'Enable Find Mode after a 5-minute walkthrough to quiz the class.',
      misconception: 'Remind students that animal cells lack cell walls and chloroplasts.',
    },
  },
  {
    id: 'body-explorer',
    title: 'Human Body Explorer',
    lab: 'biology',
    shortDescription: 'Examine respiratory, circulatory, digestive, and nervous systems interactively.',
    difficulty: 'Intermediate',
    duration: '10 min',
    xp: 55,
    tags: ['anatomy', 'body', 'heart', 'lungs', 'brain', 'digestion'],
    objectives: [
      'Compare structure and primary function of four major human organ systems.',
      'Trace signal, oxygen, blood, and nutrient flow pathways.',
      'Understand how organ systems collaborate to maintain homeostasis.',
    ],
    instructions: [
      'Select Respiratory, Circulatory, Digestive, or Nervous system tabs.',
      'Click highlighted organs on the anatomical diagram to view function notes.',
      'Observe animated pulses showing real physiological pathway direction.',
    ],
    equations: [
      { label: 'Cardiac Output', formula: 'CO = HR × SV', meaning: 'Heart rate times stroke volume gives blood pumped per minute.' },
      { label: 'Gas Exchange', formula: 'O₂ (alveoli) ⇌ HbO₂ (blood)', meaning: 'Hemoglobin transports oxygen from lungs to tissues.' },
    ],
    explanation:
      'Human survival relies on tightly coordinated organ systems. Lungs supply oxygen, the heart circulates it alongside nutrients absorbed by the digestive tract, and the nervous system senses internal and external changes in milliseconds.',
    teacherGuide: {
      objective: 'Illustrate interdependence between circulatory and respiratory systems.',
      demoPrompt: 'Switch rapidly between Respiratory and Circulatory views to show where gas exchange meets blood transport.',
      presetSuggestion: 'Inspect Heart → Lungs → Brain pathway.',
      misconception: 'Clarify that veins do not always appear blue inside the body—they appear blue under skin due to light scattering.',
    },
  },
  {
    id: 'photosynthesis',
    title: 'Photosynthesis Simulator',
    lab: 'biology',
    shortDescription: 'Adjust light intensity, CO₂, temperature, and wavelength to measure O₂ production.',
    difficulty: 'Intermediate',
    duration: '10 min',
    xp: 60,
    tags: ['photosynthesis', 'plants', 'light', 'co2', 'oxygen', 'chlorophyll'],
    objectives: [
      'Identify limiting factors restricting the rate of photosynthesis.',
      'Observe why chlorophyll absorbs red and blue light strongly while reflecting green.',
      'Explain the optimal temperature window before enzymes denature.',
    ],
    instructions: [
      'Adjust Light Intensity, CO₂ Availability, Temperature, and Light Color.',
      'Watch oxygen bubbles rise from the aquatic plant in proportion to photosynthetic rate.',
      'Examine the live Light Response Curve to spot the saturation plateau.',
    ],
    equations: [
      { label: 'Photosynthesis', formula: '6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂', meaning: 'Driven by light energy absorbed by chlorophyll.' },
    ],
    explanation:
      'Photosynthesis converts light energy into chemical energy stored in glucose while releasing oxygen gas. Even if sunlight is intense, low CO₂ or extreme temperature becomes the limiting factor capping the overall reaction rate.',
    teacherGuide: {
      objective: 'Demonstrate the concept of a limiting factor using light vs. CO₂ saturation.',
      demoPrompt: 'Raise light intensity to 100% while keeping CO₂ at 15%, then double CO₂ and watch bubble output jump.',
      presetSuggestion: 'Switch Light Color from White to Green to show dramatic rate drop.',
      misconception: 'Plants also perform cellular respiration continuously—they do not only photosynthesize.',
    },
  },
  {
    id: 'ecosystem',
    title: 'Ecosystem Simulator',
    lab: 'biology',
    shortDescription: 'Model predator-prey food chains and observe dynamic population balance.',
    difficulty: 'Advanced',
    duration: '12 min',
    xp: 65,
    tags: ['ecosystem', 'food chain', 'predator', 'prey', 'populations'],
    objectives: [
      'Observe cyclic oscillations between producers, herbivores, and carnivores.',
      'Predict cascading trophic effects after removing or boosting a species.',
      'Identify carrying capacity and ecosystem stability conditions.',
    ],
    instructions: [
      'Adjust initial grass, rabbit, and fox populations plus regrowth rate.',
      'Press Start to run the simulation and watch the live multi-line population chart.',
      'Try perturbing one trophic level mid-run to trigger a trophic cascade.',
    ],
    equations: [
      { label: 'Prey Dynamics', formula: 'dN/dt = rN − αNP', meaning: 'Prey grow with food and decline when hunted by predators.' },
      { label: 'Predator Dynamics', formula: 'dP/dt = βαNP − γP', meaning: 'Predator numbers lag behind prey availability.' },
    ],
    explanation:
      'Food webs link energy flow from producers (plants) to primary consumers (herbivores) and secondary consumers (carnivores). Because predator reproduction lags behind prey growth, populations naturally rise and fall in coupled waves.',
    teacherGuide: {
      objective: 'Show why apex predators maintain plant biodiversity instead of simply harming prey.',
      demoPrompt: 'Lower foxes to 0 and watch rabbits spike then crash after exhausting producers.',
      presetSuggestion: 'Grass 65%, Rabbits 36, Foxes 10, Growth Rate 1.2×.',
      misconception: 'Ecosystem balance is dynamic oscillation, not a frozen static number.',
    },
  },

  // ASTRONOMY
  {
    id: 'solar-system',
    title: 'Solar System Explorer',
    lab: 'astronomy',
    shortDescription: 'Interactive 3D WebGL solar system with orbiting planets, rings, and asteroid belt.',
    difficulty: 'Beginner',
    duration: '10 min',
    xp: 60,
    tags: ['space', 'planets', 'orbits', 'solar system', '3d', 'sun'],
    popular: true,
    objectives: [
      'Explore relative orbital speeds following Kepler’s third law.',
      'Compare rocky inner planets, the asteroid belt, and gas/ice giants.',
      'Inspect planetary telemetry including radius, orbital period, and surface gravity.',
    ],
    instructions: [
      'Drag to orbit the 3D scene and scroll to zoom freely.',
      'Click any planet (or select it in the bottom dock) to focus the camera and inspect data.',
      'Adjust Orbital Speed or toggle orbit paths and Cinema/Zen view.',
    ],
    equations: [
      { label: "Kepler's Third Law", formula: 'T² ∝ a³', meaning: 'Outer planets take dramatically longer to complete an orbit.' },
      { label: 'Orbital Velocity', formula: 'v = √(GM / r)', meaning: 'Closer planets travel faster around the Sun.' },
    ],
    explanation:
      'Our Solar System is gravitationally bound to the Sun, which holds 99.86% of its mass. Four dense terrestrial planets orbit inside the asteroid belt, followed by two gas giants (Jupiter, Saturn) and two ice giants (Uranus, Neptune).',
    teacherGuide: {
      objective: 'Connect orbital distance to year length and orbital speed.',
      demoPrompt: 'Play at 2.5× speed and count how many orbits Mercury completes during one Earth orbit.',
      presetSuggestion: 'Click Saturn to showcase rings, then reset view to compare inner vs outer orbits.',
      misconception: 'Note that sizes and distances are compressed in 3D view so all worlds remain visible together.',
    },
  },
  {
    id: 'gravity-lab',
    title: 'Gravity Simulator',
    lab: 'astronomy',
    shortDescription: 'Compare free-fall acceleration across planets and explore Newton’s law of gravity.',
    difficulty: 'Intermediate',
    duration: '9 min',
    xp: 55,
    tags: ['gravity', 'planets', 'free fall', 'weight', 'mass', 'newton'],
    objectives: [
      'Distinguish constant mass (kg) from gravity-dependent weight (N).',
      'Compare simultaneous free-fall drop times on Earth, Moon, Mars, and Jupiter.',
      'Explore how doubling distance reduces gravitational force to one quarter.',
    ],
    instructions: [
      'Pick two celestial bodies for the side-by-side free-fall drop tower.',
      'Adjust object Mass and drop Height, then press Drop.',
      'Use the Universal Gravitation calculator below to explore mass and distance.',
    ],
    equations: [
      { label: 'Weight Force', formula: 'W = m · g', meaning: 'Force in Newtons varies with local gravity g.' },
      { label: 'Universal Gravitation', formula: 'F = G(m₁m₂ / r²)', meaning: 'Inverse-square law governing all massive objects.' },
      { label: 'Free-Fall Time', formula: 't = √(2h / g)', meaning: 'Independent of falling mass without air resistance.' },
    ],
    explanation:
      'Every mass attracts every other mass with a force proportional to the product of their masses and inversely proportional to distance squared. Because inertial mass cancels gravitational mass, heavy and light objects fall at identical rates in a vacuum.',
    teacherGuide: {
      objective: 'Demonstrate mass invariance versus weight change across the Solar System.',
      demoPrompt: 'Compare Earth (9.81 m/s²) vs Moon (1.62 m/s²) from a 100 m drop.',
      presetSuggestion: 'Earth vs Jupiter, object mass 70 kg, height 50 m.',
      misconception: 'Zero-G astronauts still experience ~90% of Earth gravity—they float because they are in continuous orbital free fall.',
    },
  },
  {
    id: 'moon-phases',
    title: 'Moon Phase Simulator',
    lab: 'astronomy',
    shortDescription: 'Visualize Earth-Sun-Moon geometry and lunar illumination across the synodic month.',
    difficulty: 'Beginner',
    duration: '8 min',
    xp: 50,
    tags: ['moon', 'phases', 'lunar', 'earth', 'sun', 'astronomy'],
    objectives: [
      'Predict the Moon’s phase from its orbital angle relative to Earth and Sun.',
      'Distinguish waxing (growing) from waning (shrinking) lunar phases.',
      'Explain why phases result from viewing geometry, not Earth’s shadow.',
    ],
    instructions: [
      'Drag the Lunar Cycle Day slider (0–29.53 days) or press Play.',
      'Pick any calendar observation date to calculate its approximate phase.',
      'Compare the overhead orbital view with the Earth-based night sky view.',
    ],
    equations: [
      { label: 'Illumination Fraction', formula: 'k = (1 − cos α) / 2', meaning: 'Fraction illuminated from elongation angle α.' },
      { label: 'Synodic Period', formula: 'T_syn = 29.53 days', meaning: 'Average time between consecutive New Moons.' },
    ],
    explanation:
      'Sunlight always illuminates half of the Moon. As the Moon orbits Earth every 29.53 days, we see changing portions of its sunlit hemisphere—creating the familiar sequence from New Moon through Full Moon and back again.',
    teacherGuide: {
      objective: 'Correct the widespread misconception that Earth’s shadow causes monthly Moon phases.',
      demoPrompt: 'Point to the overhead First Quarter position and ask why the Sun-side half is bright.',
      presetSuggestion: 'Animate continuously at slow speed, pausing at Day 7.4 and Day 14.8.',
      misconception: 'Earth’s shadow only touches the Moon during rare lunar eclipses at Full Moon.',
    },
  },

  // MATHEMATICS
  {
    id: 'math-lab',
    title: 'Graphing, Geometry & Algebra Lab',
    lab: 'mathematics',
    shortDescription: 'Interactive 2D function plotter, triangle/circle geometry explorer, and algebra visualizer.',
    difficulty: 'Intermediate',
    duration: '12 min',
    xp: 65,
    tags: ['math', 'graph', 'algebra', 'geometry', 'functions', 'triangle', 'circle', 'calculus'],
    popular: true,
    objectives: [
      'Explore how coefficients transform linear, quadratic, cubic, and trig curves.',
      'Compute triangle properties via Law of Cosines and circle sector geometry.',
      'Visualize linear equation balancing and quadratic discriminants.',
    ],
    instructions: [
      'Choose Function Plotter, Geometry Explorer, or Algebra Visualizer tabs.',
      'Use parameter sliders (a, b, c) or edit equations directly to see instant updates.',
      'Hover over the coordinate plane to inspect exact (x, y) coordinates and tangent slopes.',
    ],
    equations: [
      { label: 'Quadratic Vertex', formula: 'xᵥ = −b / (2a)', meaning: 'Axis of symmetry for y = ax² + bx + c.' },
      { label: 'Discriminant', formula: 'Δ = b² − 4ac', meaning: 'Determines 2 real, 1 repeated, or 0 real roots.' },
      { label: 'Law of Cosines', formula: 'c² = a² + b² − 2ab cos(C)', meaning: 'Connects side lengths to interior angles.' },
    ],
    explanation:
      'Visual mathematics connects symbolic equations directly to spatial behavior. Adjusting a coefficient shifts, stretches, or rotates a curve immediately—building lasting intuition for algebra, geometry, and calculus.',
    teacherGuide: {
      objective: 'Help students link discriminant signs (Δ > 0, Δ = 0, Δ < 0) to x-intercepts on the graph.',
      demoPrompt: 'Vary c vertically in y = x² − 2x + c and count how many times the parabola crosses y = 0.',
      presetSuggestion: 'Function Plotter with sin(a*x) or Algebra tab with quadratic discriminant explorer.',
      misconception: 'Remind students that a negative discriminant does not mean the graph disappears—it simply never intersects the real x-axis.',
    },
  },
];

export const BADGES: BadgeDef[] = [
  { id: 'first-step', title: 'First Discovery', description: 'Complete your first virtual experiment.', xpBonus: 25, conditionLabel: 'Complete 1 experiment' },
  { id: 'physics-pioneer', title: 'Physics Pioneer', description: 'Master mechanics, circuits, or optics.', xpBonus: 50, conditionLabel: 'Complete 2 Physics labs' },
  { id: 'chemist-apprentice', title: 'Chemist’s Apprentice', description: 'Explore elements, matter, or reactions.', xpBonus: 50, conditionLabel: 'Complete 2 Chemistry labs' },
  { id: 'bio-explorer', title: 'Living Systems', description: 'Investigate cellular and ecological biology.', xpBonus: 50, conditionLabel: 'Complete 2 Biology labs' },
  { id: 'stargazer', title: 'Stargazer', description: 'Chart orbits, gravity, and lunar phases.', xpBonus: 50, conditionLabel: 'Complete 2 Astronomy labs' },
  { id: 'quiz-solver', title: 'Sharp Thinker', description: 'Complete a Science Challenge quiz.', xpBonus: 35, conditionLabel: 'Finish 1 challenge' },
  { id: 'high-scorer', title: 'Lab Honors', description: 'Score 80% or higher on a Science Challenge.', xpBonus: 60, conditionLabel: 'Score ≥ 80% on any quiz' },
  { id: 'polymath', title: 'Lab Polymath', description: 'Complete at least one experiment in every lab.', xpBonus: 120, conditionLabel: 'All 5 labs explored' },
];

export function getExperimentById(id: string): ExperimentMeta | undefined {
  return EXPERIMENTS.find((e) => e.id === id);
}

export function getExperimentsByLab(lab: LabId): ExperimentMeta[] {
  return EXPERIMENTS.filter((e) => e.lab === lab);
}
