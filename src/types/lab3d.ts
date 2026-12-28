export type TargetObjectId =
  | 'gloves'
  | 'flask-0'
  | 'flask-1'
  | 'flask-2'
  | 'flask-3'
  | 'pipette'
  | 'stirrer'
  | 'beaker'
  | 'bin';

export type HazardType = 'corrosive' | 'flammable' | 'bio' | 'neutral' | 'toxic' | 'electric' | 'cosmic';

export type ReactionEffect = 'bubbles' | 'steam' | 'spark' | 'glow' | 'foam' | 'none';

export type LabDomain = 'chemistry' | 'biology' | 'physics' | 'astronomy';

export type LabEnvironmentId =
  | 'indoor_lab'
  | 'garden'
  | 'forest'
  | 'treehouse'
  | 'sky'
  | 'space'
  | 'underwater'
  | 'underground'
  | 'lava';

export interface LabEnvironmentMeta {
  id: LabEnvironmentId;
  label: string;
  tagline: string;
  accent: string;
}

export const LAB_ENVIRONMENTS: LabEnvironmentMeta[] = [
  { id: 'indoor_lab', label: 'Lab Room', tagline: 'Bright clean wet-lab bench', accent: '#38bdf8' },
  { id: 'garden', label: 'Garden', tagline: 'Sunny flowers & rolling grass', accent: '#4ade80' },
  { id: 'forest', label: 'Forest', tagline: 'Woodland clearing & pines', accent: '#22c55e' },
  { id: 'treehouse', label: 'Tree Canopy', tagline: 'Deck high upon giant trees', accent: '#84cc16' },
  { id: 'sky', label: 'In the Sky', tagline: 'Floating clouds & open air', accent: '#60a5fa' },
  { id: 'space', label: 'Space', tagline: 'Stars, nebula & ringed planet', accent: '#a78bfa' },
  { id: 'underwater', label: 'Underwater', tagline: 'Coral reef, kelp & bubbles', accent: '#06b6d4' },
  { id: 'underground', label: 'Underground', tagline: 'Cavern & glowing crystals', accent: '#c084fc' },
  { id: 'lava', label: 'Under Lava', tagline: 'Obsidian cave & molten magma', accent: '#fb923c' },
];

export interface FlaskBlueprint {
  id: 'flask-0' | 'flask-1' | 'flask-2' | 'flask-3';
  label: string;
  formula: string;
  liquidColor: string;
  hazardType: HazardType;
  meterDelta: number;
  volumeAddedMl: number;
  resultColor: string;
  reactionEffect: ReactionEffect;
  funFact: string;
}

export interface LabStepBlueprint {
  title: string;
  instruction: string;
  targetObject: TargetObjectId;
  aiTip: string;
  completionLine: string;
}

export interface LabQuizBlueprint {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface CustomLabBlueprint {
  id: string;
  topic: string;
  domain: LabDomain;
  environment?: LabEnvironmentId;
  title: string;
  subtitle: string;
  funIntro: string;
  safetyPosterTitle: string;
  safetyPosterType: HazardType;
  safetyPosterColor: string;
  wallTint: string;
  benchTint: string;
  meterLabel: string;
  meterUnit: string;
  meterInitial: number;
  meterMin: number;
  meterMax: number;
  meterSecondaryLabel: string;
  meterSecondaryInitial: number;
  meterTertiaryLabel: string;
  meterTertiaryUnit: string;
  beakerLiquidColor: string;
  beakerStartVolumeMl: number;
  equation: string;
  flasks: FlaskBlueprint[];
  steps: LabStepBlueprint[];
  quiz: LabQuizBlueprint;
  source: 'ai' | 'preset';
}

export interface LiveLabState {
  glovesOn: boolean;
  stirrerOn: boolean;
  meterValue: number;
  liquidVolumeMl: number;
  addedVolumeMl: number;
  liquidColor: string;
  activeEffect: ReactionEffect;
  lastAction: string;
  currentStepIdx: number;
  completedSteps: number[];
}
