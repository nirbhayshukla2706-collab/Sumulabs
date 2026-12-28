export type ElementCategory =
  | 'alkali-metal'
  | 'alkaline-earth'
  | 'transition-metal'
  | 'post-transition'
  | 'metalloid'
  | 'nonmetal'
  | 'halogen'
  | 'noble-gas'
  | 'lanthanide'
  | 'actinide';

export interface ElementData {
  z: number;
  symbol: string;
  name: string;
  mass: number;
  category: ElementCategory;
  group: number; // 1-18 (0 for lanthanides/actinides display)
  period: number; // 1-7
  phase: 'Solid' | 'Liquid' | 'Gas';
  shells: number[];
  electronegativity: number | null;
}

export const CATEGORY_INFO: Record<ElementCategory, { label: string; colorClass: string; badgeHex: string }> = {
  'alkali-metal': { label: 'Alkali Metal', colorClass: 'bg-rose-500/20 border-rose-500/40 text-rose-700 dark:text-rose-200', badgeHex: '#f43f5e' },
  'alkaline-earth': { label: 'Alkaline Earth', colorClass: 'bg-amber-500/20 border-amber-500/40 text-amber-800 dark:text-amber-200', badgeHex: '#f59e0b' },
  'transition-metal': { label: 'Transition Metal', colorClass: 'bg-sky-500/20 border-sky-500/40 text-sky-800 dark:text-sky-200', badgeHex: '#0ea5e9' },
  'post-transition': { label: 'Post-Transition', colorClass: 'bg-teal-500/20 border-teal-500/40 text-teal-800 dark:text-teal-200', badgeHex: '#14b8a6' },
  'metalloid': { label: 'Metalloid', colorClass: 'bg-emerald-500/20 border-emerald-500/40 text-emerald-800 dark:text-emerald-200', badgeHex: '#10b981' },
  'nonmetal': { label: 'Nonmetal', colorClass: 'bg-cyan-500/20 border-cyan-500/40 text-cyan-800 dark:text-cyan-200', badgeHex: '#06b6d4' },
  'halogen': { label: 'Halogen', colorClass: 'bg-indigo-500/20 border-indigo-500/40 text-indigo-800 dark:text-indigo-200', badgeHex: '#6366f1' },
  'noble-gas': { label: 'Noble Gas', colorClass: 'bg-violet-500/20 border-violet-500/40 text-violet-800 dark:text-violet-200', badgeHex: '#8b5cf6' },
  'lanthanide': { label: 'Lanthanide', colorClass: 'bg-fuchsia-500/20 border-fuchsia-500/40 text-fuchsia-800 dark:text-fuchsia-200', badgeHex: '#d946ef' },
  'actinide': { label: 'Actinide', colorClass: 'bg-purple-500/20 border-purple-500/40 text-purple-800 dark:text-purple-200', badgeHex: '#a855f7' },
};

// Compact accurate representation of all 118 IUPAC elements
type RawEl = [number, string, string, number, ElementCategory, number, number, 'Solid' | 'Liquid' | 'Gas', number[], number | null];

const RAW_ELEMENTS: RawEl[] = [
  [1, 'H', 'Hydrogen', 1.008, 'nonmetal', 1, 1, 'Gas', [1], 2.20],
  [2, 'He', 'Helium', 4.0026, 'noble-gas', 18, 1, 'Gas', [2], null],
  [3, 'Li', 'Lithium', 6.94, 'alkali-metal', 1, 2, 'Solid', [2, 1], 0.98],
  [4, 'Be', 'Beryllium', 9.0122, 'alkaline-earth', 2, 2, 'Solid', [2, 2], 1.57],
  [5, 'B', 'Boron', 10.81, 'metalloid', 13, 2, 'Solid', [2, 3], 2.04],
  [6, 'C', 'Carbon', 12.011, 'nonmetal', 14, 2, 'Solid', [2, 4], 2.55],
  [7, 'N', 'Nitrogen', 14.007, 'nonmetal', 15, 2, 'Gas', [2, 5], 3.04],
  [8, 'O', 'Oxygen', 15.999, 'nonmetal', 16, 2, 'Gas', [2, 6], 3.44],
  [9, 'F', 'Fluorine', 18.998, 'halogen', 17, 2, 'Gas', [2, 7], 3.98],
  [10, 'Ne', 'Neon', 20.180, 'noble-gas', 18, 2, 'Gas', [2, 8], null],
  [11, 'Na', 'Sodium', 22.990, 'alkali-metal', 1, 3, 'Solid', [2, 8, 1], 0.93],
  [12, 'Mg', 'Magnesium', 24.305, 'alkaline-earth', 2, 3, 'Solid', [2, 8, 2], 1.31],
  [13, 'Al', 'Aluminum', 26.982, 'post-transition', 13, 3, 'Solid', [2, 8, 3], 1.61],
  [14, 'Si', 'Silicon', 28.085, 'metalloid', 14, 3, 'Solid', [2, 8, 4], 1.90],
  [15, 'P', 'Phosphorus', 30.974, 'nonmetal', 15, 3, 'Solid', [2, 8, 5], 2.19],
  [16, 'S', 'Sulfur', 32.06, 'nonmetal', 16, 3, 'Solid', [2, 8, 6], 2.58],
  [17, 'Cl', 'Chlorine', 35.45, 'halogen', 17, 3, 'Gas', [2, 8, 7], 3.16],
  [18, 'Ar', 'Argon', 39.948, 'noble-gas', 18, 3, 'Gas', [2, 8, 8], null],
  [19, 'K', 'Potassium', 39.098, 'alkali-metal', 1, 4, 'Solid', [2, 8, 8, 1], 0.82],
  [20, 'Ca', 'Calcium', 40.078, 'alkaline-earth', 2, 4, 'Solid', [2, 8, 8, 2], 1.00],
  [21, 'Sc', 'Scandium', 44.956, 'transition-metal', 3, 4, 'Solid', [2, 8, 9, 2], 1.36],
  [22, 'Ti', 'Titanium', 47.867, 'transition-metal', 4, 4, 'Solid', [2, 8, 10, 2], 1.54],
  [23, 'V', 'Vanadium', 50.942, 'transition-metal', 5, 4, 'Solid', [2, 8, 11, 2], 1.63],
  [24, 'Cr', 'Chromium', 51.996, 'transition-metal', 6, 4, 'Solid', [2, 8, 13, 1], 1.66],
  [25, 'Mn', 'Manganese', 54.938, 'transition-metal', 7, 4, 'Solid', [2, 8, 13, 2], 1.55],
  [26, 'Fe', 'Iron', 55.845, 'transition-metal', 8, 4, 'Solid', [2, 8, 14, 2], 1.83],
  [27, 'Co', 'Cobalt', 58.933, 'transition-metal', 9, 4, 'Solid', [2, 8, 15, 2], 1.88],
  [28, 'Ni', 'Nickel', 58.693, 'transition-metal', 10, 4, 'Solid', [2, 8, 16, 2], 1.91],
  [29, 'Cu', 'Copper', 63.546, 'transition-metal', 11, 4, 'Solid', [2, 8, 18, 1], 1.90],
  [30, 'Zn', 'Zinc', 65.38, 'transition-metal', 12, 4, 'Solid', [2, 8, 18, 2], 1.65],
  [31, 'Ga', 'Gallium', 69.723, 'post-transition', 13, 4, 'Solid', [2, 8, 18, 3], 1.81],
  [32, 'Ge', 'Germanium', 72.630, 'metalloid', 14, 4, 'Solid', [2, 8, 18, 4], 2.01],
  [33, 'As', 'Arsenic', 74.922, 'metalloid', 15, 4, 'Solid', [2, 8, 18, 5], 2.18],
  [34, 'Se', 'Selenium', 78.971, 'nonmetal', 16, 4, 'Solid', [2, 8, 18, 6], 2.55],
  [35, 'Br', 'Bromine', 79.904, 'halogen', 17, 4, 'Liquid', [2, 8, 18, 7], 2.96],
  [36, 'Kr', 'Krypton', 83.798, 'noble-gas', 18, 4, 'Gas', [2, 8, 18, 8], 3.00],
  [37, 'Rb', 'Rubidium', 85.468, 'alkali-metal', 1, 5, 'Solid', [2, 8, 18, 8, 1], 0.82],
  [38, 'Sr', 'Strontium', 87.62, 'alkaline-earth', 2, 5, 'Solid', [2, 8, 18, 8, 2], 0.95],
  [39, 'Y', 'Yttrium', 88.906, 'transition-metal', 3, 5, 'Solid', [2, 8, 18, 9, 2], 1.22],
  [40, 'Zr', 'Zirconium', 91.224, 'transition-metal', 4, 5, 'Solid', [2, 8, 18, 10, 2], 1.33],
  [41, 'Nb', 'Niobium', 92.906, 'transition-metal', 5, 5, 'Solid', [2, 8, 18, 12, 1], 1.60],
  [42, 'Mo', 'Molybdenum', 95.95, 'transition-metal', 6, 5, 'Solid', [2, 8, 18, 13, 1], 2.16],
  [43, 'Tc', 'Technetium', 98, 'transition-metal', 7, 5, 'Solid', [2, 8, 18, 13, 2], 1.90],
  [44, 'Ru', 'Ruthenium', 101.07, 'transition-metal', 8, 5, 'Solid', [2, 8, 18, 15, 1], 2.20],
  [45, 'Rh', 'Rhodium', 102.91, 'transition-metal', 9, 5, 'Solid', [2, 8, 18, 16, 1], 2.28],
  [46, 'Pd', 'Palladium', 106.42, 'transition-metal', 10, 5, 'Solid', [2, 8, 18, 18], 2.20],
  [47, 'Ag', 'Silver', 107.87, 'transition-metal', 11, 5, 'Solid', [2, 8, 18, 18, 1], 1.93],
  [48, 'Cd', 'Cadmium', 112.41, 'transition-metal', 12, 5, 'Solid', [2, 8, 18, 18, 2], 1.69],
  [49, 'In', 'Indium', 114.82, 'post-transition', 13, 5, 'Solid', [2, 8, 18, 18, 3], 1.78],
  [50, 'Sn', 'Tin', 118.71, 'post-transition', 14, 5, 'Solid', [2, 8, 18, 18, 4], 1.96],
  [51, 'Sb', 'Antimony', 121.76, 'metalloid', 15, 5, 'Solid', [2, 8, 18, 18, 5], 2.05],
  [52, 'Te', 'Tellurium', 127.60, 'metalloid', 16, 5, 'Solid', [2, 8, 18, 18, 6], 2.10],
  [53, 'I', 'Iodine', 126.90, 'halogen', 17, 5, 'Solid', [2, 8, 18, 18, 7], 2.66],
  [54, 'Xe', 'Xenon', 131.29, 'noble-gas', 18, 5, 'Gas', [2, 8, 18, 18, 8], 2.60],
  [55, 'Cs', 'Cesium', 132.91, 'alkali-metal', 1, 6, 'Solid', [2, 8, 18, 18, 8, 1], 0.79],
  [56, 'Ba', 'Barium', 137.33, 'alkaline-earth', 2, 6, 'Solid', [2, 8, 18, 18, 8, 2], 0.89],
  [57, 'La', 'Lanthanum', 138.91, 'lanthanide', 0, 6, 'Solid', [2, 8, 18, 18, 9, 2], 1.10],
  [58, 'Ce', 'Cerium', 140.12, 'lanthanide', 0, 6, 'Solid', [2, 8, 18, 19, 9, 2], 1.12],
  [59, 'Pr', 'Praseodymium', 140.91, 'lanthanide', 0, 6, 'Solid', [2, 8, 18, 21, 8, 2], 1.13],
  [60, 'Nd', 'Neodymium', 144.24, 'lanthanide', 0, 6, 'Solid', [2, 8, 18, 22, 8, 2], 1.14],
  [61, 'Pm', 'Promethium', 145, 'lanthanide', 0, 6, 'Solid', [2, 8, 18, 23, 8, 2], null],
  [62, 'Sm', 'Samarium', 150.36, 'lanthanide', 0, 6, 'Solid', [2, 8, 18, 24, 8, 2], 1.17],
  [63, 'Eu', 'Europium', 151.96, 'lanthanide', 0, 6, 'Solid', [2, 8, 18, 25, 8, 2], null],
  [64, 'Gd', 'Gadolinium', 157.25, 'lanthanide', 0, 6, 'Solid', [2, 8, 18, 25, 9, 2], 1.20],
  [65, 'Tb', 'Terbium', 158.93, 'lanthanide', 0, 6, 'Solid', [2, 8, 18, 27, 8, 2], null],
  [66, 'Dy', 'Dysprosium', 162.50, 'lanthanide', 0, 6, 'Solid', [2, 8, 18, 28, 8, 2], 1.22],
  [67, 'Ho', 'Holmium', 164.93, 'lanthanide', 0, 6, 'Solid', [2, 8, 18, 29, 8, 2], 1.23],
  [68, 'Er', 'Erbium', 167.26, 'lanthanide', 0, 6, 'Solid', [2, 8, 18, 30, 8, 2], 1.24],
  [69, 'Tm', 'Thulium', 168.93, 'lanthanide', 0, 6, 'Solid', [2, 8, 18, 31, 8, 2], 1.25],
  [70, 'Yb', 'Ytterbium', 173.05, 'lanthanide', 0, 6, 'Solid', [2, 8, 18, 32, 8, 2], null],
  [71, 'Lu', 'Lutetium', 174.97, 'lanthanide', 0, 6, 'Solid', [2, 8, 18, 32, 9, 2], 1.27],
  [72, 'Hf', 'Hafnium', 178.49, 'transition-metal', 4, 6, 'Solid', [2, 8, 18, 32, 10, 2], 1.30],
  [73, 'Ta', 'Tantalum', 180.95, 'transition-metal', 5, 6, 'Solid', [2, 8, 18, 32, 11, 2], 1.50],
  [74, 'W', 'Tungsten', 183.84, 'transition-metal', 6, 6, 'Solid', [2, 8, 18, 32, 12, 2], 2.36],
  [75, 'Re', 'Rhenium', 186.21, 'transition-metal', 7, 6, 'Solid', [2, 8, 18, 32, 13, 2], 1.90],
  [76, 'Os', 'Osmium', 190.23, 'transition-metal', 8, 6, 'Solid', [2, 8, 18, 32, 14, 2], 2.20],
  [77, 'Ir', 'Iridium', 192.22, 'transition-metal', 9, 6, 'Solid', [2, 8, 18, 32, 15, 2], 2.20],
  [78, 'Pt', 'Platinum', 195.08, 'transition-metal', 10, 6, 'Solid', [2, 8, 18, 32, 17, 1], 2.28],
  [79, 'Au', 'Gold', 196.97, 'transition-metal', 11, 6, 'Solid', [2, 8, 18, 32, 18, 1], 2.54],
  [80, 'Hg', 'Mercury', 200.59, 'transition-metal', 12, 6, 'Liquid', [2, 8, 18, 32, 18, 2], 2.00],
  [81, 'Tl', 'Thallium', 204.38, 'post-transition', 13, 6, 'Solid', [2, 8, 18, 32, 18, 3], 1.62],
  [82, 'Pb', 'Lead', 207.2, 'post-transition', 14, 6, 'Solid', [2, 8, 18, 32, 18, 4], 2.33],
  [83, 'Bi', 'Bismuth', 208.98, 'post-transition', 15, 6, 'Solid', [2, 8, 18, 32, 18, 5], 2.02],
  [84, 'Po', 'Polonium', 209, 'post-transition', 16, 6, 'Solid', [2, 8, 18, 32, 18, 6], 2.00],
  [85, 'At', 'Astatine', 210, 'halogen', 17, 6, 'Solid', [2, 8, 18, 32, 18, 7], 2.20],
  [86, 'Rn', 'Radon', 222, 'noble-gas', 18, 6, 'Gas', [2, 8, 18, 32, 18, 8], null],
  [87, 'Fr', 'Francium', 223, 'alkali-metal', 1, 7, 'Solid', [2, 8, 18, 32, 18, 8, 1], 0.70],
  [88, 'Ra', 'Radium', 226, 'alkaline-earth', 2, 7, 'Solid', [2, 8, 18, 32, 18, 8, 2], 0.90],
  [89, 'Ac', 'Actinium', 227, 'actinide', 0, 7, 'Solid', [2, 8, 18, 32, 18, 9, 2], 1.10],
  [90, 'Th', 'Thorium', 232.04, 'actinide', 0, 7, 'Solid', [2, 8, 18, 32, 18, 10, 2], 1.30],
  [91, 'Pa', 'Protactinium', 231.04, 'actinide', 0, 7, 'Solid', [2, 8, 18, 32, 20, 9, 2], 1.50],
  [92, 'U', 'Uranium', 238.03, 'actinide', 0, 7, 'Solid', [2, 8, 18, 32, 21, 9, 2], 1.38],
  [93, 'Np', 'Neptunium', 237, 'actinide', 0, 7, 'Solid', [2, 8, 18, 32, 22, 9, 2], 1.36],
  [94, 'Pu', 'Plutonium', 244, 'actinide', 0, 7, 'Solid', [2, 8, 18, 32, 24, 8, 2], 1.28],
  [95, 'Am', 'Americium', 243, 'actinide', 0, 7, 'Solid', [2, 8, 18, 32, 25, 8, 2], 1.30],
  [96, 'Cm', 'Curium', 247, 'actinide', 0, 7, 'Solid', [2, 8, 18, 32, 25, 9, 2], 1.30],
  [97, 'Bk', 'Berkelium', 247, 'actinide', 0, 7, 'Solid', [2, 8, 18, 32, 27, 8, 2], 1.30],
  [98, 'Cf', 'Californium', 251, 'actinide', 0, 7, 'Solid', [2, 8, 18, 32, 28, 8, 2], 1.30],
  [99, 'Es', 'Einsteinium', 252, 'actinide', 0, 7, 'Solid', [2, 8, 18, 32, 29, 8, 2], 1.30],
  [100, 'Fm', 'Fermium', 257, 'actinide', 0, 7, 'Solid', [2, 8, 18, 32, 30, 8, 2], 1.30],
  [101, 'Md', 'Mendelevium', 258, 'actinide', 0, 7, 'Solid', [2, 8, 18, 32, 31, 8, 2], 1.30],
  [102, 'No', 'Nobelium', 259, 'actinide', 0, 7, 'Solid', [2, 8, 18, 32, 32, 8, 2], 1.30],
  [103, 'Lr', 'Lawrencium', 266, 'actinide', 0, 7, 'Solid', [2, 8, 18, 32, 32, 8, 3], 1.30],
  [104, 'Rf', 'Rutherfordium', 267, 'transition-metal', 4, 7, 'Solid', [2, 8, 18, 32, 32, 10, 2], null],
  [105, 'Db', 'Dubnium', 268, 'transition-metal', 5, 7, 'Solid', [2, 8, 18, 32, 32, 11, 2], null],
  [106, 'Sg', 'Seaborgium', 269, 'transition-metal', 6, 7, 'Solid', [2, 8, 18, 32, 32, 12, 2], null],
  [107, 'Bh', 'Bohrium', 270, 'transition-metal', 7, 7, 'Solid', [2, 8, 18, 32, 32, 13, 2], null],
  [108, 'Hs', 'Hassium', 277, 'transition-metal', 8, 7, 'Solid', [2, 8, 18, 32, 32, 14, 2], null],
  [109, 'Mt', 'Meitnerium', 278, 'transition-metal', 9, 7, 'Solid', [2, 8, 18, 32, 32, 15, 2], null],
  [110, 'Ds', 'Darmstadtium', 281, 'transition-metal', 10, 7, 'Solid', [2, 8, 18, 32, 32, 17, 1], null],
  [111, 'Rg', 'Roentgenium', 282, 'transition-metal', 11, 7, 'Solid', [2, 8, 18, 32, 32, 18, 1], null],
  [112, 'Cn', 'Copernicium', 285, 'transition-metal', 12, 7, 'Liquid', [2, 8, 18, 32, 32, 18, 2], null],
  [113, 'Nh', 'Nihonium', 286, 'post-transition', 13, 7, 'Solid', [2, 8, 18, 32, 32, 18, 3], null],
  [114, 'Fl', 'Flerovium', 289, 'post-transition', 14, 7, 'Solid', [2, 8, 18, 32, 32, 18, 4], null],
  [115, 'Mc', 'Moscovium', 290, 'post-transition', 15, 7, 'Solid', [2, 8, 18, 32, 32, 18, 5], null],
  [116, 'Lv', 'Livermorium', 293, 'post-transition', 16, 7, 'Solid', [2, 8, 18, 32, 32, 18, 6], null],
  [117, 'Ts', 'Tennessine', 294, 'halogen', 17, 7, 'Solid', [2, 8, 18, 32, 32, 18, 7], null],
  [118, 'Og', 'Oganesson', 294, 'noble-gas', 18, 7, 'Solid', [2, 8, 18, 32, 32, 18, 8], null],
];

export const ELEMENTS: ElementData[] = RAW_ELEMENTS.map(
  ([z, symbol, name, mass, category, group, period, phase, shells, electronegativity]) => ({
    z,
    symbol,
    name,
    mass,
    category,
    group,
    period,
    phase,
    shells,
    electronegativity,
  })
);
