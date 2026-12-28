import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ArrowLeft, Bone, Eye, Heart, Loader2, RotateCcw, Send, Sparkles, Square, Volume2 } from 'lucide-react';
import { AnimalSpeciesId } from '../types/lesson';
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis';
import { createBrainTexture, createHeartTexture, createLungTexture } from '../utils/organTextures';

type AnatomyView = 'cutaway' | 'organs' | 'skeleton';

interface OrganInfo {
  id: string;
  name: string;
  system: string;
  color: string;
  functionText: string;
  whyBuiltThisWay: string;
  compareHumans: string;
  funFact: string;
  focusOffset: [number, number, number];
}

interface AnimalSpec {
  id: AnimalSpeciesId;
  name: string;
  shortLabel: string;
  className: string;
  habitat: string;
  shellColor: string;
  summary: string;
  organs: OrganInfo[];
}

const ANIMALS: AnimalSpec[] = [
  {
    id: 'mammal',
    name: 'Wolf / Dog',
    shortLabel: 'Mammal (Wolf)',
    className: 'Mammalia',
    habitat: 'Land & Forest',
    shellColor: '#7b8a99',
    summary:
      'A warm-blooded endurance runner with a tilted 4-chambered heart, dual spongy lungs behind a curved ribcage, and a deeply folded brain.',
    organs: [
      {
        id: 'brain',
        name: 'Brain & Cerebellum',
        system: 'Nervous System',
        color: '#d98a9a',
        functionText: 'Coordinates smell, hearing, pack communication, balance, and movement.',
        whyBuiltThisWay: 'Deep folds (gyri and sulci) pack far more thinking surface area inside a compact protective skull.',
        compareHumans: 'Smaller frontal lobe than humans, but an olfactory bulb roughly 40× larger proportionally.',
        funFact: 'Wolves can distinguish individual scents carried on wind from over 2 kilometers away.',
        focusOffset: [1.85, 0.9, 0],
      },
      {
        id: 'heart',
        name: '4-Chambered Heart',
        system: 'Circulatory System',
        color: '#b42336',
        functionText: 'Pumps oxygen-poor blood to the lungs and oxygen-rich blood through the curved aortic arch to the body.',
        whyBuiltThisWay: 'Two completely separate sides stop fresh and used blood from ever mixing, maximizing stamina.',
        compareHumans: 'Same 4 chambers and major vessels as humans, tilted slightly forward inside the narrow chest.',
        funFact: 'Notice the double "lub-dub" beat — the first pulse pushes from atria, the second from ventricles.',
        focusOffset: [0.55, 0.25, 0],
      },
      {
        id: 'lungs',
        name: 'Dual Lungs & Trachea',
        system: 'Respiratory System',
        color: '#df8c9b',
        functionText: 'Draws air down the ringed windpipe (trachea) into branching bronchi and millions of air sacs.',
        whyBuiltThisWay: 'Spongy lobes wrap softly around the heart notch so they can expand freely with every breath.',
        compareHumans: 'Right lung has 4 distinct lobes compared to 3 in humans; panting cools blood across the wet tongue.',
        funFact: 'When you take a deep breath, your diaphragm flattens downward like a gentle piston.',
        focusOffset: [0.3, 0.42, 0],
      },
      {
        id: 'liver',
        name: 'Liver',
        system: 'Metabolic System',
        color: '#7c3425',
        functionText: 'Filters the blood, stores fast energy as glycogen, and produces bile to digest fats.',
        whyBuiltThisWay: 'Its multi-lobed wedge nests snugly against the curved diaphragm just behind the ribs.',
        compareHumans: 'More deeply divided into overlapping lobes than the human liver, allowing spine flexibility.',
        funFact: 'The liver is the only major organ in mammals capable of regenerating lost tissue.',
        focusOffset: [-0.25, 0.14, 0],
      },
      {
        id: 'stomach',
        name: 'Stomach & Intestines',
        system: 'Digestive System',
        color: '#c9884f',
        functionText: 'J-shaped stomach breaks down protein with strong acid; coiled intestine absorbs nutrients.',
        whyBuiltThisWay: 'Coiling a long tube back and forth packs meters of nutrient-absorbing surface into a small belly.',
        compareHumans: 'Shorter overall gut than humans because meat digests faster than fibrous plant stalks.',
        funFact: 'A wolf’s stomach acid drops to pH 1–2 — strong enough to soften swallowed bone fragments.',
        focusOffset: [-0.62, 0.08, 0],
      },
      {
        id: 'skeleton',
        name: 'Skull, Spine & Ribcage',
        system: 'Skeletal System',
        color: '#e5e0d5',
        functionText: 'Protects the brain, heart, and lungs while forming flexible spring levers for running.',
        whyBuiltThisWay: 'Curved rib arches bend slightly during deep breaths yet shield soft organs like armor bars.',
        compareHumans: 'Walks on its toes (digitigrade) with a horizontal arched spine instead of standing upright.',
        funFact: 'A wolf carries around 320 bones including its tail, compared with 206 in an adult human.',
        focusOffset: [0.0, 0.45, 0],
      },
    ],
  },
  {
    id: 'bird',
    name: 'Golden Eagle',
    shortLabel: 'Bird (Eagle)',
    className: 'Aves',
    habitat: 'In the Sky',
    shellColor: '#8d6e52',
    summary:
      'Engineered for effortless soaring: huge breast-muscle keel bone, compact one-way lungs with translucent air sacs, and razor-sharp optic brain lobes.',
    organs: [
      {
        id: 'brain',
        name: 'Brain & Optic Lobes',
        system: 'Nervous System',
        color: '#d98a9a',
        functionText: 'Processes ultra-high-resolution eyesight and millisecond wing-balance adjustments.',
        whyBuiltThisWay: 'Enlarged optic lobes occupy a huge share of the skull to spot movement far below.',
        compareHumans: 'Roughly 4–8× sharper distant vision than a human eye.',
        funFact: 'Eagles can track a tiny rabbit moving over 2 kilometers away while gliding in high winds.',
        focusOffset: [1.35, 1.05, 0],
      },
      {
        id: 'heart',
        name: '4-Chambered Heart',
        system: 'Circulatory System',
        color: '#b42336',
        functionText: 'Drives high-pressure oxygen delivery straight to powerful flapping chest muscles.',
        whyBuiltThisWay: 'Proportionally much larger than a mammal’s heart to survive steep climbs and dives.',
        compareHumans: 'Beats up to 2–3× faster relative to body size during intense flight.',
        funFact: 'An eagle’s heart sits nestled directly between the protective ribs and broad keel sternum.',
        focusOffset: [0.42, 0.3, 0],
      },
      {
        id: 'lungs',
        name: 'Lungs & Air Sacs',
        system: 'Respiratory System',
        color: '#7ab9d6',
        functionText: 'Front and rear air sacs push oxygen through compact lungs in ONE continuous direction.',
        whyBuiltThisWay: 'Unlike human dead-end lungs, fresh air washes through on BOTH inhale and exhale.',
        compareHumans: 'Humans inhale and exhale through the same dead-end path; birds run a looping air highway.',
        funFact: 'Translucent air sacs even extend inside hollow wing bones, cutting body weight dramatically.',
        focusOffset: [0.05, 0.42, 0],
      },
      {
        id: 'stomach',
        name: 'Crop & Muscular Gizzard',
        system: 'Digestive System',
        color: '#c9884f',
        functionText: 'The crop stores food temporarily; the thick muscular gizzard grinds it without teeth.',
        whyBuiltThisWay: 'Removing heavy teeth and jaw muscles keeps the bird’s head lightweight for balanced flight.',
        compareHumans: 'Replaces our chewing teeth with an internal grinding chamber behind the sternum.',
        funFact: 'Many birds swallow tiny smooth pebbles to help their gizzard crush hard food.',
        focusOffset: [-0.35, 0.14, 0],
      },
      {
        id: 'liver',
        name: 'Liver',
        system: 'Metabolic System',
        color: '#7c3425',
        functionText: 'Processes high-energy fats and proteins needed to sustain long soaring migrations.',
        whyBuiltThisWay: 'Tucked compactly near the center of gravity so balance stays steady mid-air.',
        compareHumans: 'Performs the same chemical filtering role in a compact symmetrical double-lobe.',
        funFact: 'Balanced organ placement keeps the eagle’s center of mass right beneath its shoulder joints.',
        focusOffset: [0.1, 0.08, 0],
      },
      {
        id: 'skeleton',
        name: 'Keel Sternum & Wings',
        system: 'Skeletal System',
        color: '#ece7dc',
        functionText: 'Broad blade-shaped keel anchors huge flight muscles; hollow strutted bones stay rigid yet light.',
        whyBuiltThisWay: 'Internal criss-cross bone struts give strength like a steel bridge truss without extra mass.',
        compareHumans: 'Human sternum is a flat strip; an eagle’s projects forward like a sailboat keel.',
        funFact: 'A bald eagle’s entire skeleton actually weighs less than all of its feathers combined!',
        focusOffset: [0.1, 0.25, 0],
      },
    ],
  },
  {
    id: 'fish',
    name: 'Reef Shark',
    shortLabel: 'Fish (Shark)',
    className: 'Chondrichthyes',
    habitat: 'Underwater',
    shellColor: '#5c7c92',
    summary:
      'A sleek ocean swimmer with 5 curved feathery gill arches, an oil-rich buoyant liver, a 2-chambered inline heart, and a flexible cartilage skeleton.',
    organs: [
      {
        id: 'brain',
        name: 'Brain & Scent Lobes',
        system: 'Nervous System',
        color: '#d98a9a',
        functionText: 'Blends extreme smell, lateral-line water vibration sensing, and electrical field detection.',
        whyBuiltThisWay: 'Oversized olfactory tracts let sharks navigate dark ocean currents by scent.',
        compareHumans: 'Includes specialized electro-receptor processing regions humans do not possess.',
        funFact: 'Sharks can sense faint electric pulses made by the heartbeat of prey hiding beneath sand.',
        focusOffset: [1.55, 0.22, 0],
      },
      {
        id: 'lungs',
        name: '5 Curved Gill Arches',
        system: 'Respiratory System',
        color: '#c93a4d',
        functionText: 'Extracts dissolved oxygen directly from rushing seawater over thin blood-filled filaments.',
        whyBuiltThisWay: 'Blood flows opposite to water (counter-current exchange), capturing up to 80% of available O₂.',
        compareHumans: 'Humans pull O₂ from air inside wet lungs; sharks pull O₂ straight from liquid water.',
        funFact: 'Many fast reef sharks swim constantly with mouths slightly parted to wash water across their gills.',
        focusOffset: [1.0, 0.02, 0],
      },
      {
        id: 'heart',
        name: '2-Chambered Heart',
        system: 'Circulatory System',
        color: '#a81e30',
        functionText: 'Single atrium and single muscular ventricle pump blood forward in a clean one-loop circuit.',
        whyBuiltThisWay: 'Because gills re-oxygenate blood immediately ahead, one strong loop powers the body smoothly.',
        compareHumans: '2 chambers (single loop) compared to our 4 chambers (double loop for lungs + body).',
        funFact: 'A shark’s heart sits far forward right below the throat, shielded by firm cartilage.',
        focusOffset: [0.82, -0.22, 0],
      },
      {
        id: 'liver',
        name: 'Giant Buoyant Liver',
        system: 'Buoyancy / Metabolic',
        color: '#8f472d',
        functionText: 'Replaces a bony fish’s swim bladder by storing lightweight squalene oil for neutral buoyancy.',
        whyBuiltThisWay: 'Long twin lobes run almost the full belly length to float the heavy muscular tail evenly.',
        compareHumans: 'Can make up ~25% of a shark’s total body weight, versus ~2% in humans!',
        funFact: 'Because oil floats in water, this liver acts like built-in scuba buoyancy weights.',
        focusOffset: [-0.1, -0.05, 0],
      },
      {
        id: 'stomach',
        name: 'Stomach & Spiral Valve',
        system: 'Digestive System',
        color: '#c9884f',
        functionText: 'A curved pouch connects to a corkscrew-like spiral intestine that slows food to absorb nutrients.',
        whyBuiltThisWay: 'Internal corkscrew ridges maximize absorption surface while keeping the gut short and sleek.',
        compareHumans: 'Instead of meters of winding loops, sharks use a compact spiral staircase tube.',
        funFact: 'Some sharks can hold a single large meal in their stomach for weeks between hunts.',
        focusOffset: [-0.45, -0.18, 0],
      },
      {
        id: 'skeleton',
        name: 'Cartilage Spine & Fins',
        system: 'Skeletal System',
        color: '#d4dce2',
        functionText: 'Provides springy bendable support without the heavy weight of mineralized solid bone.',
        whyBuiltThisWay: 'Same flexible material as your ear tip lets sharks pivot sharply with zero sinking penalty.',
        compareHumans: 'Almost zero true bone — built from lightweight cartilage reinforced with mineral prisms.',
        funFact: 'Their skin is covered in microscopic tooth-like scales that cut drag like a swimmer’s suit.',
        focusOffset: [0.0, 0.1, 0],
      },
    ],
  },
  {
    id: 'amphibian',
    name: 'Tree Frog',
    shortLabel: 'Amphibian (Frog)',
    className: 'Amphibia',
    habitat: 'Pond & Forest',
    shellColor: '#568d5f',
    summary:
      'Dual-life explorer living in water and on land: breathes through both delicate lungs and moist skin, powered by a 3-chambered heart and leaping legs.',
    organs: [
      {
        id: 'brain',
        name: 'Brain & Optic Lobes',
        system: 'Nervous System',
        color: '#d98a9a',
        functionText: 'Locks onto moving insects instantly and triggers lightning-fast tongue projection.',
        whyBuiltThisWay: 'Compact flattened skull places large optic processing centers right behind bulging eyes.',
        compareHumans: 'Simple cerebral cortex, heavily specialized for reflex motion detection.',
        funFact: 'Frogs pull their eyeballs gently downward to help push swallowed prey into the throat!',
        focusOffset: [0.95, 0.35, 0],
      },
      {
        id: 'heart',
        name: '3-Chambered Heart',
        system: 'Circulatory System',
        color: '#b42336',
        functionText: 'Two upper atria feed one shared muscular ventricle with spiral ridges inside.',
        whyBuiltThisWay: 'Can divert extra blood straight to moist skin when resting underwater.',
        compareHumans: '3 chambers sit neatly between a fish’s 2 chambers and a mammal’s 4 chambers.',
        funFact: 'Even during winter hibernation underwater, a frog’s heart drops to just a few beats per minute.',
        focusOffset: [0.28, 0.08, 0],
      },
      {
        id: 'lungs',
        name: 'Simple Sac Lungs & Skin',
        system: 'Respiratory System',
        color: '#e59bab',
        functionText: 'Inflates small thin-walled lungs by gulping air with the throat — plus breathes directly through damp skin.',
        whyBuiltThisWay: 'Tiny surface area works because up to half of a frog’s oxygen slips right through its skin.',
        compareHumans: 'No ribcage or diaphragm — frogs swallow air downward using floor-of-mouth muscles.',
        funFact: 'When submerged for long periods, frogs stay alive purely by skin breathing!',
        focusOffset: [0.02, 0.2, 0],
      },
      {
        id: 'liver',
        name: '3-Lobed Liver',
        system: 'Metabolic System',
        color: '#7c3425',
        functionText: 'Stores fat-soluble energy and prepares bile to digest whole insect meals.',
        whyBuiltThisWay: 'Cradles the heart gently inside the broad chest cavity.',
        compareHumans: 'Darker reddish-brown with 3 distinct rounded flaps draped right below the lungs.',
        funFact: 'Frogs fatten their liver in autumn so they can survive months of winter sleep.',
        focusOffset: [0.1, -0.02, 0],
      },
      {
        id: 'stomach',
        name: 'Curved Stomach & Gut',
        system: 'Digestive System',
        color: '#c9884f',
        functionText: 'Wide curved stomach holds whole swallowed prey while digestive juices break it down.',
        whyBuiltThisWay: 'Elastic walls expand easily because frogs swallow bugs intact without chewing.',
        compareHumans: 'Shorter, simpler loop ending in a multi-purpose cloaca exit.',
        funFact: 'As a tadpole turns into a frog, its long plant-eating gut shrinks into a short carnivore gut!',
        focusOffset: [-0.28, 0.02, 0],
      },
      {
        id: 'skeleton',
        name: 'Fused Spine & Leap Legs',
        system: 'Skeletal System',
        color: '#ece7dc',
        functionText: 'Ultra-short rigid spine and fused tailbone (urostyle) absorb explosive jumping forces.',
        whyBuiltThisWay: 'Long lever-like hind leg bones let muscles catapult frogs over 20× their own body length.',
        compareHumans: 'Has zero protective ribs — relying instead on tough shoulders and fused hip rods.',
        funFact: 'A frog’s calf muscles act like coiled rubber bands, releasing stored jump energy in milliseconds.',
        focusOffset: [-0.3, 0.15, 0],
      },
    ],
  },
];

interface AnimalAnatomy3DProps {
  initialSpecies?: AnimalSpeciesId;
  embedded?: boolean;
  onBackToLab?: () => void;
  onAskGemini?: (question: string) => void;
}

// Helper: creates a curved smooth organic lobe via LatheGeometry scaled non-uniformly
function buildLobeGeometry(profile: [number, number][], radialSegs = 28): THREE.LatheGeometry {
  const pts = profile.map(([r, y]) => new THREE.Vector2(Math.max(0.001, r), y));
  const geo = new THREE.LatheGeometry(pts, radialSegs);
  geo.computeVertexNormals();
  return geo;
}

// Helper: builds a curved bone / rib arch via TubeGeometry
function buildCurvedTube(points: [number, number, number][], radius: number, tubularSegs = 28, radialSegs = 12): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  return new THREE.TubeGeometry(curve, tubularSegs, radius, radialSegs, false);
}

// Helper: builds sculpted cerebral brain hemispheres + cerebellum + brainstem
function createSculptedBrain(
  scale: number,
  brainTex: { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture },
  registerOrgan: (obj: THREE.Object3D, id: string) => void
): THREE.Group {
  const g = new THREE.Group();
  const cortexMat = new THREE.MeshStandardMaterial({
    map: brainTex.map,
    bumpMap: brainTex.bumpMap,
    bumpScale: 0.025,
    color: 0xf4c4cd,
    roughness: 0.56,
    metalness: 0.02,
  });
  const cerebMat = new THREE.MeshStandardMaterial({
    map: brainTex.map,
    bumpMap: brainTex.bumpMap,
    bumpScale: 0.04,
    color: 0xdba0ac,
    roughness: 0.65,
  });
  const stemMat = new THREE.MeshStandardMaterial({
    color: 0xe6d4cf,
    roughness: 0.62,
  });

  // Twin cerebral hemispheres sculpted slightly flatter on medial fissure side
  [-1, 1].forEach((side) => {
    const hemiGeo = new THREE.SphereGeometry(0.16 * scale, 26, 20);
    const pos = hemiGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i) * 1.45; // anterior-posterior elongated
      let y = pos.getY(i) * 0.92;
      let z = pos.getZ(i) * 0.68;
      // Flatten midline facing side so hemispheres show realistic longitudinal fissure
      if (Math.sign(z) === -side) z *= 0.25;
      // Slight subtle organic gyri wave ripple
      const ripple = 1 + Math.sin(x * 26) * 0.045 * Math.cos(y * 28) * Math.sin(z * 24);
      // Taper gently toward frontal olfactory bulb (+x)
      if (x > 0.04 * scale) {
        y *= 0.88;
        z *= 0.86;
      }
      pos.setXYZ(i, x * ripple, y * ripple, z * ripple);
    }
    hemiGeo.computeVertexNormals();
    const hemi = new THREE.Mesh(hemiGeo, cortexMat);
    hemi.position.set(0.03 * scale, 0.02 * scale, side * 0.068 * scale);
    hemi.castShadow = true;
    registerOrgan(hemi, 'brain');
    g.add(hemi);
  });

  // Sculpted olfactory lobes (+x)
  [-1, 1].forEach((side) => {
    const olf = new THREE.Mesh(new THREE.SphereGeometry(0.062 * scale, 16, 14), cortexMat);
    olf.scale.set(1.5, 0.72, 0.62);
    olf.position.set(0.24 * scale, -0.025 * scale, side * 0.048 * scale);
    registerOrgan(olf, 'brain');
    g.add(olf);
  });

  // Ridged Cerebellum at rear base
  const cerebGeo = new THREE.SphereGeometry(0.1 * scale, 22, 16);
  cerebGeo.scale(0.85, 0.72, 1.15);
  const cereb = new THREE.Mesh(cerebGeo, cerebMat);
  cereb.position.set(-0.18 * scale, -0.045 * scale, 0);
  registerOrgan(cereb, 'brain');
  g.add(cereb);

  // Tapered curved Brainstem connecting to spinal cord
  const stemGeo = buildCurvedTube(
    [
      [-0.08 * scale, -0.05 * scale, 0],
      [-0.2 * scale, -0.1 * scale, 0],
      [-0.36 * scale, -0.12 * scale, 0],
    ],
    0.048 * scale,
    18,
    12
  );
  const stem = new THREE.Mesh(stemGeo, stemMat);
  registerOrgan(stem, 'brain');
  g.add(stem);

  return g;
}

// Helper: builds an anatomically contoured heart with tilted apex, curved aortic arch & blue vena cava
function createSculptedHeart(
  scale: number,
  heartTex: THREE.CanvasTexture,
  registerOrgan: (obj: THREE.Object3D, id: string) => void
): THREE.Group {
  const g = new THREE.Group();

  const muscleMat = new THREE.MeshPhysicalMaterial({
    map: heartTex,
    color: 0xd13847,
    roughness: 0.38,
    clearcoat: 0.35,
    clearcoatRoughness: 0.35,
    emissive: new THREE.Color('#2a050b'),
    emissiveIntensity: 0.25,
  });
  const arteryMat = new THREE.MeshStandardMaterial({ color: 0xc82b3a, roughness: 0.42 });
  const veinMat = new THREE.MeshStandardMaterial({ color: 0x2e64a3, roughness: 0.45 });

  // Asymmetric ventricle cone (LatheGeometry with organic cardiac apex tip)
  const ventGeo = buildLobeGeometry(
    [
      [0.01, -0.22 * scale],
      [0.075 * scale, -0.17 * scale],
      [0.14 * scale, -0.07 * scale],
      [0.165 * scale, 0.04 * scale],
      [0.145 * scale, 0.13 * scale],
      [0.095 * scale, 0.175 * scale],
      [0.01, 0.185 * scale],
    ],
    28
  );
  ventGeo.scale(1.0, 1.0, 0.84);
  const vent = new THREE.Mesh(ventGeo, muscleMat);
  vent.rotation.z = -0.34;
  vent.rotation.x = 0.08;
  vent.castShadow = true;
  registerOrgan(vent, 'heart');
  g.add(vent);

  // Subtle right & left auricles/atria caps
  const atriumL = new THREE.Mesh(new THREE.SphereGeometry(0.082 * scale, 18, 16), muscleMat);
  atriumL.scale.set(1.05, 0.85, 0.9);
  atriumL.position.set(0.055 * scale, 0.125 * scale, 0.055 * scale);
  registerOrgan(atriumL, 'heart');
  g.add(atriumL);

  const atriumR = new THREE.Mesh(new THREE.SphereGeometry(0.082 * scale, 18, 16), veinMat);
  atriumR.scale.set(1.0, 0.82, 0.86);
  atriumR.position.set(0.07 * scale, 0.12 * scale, -0.055 * scale);
  registerOrgan(atriumR, 'heart');
  g.add(atriumR);

  // Curved Aortic Arch (red artery sweeping up and back along spine)
  const aorta = new THREE.Mesh(
    buildCurvedTube(
      [
        [0.01, 0.12 * scale, 0.02 * scale],
        [0.04 * scale, 0.25 * scale, 0.015 * scale],
        [-0.08 * scale, 0.29 * scale, 0.0],
        [-0.24 * scale, 0.24 * scale, -0.015 * scale],
        [-0.38 * scale, 0.21 * scale, -0.01 * scale],
      ],
      0.036 * scale,
      24,
      12
    ),
    arteryMat
  );
  registerOrgan(aorta, 'heart');
  g.add(aorta);

  // Superior Vena Cava (blue vein descending into right atrium)
  const cava = new THREE.Mesh(
    buildCurvedTube(
      [
        [0.18 * scale, 0.22 * scale, -0.06 * scale],
        [0.11 * scale, 0.16 * scale, -0.06 * scale],
        [0.06 * scale, 0.06 * scale, -0.05 * scale],
      ],
      0.029 * scale,
      16,
      10
    ),
    veinMat
  );
  registerOrgan(cava, 'heart');
  g.add(cava);

  // Pulmonary artery trunk
  const pulm = new THREE.Mesh(
    buildCurvedTube(
      [
        [0.02 * scale, 0.1 * scale, -0.02 * scale],
        [0.0 * scale, 0.2 * scale, 0.06 * scale],
        [-0.1 * scale, 0.18 * scale, 0.11 * scale],
      ],
      0.024 * scale,
      14,
      10
    ),
    veinMat
  );
  registerOrgan(pulm, 'heart');
  g.add(pulm);

  return g;
}

// Helper: builds realistic curved lungs + ringed pale trachea + branching bronchi
function createSculptedLungs(
  scale: number,
  lungTex: THREE.CanvasTexture,
  registerOrgan: (obj: THREE.Object3D, id: string) => void
): THREE.Group {
  const g = new THREE.Group();

  const lungMat = new THREE.MeshStandardMaterial({
    map: lungTex,
    color: 0xe698a7,
    roughness: 0.62,
    metalness: 0.0,
    transparent: true,
    opacity: 0.9,
  });
  const tracheaMat = new THREE.MeshStandardMaterial({ color: 0xebe4d9, roughness: 0.58 });

  // Sculpted paired curved lung lobes flaring rearward around heart space
  [-1, 1].forEach((side) => {
    const lobeGeo = buildLobeGeometry(
      [
        [0.01, -0.26 * scale],
        [0.12 * scale, -0.2 * scale],
        [0.175 * scale, -0.04 * scale],
        [0.16 * scale, 0.14 * scale],
        [0.095 * scale, 0.25 * scale],
        [0.01, 0.29 * scale],
      ],
      26
    );
    lobeGeo.scale(1.65, 1.0, 0.55);
    const lobe = new THREE.Mesh(lobeGeo, lungMat);
    lobe.position.set(-0.04 * scale, 0.03 * scale, side * 0.2 * scale);
    lobe.rotation.z = -1.25; // sleek cranial-to-caudal sweep inside chest
    lobe.rotation.y = side * -0.14;
    lobe.castShadow = true;
    registerOrgan(lobe, 'lungs');
    g.add(lobe);

    // Bronchus curving into each lobe
    const bronchus = new THREE.Mesh(
      buildCurvedTube(
        [
          [0.24 * scale, 0.09 * scale, 0],
          [0.1 * scale, 0.07 * scale, side * 0.11 * scale],
          [-0.04 * scale, 0.03 * scale, side * 0.19 * scale],
        ],
        0.025 * scale,
        14,
        10
      ),
      tracheaMat
    );
    registerOrgan(bronchus, 'lungs');
    g.add(bronchus);
  });

  // Trachea tube running forward toward mouth/throat with subtle cartilage rings
  const tracheaPath = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.24 * scale, 0.09 * scale, 0),
    new THREE.Vector3(0.62 * scale, 0.18 * scale, 0),
    new THREE.Vector3(0.95 * scale, 0.28 * scale, 0),
  ]);
  const trachea = new THREE.Mesh(new THREE.TubeGeometry(tracheaPath, 24, 0.034 * scale, 12, false), tracheaMat);
  registerOrgan(trachea, 'lungs');
  g.add(trachea);

  const ringGeo = new THREE.TorusGeometry(0.038 * scale, 0.008 * scale, 6, 16);
  for (let i = 1; i <= 10; i++) {
    const t = i / 11;
    const p = tracheaPath.getPoint(t);
    const tangent = tracheaPath.getTangent(t);
    const ring = new THREE.Mesh(ringGeo, tracheaMat);
    ring.position.copy(p);
    ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tangent);
    registerOrgan(ring, 'lungs');
    g.add(ring);
  }

  return g;
}

// Helper: builds realistic multi-lobed wedge liver
function createSculptedLiver(
  scale: number,
  registerOrgan: (obj: THREE.Object3D, id: string) => void
): THREE.Group {
  const g = new THREE.Group();
  const liverMat = new THREE.MeshPhysicalMaterial({
    color: 0x7c2f24,
    roughness: 0.42,
    clearcoat: 0.3,
    clearcoatRoughness: 0.45,
  });

  const mainLobe = buildLobeGeometry(
    [
      [0.01, -0.22 * scale],
      [0.14 * scale, -0.15 * scale],
      [0.2 * scale, 0.02 * scale],
      [0.15 * scale, 0.16 * scale],
      [0.01, 0.2 * scale],
    ],
    24
  );
  mainLobe.scale(0.82, 1.0, 1.15);
  const left = new THREE.Mesh(mainLobe, liverMat);
  left.rotation.z = 0.4;
  left.position.set(0.04 * scale, 0.02 * scale, 0.06 * scale);
  left.castShadow = true;
  registerOrgan(left, 'liver');
  g.add(left);

  const right = new THREE.Mesh(mainLobe, liverMat);
  right.scale.set(0.76, 0.86, 0.96);
  right.rotation.z = 0.52;
  right.position.set(-0.02 * scale, -0.02 * scale, -0.11 * scale);
  right.castShadow = true;
  registerOrgan(right, 'liver');
  g.add(right);

  return g;
}

// Helper: builds authentic curved J-stomach pouch + serpentine coiled intestine
function createSculptedDigestive(
  scale: number,
  registerOrgan: (obj: THREE.Object3D, id: string) => void
): THREE.Group {
  const g = new THREE.Group();
  const stomachMat = new THREE.MeshStandardMaterial({ color: 0xc97b52, roughness: 0.52 });
  const gutMat = new THREE.MeshStandardMaterial({ color: 0xd9a176, roughness: 0.55 });

  // J-shaped curved stomach pouch with organic bulging center
  const stomachCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.24 * scale, 0.18 * scale, -0.04 * scale),
    new THREE.Vector3(0.08 * scale, 0.1 * scale, -0.08 * scale),
    new THREE.Vector3(-0.08 * scale, -0.05 * scale, -0.02 * scale),
    new THREE.Vector3(0.02 * scale, -0.12 * scale, 0.08 * scale),
    new THREE.Vector3(0.14 * scale, -0.06 * scale, 0.06 * scale),
  ]);
  const stomachGeo = new THREE.TubeGeometry(stomachCurve, 32, 0.088 * scale, 16, false);
  // Taper stomach inlet/outlet naturally so it looks like a real pouch instead of a uniform pipe
  const sPos = stomachGeo.attributes.position;
  for (let i = 0; i < sPos.count; i++) {
    const segIdx = Math.floor(i / 17);
    const t = segIdx / 32;
    const center = stomachCurve.getPoint(Math.min(1, t));
    const dx = sPos.getX(i) - center.x;
    const dy = sPos.getY(i) - center.y;
    const dz = sPos.getZ(i) - center.z;
    const bulge = 0.45 + Math.sin(t * Math.PI) * 0.92;
    sPos.setXYZ(i, center.x + dx * bulge, center.y + dy * bulge, center.z + dz * bulge);
  }
  stomachGeo.computeVertexNormals();
  const stomach = new THREE.Mesh(stomachGeo, stomachMat);
  stomach.castShadow = true;
  registerOrgan(stomach, 'stomach');
  g.add(stomach);

  // Serpentine coiled small intestine loops
  const gutPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 36; i++) {
    const t = i / 36;
    gutPts.push(
      new THREE.Vector3(
        (-0.05 - t * 0.56) * scale,
        (-0.08 + Math.sin(t * Math.PI * 5.2) * 0.13) * scale,
        Math.cos(t * Math.PI * 5.2) * 0.12 * scale
      )
    );
  }
  const gut = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(gutPts), 72, 0.042 * scale, 10, false),
    gutMat
  );
  gut.castShadow = true;
  registerOrgan(gut, 'stomach');
  g.add(gut);

  return g;
}

// Helper: builds a sculpted spine with individual vertebrae + spinous dorsal fins
function addSculptedSpine(
  parent: THREE.Group,
  points: [number, number, number][],
  boneMat: THREE.Material,
  count: number,
  radius: number,
  spineHeight: number,
  registerOrgan: (obj: THREE.Object3D, id: string) => void
) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const cord = new THREE.Mesh(new THREE.TubeGeometry(curve, 36, radius * 0.58, 10, false), boneMat);
  registerOrgan(cord, 'skeleton');
  parent.add(cord);

  const vertGeo = new THREE.CylinderGeometry(radius, radius * 0.92, radius * 1.15, 10);
  const finGeo = new THREE.BoxGeometry(radius * 0.52, spineHeight, radius * 0.42);
  const upVec = new THREE.Vector3(0, 1, 0);

  for (let i = 0; i < count; i++) {
    const t = i / Math.max(1, count - 1);
    const p = curve.getPoint(t);
    const tang = curve.getTangent(t);
    const seg = new THREE.Mesh(vertGeo, boneMat);
    seg.position.copy(p);
    seg.quaternion.setFromUnitVectors(upVec, tang);
    registerOrgan(seg, 'skeleton');
    parent.add(seg);

    if (spineHeight > 0.01 && i > 1 && i < count - 2) {
      const fin = new THREE.Mesh(finGeo, boneMat);
      fin.position.set(p.x - tang.x * 0.02, p.y + spineHeight * 0.65, p.z);
      fin.rotation.z = 0.25;
      registerOrgan(fin, 'skeleton');
      parent.add(fin);
    }
  }
}

export function AnimalAnatomy3D({
  initialSpecies = 'mammal',
  embedded = false,
  onBackToLab,
  onAskGemini,
}: AnimalAnatomy3DProps) {
  const [speciesId, setSpeciesId] = useState<AnimalSpeciesId>(initialSpecies);
  const [viewMode, setViewMode] = useState<AnatomyView>('cutaway');
  const [selectedOrganId, setSelectedOrganId] = useState<string>('heart');
  const [resetCamTick, setResetCamTick] = useState(0);

  // Quick Gemini Q&A inside standalone mode
  const [question, setQuestion] = useState('');
  const [aiReply, setAiReply] = useState<string | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const speech = useSpeechSynthesis();

  const mountRef = useRef<HTMLDivElement | null>(null);
  const viewModeRef = useRef<AnatomyView>(viewMode);
  viewModeRef.current = viewMode;
  const selectedOrganRef = useRef<string>(selectedOrganId);
  selectedOrganRef.current = selectedOrganId;
  const focusTargetRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 0.25, 0));

  const spec = useMemo(() => ANIMALS.find((a) => a.id === speciesId) || ANIMALS[0], [speciesId]);
  const selectedOrgan = useMemo(
    () => spec.organs.find((o) => o.id === selectedOrganId) || spec.organs[0],
    [spec, selectedOrganId]
  );

  // Keep synced when parent lesson recommends a new animal
  useEffect(() => {
    setSpeciesId(initialSpecies);
  }, [initialSpecies]);

  useEffect(() => {
    const f = selectedOrgan?.focusOffset ?? [0, 0.25, 0];
    focusTargetRef.current.set(f[0], f[1], f[2]);
  }, [selectedOrgan]);

  useEffect(() => {
    setAiReply(null);
  }, [speciesId]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const gpu = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // Calm, bright neutral medical-atlas studio scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#eef2f6');
    scene.fog = new THREE.Fog('#eef2f6', 12, 26);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 80);
    camera.position.set(0.4, 1.35, 5.4);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.target.set(0.0, 0.25, 0);
    controls.minDistance = 2.0;
    controls.maxDistance = 10.5;
    controls.maxPolarAngle = Math.PI * 0.56;
    controls.update();

    let userInteracting = false;
    controls.addEventListener('start', () => {
      userInteracting = true;
    });

    // Studio 3-point warm/cool lighting for crisp anatomical readability
    scene.add(new THREE.HemisphereLight('#ffffff', '#c7d3de', 0.9));
    const keyLight = new THREE.DirectionalLight('#fff5e8', 2.05);
    keyLight.position.set(4.5, 7.5, 5.5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#cbe0f5', 0.75);
    fillLight.position.set(-5, 2.5, 3.5);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight('#ffffff', 0.85);
    rimLight.position.set(-1.5, 4.0, -6.0);
    scene.add(rimLight);

    // Subtle circular studio pedestal floor with radial soft contact shadow
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(3.2, 3.35, 0.06, 64),
      new THREE.MeshStandardMaterial({ color: '#e3e9ef', roughness: 0.9, metalness: 0.0 })
    );
    pedestal.position.y = -1.16;
    pedestal.receiveShadow = true;
    scene.add(pedestal);

    const ringLine = new THREE.Mesh(
      new THREE.RingGeometry(2.65, 2.68, 64),
      new THREE.MeshBasicMaterial({ color: '#c0ccd8', side: THREE.DoubleSide })
    );
    ringLine.rotation.x = -Math.PI / 2;
    ringLine.position.y = -1.125;
    scene.add(ringLine);

    // Procedural organic PBR textures (brain gyri, cardiac striations, alveoli lung)
    const brainTex = createBrainTexture();
    const heartTex = createHeartTexture();
    const lungTex = createLungTexture();

    // Organ Registry for highlighting & raycast clicking
    const animalRoot = new THREE.Group();
    scene.add(animalRoot);

    const shellGroup = new THREE.Group();
    const organGroup = new THREE.Group();
    const skeletonGroup = new THREE.Group();
    animalRoot.add(shellGroup, organGroup, skeletonGroup);

    const organMeshes = new Map<string, THREE.Mesh[]>();
    const clickableMeshes: THREE.Mesh[] = [];
    let heartRef: THREE.Group | null = null;
    let lungRef: THREE.Group | null = null;

    const registerOrgan = (obj: THREE.Object3D, id: string) => {
      obj.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const m = child as THREE.Mesh;
          m.userData.organId = id;
          if (!organMeshes.has(id)) organMeshes.set(id, []);
          organMeshes.get(id)!.push(m);
          clickableMeshes.push(m);
        }
      });
    };

    const boneMat = new THREE.MeshStandardMaterial({
      color: 0xebe6db,
      roughness: 0.56,
      metalness: 0.02,
    });
    const shellMat = new THREE.MeshPhysicalMaterial({
      color: spec.shellColor,
      roughness: 0.42,
      metalness: 0.0,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const eyeSocketMat = new THREE.MeshStandardMaterial({ color: 0x26323d, roughness: 0.7 });

    if (speciesId === 'mammal') {
      // --- Sculpted Wolf / Dog translucent cutaway silhouette ---
      const torsoShell = new THREE.Mesh(
        buildLobeGeometry(
          [
            [0.01, -1.35],
            [0.44, -1.12],
            [0.54, -0.5],
            [0.64, 0.3],
            [0.62, 0.92],
            [0.38, 1.32],
            [0.01, 1.48],
          ],
          32
        ),
        shellMat
      );
      torsoShell.rotation.z = -Math.PI / 2;
      torsoShell.scale.set(0.95, 1.0, 0.88);
      torsoShell.position.set(0.0, 0.26, 0);
      shellGroup.add(torsoShell);

      // Sculpted neck + wolf head silhouette
      const neckShell = new THREE.Mesh(
        buildCurvedTube(
          [
            [0.92, 0.48, 0],
            [1.36, 0.72, 0],
            [1.76, 0.86, 0],
          ],
          0.3,
          18,
          18
        ),
        shellMat
      );
      shellGroup.add(neckShell);

      const snoutShell = new THREE.Mesh(
        buildLobeGeometry(
          [
            [0.01, -0.45],
            [0.14, -0.25],
            [0.24, 0.05],
            [0.28, 0.28],
            [0.01, 0.42],
          ],
          24
        ),
        shellMat
      );
      snoutShell.rotation.z = -Math.PI / 2;
      snoutShell.position.set(2.0, 0.84, 0);
      shellGroup.add(snoutShell);

      // Ears & tail shell accents
      [-1, 1].forEach((side) => {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 12), shellMat);
        ear.position.set(1.74, 1.18, side * 0.14);
        ear.rotation.z = -0.25;
        shellGroup.add(ear);
      });
      const tailShell = new THREE.Mesh(
        buildCurvedTube(
          [
            [-1.3, 0.48, 0],
            [-1.72, 0.34, 0],
            [-2.08, 0.08, 0],
          ],
          0.11,
          16,
          12
        ),
        shellMat
      );
      shellGroup.add(tailShell);

      // Grounded 4 legs (subtle silhouette shells + interior limb bones)
      const legAnchors: [number, number, number][] = [
        [0.86, -0.02, 0.34],
        [0.86, -0.02, -0.34],
        [-0.92, -0.02, 0.32],
        [-0.92, -0.02, -0.32],
      ];
      legAnchors.forEach(([lx, ly, lz], idx) => {
        const isFront = idx < 2;
        const pts: [number, number, number][] = isFront
          ? [
              [lx, ly + 0.35, lz],
              [lx - 0.08, -0.25, lz],
              [lx + 0.02, -0.78, lz],
              [lx + 0.06, -1.08, lz],
            ]
          : [
              [lx, ly + 0.38, lz],
              [lx - 0.22, -0.2, lz],
              [lx - 0.32, -0.68, lz],
              [lx - 0.14, -1.08, lz],
            ];
        const legBone = new THREE.Mesh(buildCurvedTube(pts, 0.044, 18, 10), boneMat);
        registerOrgan(legBone, 'skeleton');
        skeletonGroup.add(legBone);
        const legShell = new THREE.Mesh(buildCurvedTube(pts, 0.095, 16, 12), shellMat);
        shellGroup.add(legShell);
        // Paw grounded on pedestal at y = -1.12
        const paw = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 0.12), boneMat);
        paw.position.set(pts[3][0] + 0.05, -1.1, lz);
        registerOrgan(paw, 'skeleton');
        skeletonGroup.add(paw);
      });

      // --- Sculpted Skeleton ---
      addSculptedSpine(
        skeletonGroup,
        [
          [1.65, 0.84, 0],
          [1.22, 0.68, 0],
          [0.72, 0.72, 0],
          [0.12, 0.76, 0],
          [-0.55, 0.72, 0],
          [-1.12, 0.56, 0],
          [-1.65, 0.34, 0],
          [-2.02, 0.12, 0],
        ],
        boneMat,
        24,
        0.052,
        0.13,
        registerOrgan
      );

      // Curved anatomical ribcage arches (10 pairs) + sternum floor
      for (let i = 0; i < 10; i++) {
        const x = 0.82 - i * 0.15;
        const drop = 0.5 + Math.sin((i / 9) * Math.PI) * 0.22;
        const spread = 0.34 + Math.sin((i / 9) * Math.PI) * 0.16;
        [-1, 1].forEach((side) => {
          const rib = new THREE.Mesh(
            buildCurvedTube(
              [
                [x, 0.74 - Math.abs(i - 3) * 0.01, side * 0.04],
                [x - 0.04, 0.54, side * spread * 0.92],
                [x - 0.07, 0.22, side * spread],
                [x + 0.02, 0.72 - drop - 0.18, side * 0.14],
              ],
              0.021,
              18,
              8
            ),
            boneMat
          );
          registerOrgan(rib, 'skeleton');
          skeletonGroup.add(rib);
        });
      }
      // Sternum bar
      const sternum = new THREE.Mesh(
        buildCurvedTube(
          [
            [0.86, 0.08, 0],
            [0.45, -0.04, 0],
            [0.02, -0.02, 0],
          ],
          0.032,
          14,
          10
        ),
        boneMat
      );
      registerOrgan(sternum, 'skeleton');
      skeletonGroup.add(sternum);

      // Pelvis saddle
      const pelvis = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.055, 10, 22), boneMat);
      pelvis.position.set(-0.95, 0.44, 0);
      pelvis.rotation.y = Math.PI / 2;
      pelvis.rotation.x = 0.35;
      registerOrgan(pelvis, 'skeleton');
      skeletonGroup.add(pelvis);

      // Contoured skull dome + eye orbits + jaw
      const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.24, 22, 18), boneMat);
      cranium.scale.set(1.32, 0.95, 0.92);
      cranium.position.set(1.86, 0.91, 0);
      registerOrgan(cranium, 'skeleton');
      skeletonGroup.add(cranium);

      const upperJaw = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.11, 0.22), boneMat);
      upperJaw.position.set(2.18, 0.84, 0);
      upperJaw.rotation.z = -0.08;
      registerOrgan(upperJaw, 'skeleton');
      skeletonGroup.add(upperJaw);

      const lowerJaw = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.075, 0.19), boneMat);
      lowerJaw.position.set(2.15, 0.72, 0);
      lowerJaw.rotation.z = -0.18;
      registerOrgan(lowerJaw, 'skeleton');
      skeletonGroup.add(lowerJaw);

      [-1, 1].forEach((side) => {
        const orbit = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), eyeSocketMat);
        orbit.position.set(1.98, 0.96, side * 0.16);
        skeletonGroup.add(orbit);
      });

      // --- Sculpted Internal Organs ---
      const brain = createSculptedBrain(0.86, brainTex, registerOrgan);
      brain.position.set(1.85, 0.93, 0);
      organGroup.add(brain);

      const lungs = createSculptedLungs(1.0, lungTex, registerOrgan);
      lungs.position.set(0.32, 0.42, 0);
      lungRef = lungs;
      organGroup.add(lungs);

      const heart = createSculptedHeart(0.95, heartTex, registerOrgan);
      heart.position.set(0.58, 0.23, 0.02);
      heartRef = heart;
      organGroup.add(heart);

      const liver = createSculptedLiver(0.95, registerOrgan);
      liver.position.set(-0.22, 0.2, 0);
      organGroup.add(liver);

      const digestive = createSculptedDigestive(0.92, registerOrgan);
      digestive.position.set(-0.46, 0.16, 0);
      organGroup.add(digestive);
    } else if (speciesId === 'bird') {
      // --- Sculpted Golden Eagle Silhouette ---
      const bodyShell = new THREE.Mesh(
        buildLobeGeometry(
          [
            [0.01, -1.02],
            [0.34, -0.78],
            [0.5, -0.18],
            [0.46, 0.42],
            [0.24, 0.85],
            [0.01, 1.0],
          ],
          28
        ),
        shellMat
      );
      bodyShell.rotation.z = -1.05; // upright proud soaring posture
      bodyShell.position.set(0.18, 0.34, 0);
      shellGroup.add(bodyShell);

      // Swept broad wings (translucent contour)
      [-1, 1].forEach((side) => {
        const wingCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.32, 0.56, side * 0.22),
          new THREE.Vector3(-0.08, 0.88, side * 0.98),
          new THREE.Vector3(-0.45, 0.96, side * 1.72),
        ]);
        const wingBone = new THREE.Mesh(new THREE.TubeGeometry(wingCurve, 22, 0.036, 10, false), boneMat);
        registerOrgan(wingBone, 'skeleton');
        skeletonGroup.add(wingBone);

        const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.03, 1.55), shellMat);
        wingBlade.position.set(-0.1, 0.8, side * 1.0);
        wingBlade.rotation.x = side * -0.18;
        wingBlade.rotation.y = side * 0.22;
        shellGroup.add(wingBlade);
      });

      // Eagle legs perched neatly on pedestal
      [-1, 1].forEach((side) => {
        const legPts: [number, number, number][] = [
          [-0.22, -0.12, side * 0.22],
          [-0.08, -0.58, side * 0.2],
          [-0.04, -1.06, side * 0.2],
        ];
        const legBone = new THREE.Mesh(buildCurvedTube(legPts, 0.038, 14, 10), boneMat);
        registerOrgan(legBone, 'skeleton');
        skeletonGroup.add(legBone);
        const legShell = new THREE.Mesh(buildCurvedTube(legPts, 0.075, 12, 10), shellMat);
        shellGroup.add(legShell);
      });

      // Spine + blade-shaped keel sternum
      addSculptedSpine(
        skeletonGroup,
        [
          [1.22, 1.02, 0],
          [0.86, 0.78, 0],
          [0.36, 0.62, 0],
          [-0.2, 0.34, 0],
          [-0.78, -0.02, 0],
        ],
        boneMat,
        16,
        0.045,
        0.08,
        registerOrgan
      );

      // Iconic curved eagle keel sternum (flat blade along chest)
      const keelShape = new THREE.Shape();
      keelShape.moveTo(0.65, 0.56);
      keelShape.quadraticCurveTo(0.84, 0.05, 0.14, -0.18);
      keelShape.lineTo(-0.28, -0.02);
      keelShape.quadraticCurveTo(0.18, 0.2, 0.65, 0.56);
      const keelGeo = new THREE.ExtrudeGeometry(keelShape, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015 });
      const keel = new THREE.Mesh(keelGeo, boneMat);
      keel.position.set(0.05, 0.0, -0.025);
      registerOrgan(keel, 'skeleton');
      skeletonGroup.add(keel);

      // Eagle skull + hooked beak
      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.19, 20, 16), boneMat);
      skull.scale.set(1.22, 0.96, 0.88);
      skull.position.set(1.32, 1.06, 0);
      registerOrgan(skull, 'skeleton');
      skeletonGroup.add(skull);

      const beak = new THREE.Mesh(
        buildCurvedTube(
          [
            [1.48, 1.09, 0],
            [1.72, 1.06, 0],
            [1.82, 0.94, 0],
          ],
          0.055,
          14,
          10
        ),
        new THREE.MeshStandardMaterial({ color: 0xc99c42, roughness: 0.4 })
      );
      registerOrgan(beak, 'skeleton');
      skeletonGroup.add(beak);

      [-1, 1].forEach((side) => {
        const orbit = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), eyeSocketMat);
        orbit.position.set(1.4, 1.1, side * 0.14);
        skeletonGroup.add(orbit);
      });

      // Curved thin avian ribs
      for (let i = 0; i < 6; i++) {
        const x = 0.42 - i * 0.12;
        [-1, 1].forEach((side) => {
          const rib = new THREE.Mesh(
            buildCurvedTube(
              [
                [x, 0.62 - i * 0.05, side * 0.04],
                [x - 0.02, 0.34 - i * 0.05, side * 0.28],
                [x + 0.16, 0.08 - i * 0.04, side * 0.1],
              ],
              0.016,
              14,
              8
            ),
            boneMat
          );
          registerOrgan(rib, 'skeleton');
          skeletonGroup.add(rib);
        });
      }

      // Organs
      const brain = createSculptedBrain(0.72, brainTex, registerOrgan);
      brain.position.set(1.32, 1.09, 0);
      organGroup.add(brain);

      const heart = createSculptedHeart(0.86, heartTex, registerOrgan);
      heart.position.set(0.42, 0.26, 0);
      heartRef = heart;
      organGroup.add(heart);

      const lungs = createSculptedLungs(0.72, lungTex, registerOrgan);
      lungs.position.set(0.16, 0.42, 0);
      lungs.rotation.z = 0.38;
      lungRef = lungs;
      organGroup.add(lungs);

      // Signature avian translucent air sacs glowing softly sky-blue around lungs
      const sacMat = new THREE.MeshPhysicalMaterial({
        color: 0x6fc4e8,
        roughness: 0.25,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      });
      const sacOffsets: [number, number, number, number][] = [
        [0.44, 0.45, 0.22, 0.11],
        [0.44, 0.45, -0.22, 0.11],
        [-0.22, 0.35, 0.23, 0.14],
        [-0.22, 0.35, -0.23, 0.14],
        [-0.46, 0.14, 0.18, 0.13],
        [-0.46, 0.14, -0.18, 0.13],
      ];
      sacOffsets.forEach(([x, y, z, r]) => {
        const sac = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 14), sacMat);
        sac.scale.set(1.4, 0.85, 0.72);
        sac.position.set(x, y, z);
        registerOrgan(sac, 'lungs');
        organGroup.add(sac);
      });

      const liver = createSculptedLiver(0.76, registerOrgan);
      liver.position.set(0.16, 0.06, 0);
      organGroup.add(liver);

      const digestive = createSculptedDigestive(0.74, registerOrgan);
      digestive.position.set(-0.24, 0.1, 0);
      organGroup.add(digestive);
    } else if (speciesId === 'fish') {
      // --- Sculpted Streamlined Reef Shark ---
      const bodyGeo = buildLobeGeometry(
        [
          [0.01, -2.05],
          [0.14, -1.65],
          [0.32, -0.95],
          [0.48, -0.15],
          [0.54, 0.62],
          [0.46, 1.25],
          [0.24, 1.72],
          [0.01, 2.02],
        ],
        34
      );
      bodyGeo.rotateZ(-Math.PI / 2);
      bodyGeo.scale(1.0, 0.86, 0.78);
      const sharkShell = new THREE.Mesh(bodyGeo, shellMat);
      sharkShell.position.set(0, 0.08, 0);
      shellGroup.add(sharkShell);

      // Iconic curved dorsal fin
      const dShape = new THREE.Shape();
      dShape.moveTo(0.2, 0.42);
      dShape.quadraticCurveTo(-0.08, 1.18, -0.45, 1.24);
      dShape.quadraticCurveTo(-0.26, 0.82, -0.32, 0.44);
      const dorsal = new THREE.Mesh(new THREE.ExtrudeGeometry(dShape, { depth: 0.05, bevelEnabled: false }), shellMat);
      dorsal.position.z = -0.025;
      shellGroup.add(dorsal);

      // Swept pectoral fins
      [-1, 1].forEach((side) => {
        const pec = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.04, 0.78), shellMat);
        pec.position.set(0.55, -0.25, side * 0.56);
        pec.rotation.y = side * 0.42;
        pec.rotation.x = side * -0.18;
        shellGroup.add(pec);
      });

      // Crescent heterocercal tail fin
      const tShape = new THREE.Shape();
      tShape.moveTo(-1.82, 0.14);
      tShape.quadraticCurveTo(-2.22, 0.76, -2.55, 1.05);
      tShape.quadraticCurveTo(-2.15, 0.45, -2.1, 0.08);
      tShape.quadraticCurveTo(-2.25, -0.28, -2.4, -0.52);
      tShape.quadraticCurveTo(-2.0, -0.16, -1.82, 0.02);
      const tail = new THREE.Mesh(new THREE.ExtrudeGeometry(tShape, { depth: 0.04, bevelEnabled: false }), shellMat);
      tail.position.z = -0.02;
      shellGroup.add(tail);

      // Cartilage spine & skull
      addSculptedSpine(
        skeletonGroup,
        [
          [1.55, 0.18, 0],
          [0.85, 0.24, 0],
          [0.05, 0.24, 0],
          [-0.85, 0.18, 0],
          [-1.78, 0.1, 0],
          [-2.35, 0.78, 0],
        ],
        boneMat,
        24,
        0.044,
        0.09,
        registerOrgan
      );

      // Streamlined chondrocranium snout + wide toothy jaw line
      const chondro = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 16), boneMat);
      chondro.scale.set(1.85, 0.62, 1.15);
      chondro.position.set(1.62, 0.14, 0);
      registerOrgan(chondro, 'skeleton');
      skeletonGroup.add(chondro);

      [-1, 1].forEach((side) => {
        const orbit = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 10), eyeSocketMat);
        orbit.position.set(1.56, 0.2, side * 0.22);
        skeletonGroup.add(orbit);
      });

      // --- 5 Curved Crimson Gill Arches per side ---
      const gillMat = new THREE.MeshStandardMaterial({ color: 0xbf2c3f, roughness: 0.52 });
      for (let i = 0; i < 5; i++) {
        const x = 1.18 - i * 0.1;
        [-1, 1].forEach((side) => {
          const arch = new THREE.Mesh(
            buildCurvedTube(
              [
                [x, 0.26, side * 0.08],
                [x - 0.04, 0.05, side * 0.34],
                [x + 0.02, -0.22, side * 0.22],
              ],
              0.022,
              14,
              8
            ),
            gillMat
          );
          registerOrgan(arch, 'lungs');
          organGroup.add(arch);
        });
      }

      const brain = createSculptedBrain(0.68, brainTex, registerOrgan);
      brain.position.set(1.52, 0.22, 0);
      organGroup.add(brain);

      // Compact inline 2-chambered shark heart right below gills
      const heart = createSculptedHeart(0.62, heartTex, registerOrgan);
      heart.position.set(0.84, -0.2, 0);
      heartRef = heart;
      organGroup.add(heart);

      // Iconic giant twin oily liver lobes spanning the belly
      const sharkLiverMat = new THREE.MeshPhysicalMaterial({ color: 0x994a2e, roughness: 0.38, clearcoat: 0.35 });
      [-1, 1].forEach((side) => {
        const lGeo = buildLobeGeometry(
          [
            [0.01, -0.92],
            [0.14, -0.62],
            [0.18, 0.1],
            [0.14, 0.72],
            [0.01, 0.92],
          ],
          22
        );
        lGeo.rotateZ(-Math.PI / 2);
        lGeo.scale(1.0, 0.72, 0.62);
        const lobe = new THREE.Mesh(lGeo, sharkLiverMat);
        lobe.position.set(-0.08, -0.05, side * 0.16);
        registerOrgan(lobe, 'liver');
        organGroup.add(lobe);
      });

      // Spiral valve corkscrew intestine
      const spiralPts: THREE.Vector3[] = [];
      for (let i = 0; i <= 42; i++) {
        const t = i / 42;
        spiralPts.push(
          new THREE.Vector3(
            -0.25 - t * 0.98,
            -0.16 + Math.sin(t * Math.PI * 10) * 0.08,
            Math.cos(t * Math.PI * 10) * 0.08
          )
        );
      }
      const spiralGut = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spiralPts), 84, 0.055, 10, false),
        new THREE.MeshStandardMaterial({ color: 0xc98a54, roughness: 0.55 })
      );
      registerOrgan(spiralGut, 'stomach');
      organGroup.add(spiralGut);
    } else {
      // --- Sculpted Tree Frog ---
      const frogGeo = buildLobeGeometry(
        [
          [0.01, -0.82],
          [0.44, -0.58],
          [0.58, -0.05],
          [0.5, 0.52],
          [0.24, 0.88],
          [0.01, 1.02],
        ],
        28
      );
      frogGeo.rotateZ(-Math.PI / 2);
      frogGeo.scale(1.0, 0.68, 0.98);
      const frogShell = new THREE.Mesh(frogGeo, shellMat);
      frogShell.rotation.z = 0.28;
      frogShell.position.set(0.05, 0.08, 0);
      shellGroup.add(frogShell);

      // Powerful Z-bent leaping hind legs grounded nicely on pedestal
      [-1, 1].forEach((side) => {
        const hindPts: [number, number, number][] = [
          [-0.55, -0.08, side * 0.3],
          [-0.28, -0.25, side * 0.72],
          [-0.86, -0.88, side * 0.66],
          [-0.28, -1.08, side * 0.76],
        ];
        const hindBone = new THREE.Mesh(buildCurvedTube(hindPts, 0.045, 22, 10), boneMat);
        registerOrgan(hindBone, 'skeleton');
        skeletonGroup.add(hindBone);
        shellGroup.add(new THREE.Mesh(buildCurvedTube(hindPts, 0.11, 20, 12), shellMat));

        const frontPts: [number, number, number][] = [
          [0.36, 0.14, side * 0.4],
          [0.62, -0.42, side * 0.5],
          [0.72, -1.08, side * 0.52],
        ];
        const frontBone = new THREE.Mesh(buildCurvedTube(frontPts, 0.036, 16, 10), boneMat);
        registerOrgan(frontBone, 'skeleton');
        skeletonGroup.add(frontBone);
        shellGroup.add(new THREE.Mesh(buildCurvedTube(frontPts, 0.082, 14, 10), shellMat));
      });

      // Short rigid spine + fused urostyle tailbone rod (no ribcage!)
      addSculptedSpine(
        skeletonGroup,
        [
          [0.84, 0.35, 0],
          [0.42, 0.26, 0],
          [-0.08, 0.12, 0],
          [-0.56, -0.08, 0],
        ],
        boneMat,
        9,
        0.046,
        0.05,
        registerOrgan
      );

      // Broad curved skull + bulging eye orbits
      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.28, 22, 16), boneMat);
      skull.scale.set(1.22, 0.54, 1.38);
      skull.position.set(0.92, 0.34, 0);
      registerOrgan(skull, 'skeleton');
      skeletonGroup.add(skull);

      [-1, 1].forEach((side) => {
        const orbit = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 12), eyeSocketMat);
        orbit.position.set(0.94, 0.52, side * 0.26);
        skeletonGroup.add(orbit);
      });

      const brain = createSculptedBrain(0.68, brainTex, registerOrgan);
      brain.position.set(0.86, 0.38, 0);
      organGroup.add(brain);

      const heart = createSculptedHeart(0.74, heartTex, registerOrgan);
      heart.position.set(0.32, 0.06, 0);
      heartRef = heart;
      organGroup.add(heart);

      const lungs = createSculptedLungs(0.58, lungTex, registerOrgan);
      lungs.position.set(0.05, 0.18, 0);
      lungRef = lungs;
      organGroup.add(lungs);

      const liver = createSculptedLiver(0.78, registerOrgan);
      liver.position.set(0.06, -0.08, 0);
      organGroup.add(liver);

      const digestive = createSculptedDigestive(0.74, registerOrgan);
      digestive.position.set(-0.24, -0.06, 0);
      organGroup.add(digestive);
    }

    // Raycasting on click so users can click any real organ directly in 3D
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downPos = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      downPos = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length > 0) {
        const oid = hits[0].object.userData.organId as string | undefined;
        if (oid) {
          setSelectedOrganId(oid);
          userInteracting = false;
        }
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // ResizeObserver for crisp layout transitions
    const resizeObs = new ResizeObserver(() => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w > 0 && h > 0) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObs.observe(container);

    // Pre-allocate loop helpers
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;

      const vm = viewModeRef.current;
      shellGroup.visible = vm === 'cutaway';
      organGroup.visible = vm === 'cutaway' || vm === 'organs';
      skeletonGroup.visible = vm === 'cutaway' || vm === 'skeleton';

      // Realistic lub-dub double heartbeat pulse
      if (heartRef) {
        const beatPhase = (t * 1.15) % 1.0;
        const lub = Math.exp(-Math.pow((beatPhase - 0.14) * 16, 2));
        const dub = Math.exp(-Math.pow((beatPhase - 0.34) * 19, 2)) * 0.65;
        const pulse = 1 + (lub + dub) * 0.085;
        heartRef.scale.setScalar(pulse);
      }

      // Calm breathing expansion on lungs
      if (lungRef) {
        const breath = 1 + Math.sin(t * 1.6) * 0.032;
        lungRef.scale.set(1 + (breath - 1) * 0.4, breath, breath);
      }

      // Gentle organ highlight glow for currently selected organ
      const activeId = selectedOrganRef.current;
      organMeshes.forEach((meshes, id) => {
        const isSel = id === activeId;
        for (const m of meshes) {
          const mat = m.material as THREE.MeshStandardMaterial;
          if (mat && 'emissive' in mat) {
            if (isSel) {
              mat.emissive.set(id === 'skeleton' ? '#64748b' : '#ffffff');
              mat.emissiveIntensity = 0.14 + Math.sin(t * 3.0) * 0.04;
            } else {
              mat.emissive.set(id === 'heart' ? '#2a050b' : '#000000');
              mat.emissiveIntensity = id === 'heart' ? 0.18 : 0.0;
            }
          }
        }
      });

      // Gently damp camera target toward selected organ if user isn't dragging
      if (!userInteracting) {
        controls.target.lerp(focusTargetRef.current, Math.min(1, dt * 3.2));
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObs.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      envTarget.dispose();
      brainTex.map.dispose();
      brainTex.bumpMap.dispose();
      heartTex.dispose();
      lungTex.dispose();
      scene.traverse((obj) => {
        const m = obj as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        if (m.material) {
          if (Array.isArray(m.material)) m.material.forEach((mt) => mt.dispose());
          else m.material.dispose();
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [speciesId, resetCamTick, spec.shellColor]);

  const handleAskSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const q = question.trim();
    if (!q || aiBusy) return;
    setQuestion('');

    if (onAskGemini) {
      onAskGemini(q);
      return;
    }

    setAiBusy(true);
    setAiReply(null);
    try {
      const res = await fetch('/api/labbuddy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `In simple beginner-friendly language about ${spec.name} (${selectedOrgan.name}): ${q}`,
          history: [],
          level: 'Middle School',
          mode: 'explain',
        }),
      });
      const data = await res.json();
      setAiReply(data.reply || data.message || 'Could not reach Gemini right now.');
    } catch {
      setAiReply('Could not reach Gemini right now.');
    } finally {
      setAiBusy(false);
    }
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#eef2f6] select-none font-sans">
      {/* Full-Stage Bright Medical Atlas 3D Canvas */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {/* Top-Left Calm Species Switcher + View Mode Bar */}
      <div className="absolute top-3.5 left-3.5 z-20 flex flex-wrap items-center gap-2">
        {!embedded && onBackToLab && (
          <button
            type="button"
            onClick={onBackToLab}
            className="h-9 px-3 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back
          </button>
        )}

        <div className="flex items-center bg-white border border-slate-200 rounded-lg p-0.5 shadow-sm">
          {ANIMALS.map((a) => {
            const active = a.id === speciesId;
            return (
              <button
                key={a.id}
                type="button"
                onClick={() => {
                  setSpeciesId(a.id);
                  setSelectedOrganId('heart');
                }}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {a.shortLabel}
              </button>
            );
          })}
        </div>

        <div className="flex items-center bg-white border border-slate-200 rounded-lg p-0.5 shadow-sm">
          {(
            [
              { id: 'cutaway', label: 'Cutaway', icon: Eye },
              { id: 'organs', label: 'Organs', icon: Heart },
              { id: 'skeleton', label: 'Skeleton', icon: Bone },
            ] as const
          ).map(({ id, label, icon: Icon }) => {
            const active = viewMode === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setViewMode(id)}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1 transition-colors cursor-pointer ${
                  active ? 'bg-emerald-700 text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-3 h-3" />
                {label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setResetCamTick((n) => n + 1)}
          className="h-8 w-8 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 flex items-center justify-center shadow-sm cursor-pointer"
          title="Reset camera angle"
          aria-label="Reset camera"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Bottom-Left Interactive Organ Legend (Click directly or in 3D!) */}
      <div className="absolute bottom-4 left-4 z-20 flex flex-wrap gap-1.5 max-w-[min(560px,calc(100vw-32px))]">
        {spec.organs.map((org) => {
          const active = org.id === selectedOrganId;
          return (
            <button
              key={org.id}
              type="button"
              onClick={() => setSelectedOrganId(org.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium inline-flex items-center gap-2 border shadow-sm transition-colors cursor-pointer ${
                active
                  ? 'bg-slate-900 border-slate-900 text-white'
                  : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400'
              }`}
            >
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: org.color }}
              />
              {org.name}
            </button>
          );
        })}
      </div>

      {/* Subtle Bottom-Center Hint */}
      <div className="hidden xl:block pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 z-10 text-[11px] font-medium text-slate-500">
        Drag to rotate · Scroll to zoom · Click any organ to inspect
      </div>

      {/* Clean Right-Side Medical Atlas Study Card */}
      <aside className="absolute top-16 sm:top-3.5 right-3.5 bottom-4 z-20 w-[300px] max-w-[calc(100vw-28px)] flex flex-col rounded-2xl bg-white border border-slate-200 text-slate-800 shadow-lg overflow-hidden">
        <div className="px-4 py-3.5 border-b border-slate-100 bg-slate-50">
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 uppercase tracking-wider">
            <span>{spec.className}</span>
            <span>{spec.habitat}</span>
          </div>
          <h2 className="font-display text-lg font-bold text-slate-900 mt-0.5 leading-snug">
            {spec.name}
          </h2>
          <p className="text-xs text-slate-600 mt-1 leading-relaxed">{spec.summary}</p>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-3.5 text-xs">
          {/* Selected Organ Header */}
          <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-slate-100">
            <div className="flex items-start gap-2.5 min-w-0">
              <span
                className="w-3 h-3 rounded-full mt-1 shrink-0 ring-2 ring-slate-200"
                style={{ backgroundColor: selectedOrgan.color }}
              />
              <div className="min-w-0">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  {selectedOrgan.system}
                </div>
                <div className="text-sm font-bold text-slate-900 leading-snug">
                  {selectedOrgan.name}
                </div>
              </div>
            </div>
            {speech.supported && (
              <button
                type="button"
                onClick={() =>
                  speech.toggle(
                    `${spec.name}: ${selectedOrgan.name}. ${selectedOrgan.functionText} Why it is shaped this way: ${selectedOrgan.whyBuiltThisWay} Compared to humans: ${selectedOrgan.compareHumans}`,
                    `organ-${speciesId}-${selectedOrgan.id}`
                  )
                }
                className={`h-7 px-2 rounded-lg text-[10px] font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer transition-colors ${
                  speech.speakingId === `organ-${speciesId}-${selectedOrgan.id}`
                    ? 'bg-amber-500 text-white'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
                aria-label={speech.speakingId === `organ-${speciesId}-${selectedOrgan.id}` ? 'Stop reading organ notes' : 'Read organ notes aloud'}
              >
                {speech.speakingId === `organ-${speciesId}-${selectedOrgan.id}` ? (
                  <>
                    <Square className="w-2.5 h-2.5 fill-current" />
                    Stop
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3 h-3" />
                    Listen
                  </>
                )}
              </button>
            )}
          </div>

          <div>
            <div className="text-[11px] font-semibold text-slate-900 mb-0.5">What it does</div>
            <p className="text-slate-600 leading-relaxed">{selectedOrgan.functionText}</p>
          </div>

          <div>
            <div className="text-[11px] font-semibold text-slate-900 mb-0.5">Why it’s shaped this way</div>
            <p className="text-slate-600 leading-relaxed">{selectedOrgan.whyBuiltThisWay}</p>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="text-[11px] font-semibold text-slate-800 mb-0.5">Compared to humans</div>
            <p className="text-slate-600 leading-relaxed">{selectedOrgan.compareHumans}</p>
          </div>

          <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200/70">
            <div className="text-[11px] font-semibold text-emerald-900 mb-0.5">Did you know?</div>
            <p className="text-emerald-800 leading-relaxed">{selectedOrgan.funFact}</p>
          </div>

          {aiReply && (
            <div className="p-2.5 rounded-xl bg-sky-50 border border-sky-200/80 text-slate-700 leading-relaxed">
              <div className="flex items-center justify-between gap-2 mb-1">
                <div className="flex items-center gap-1 text-[10px] font-semibold text-sky-700 uppercase tracking-wider">
                  <Sparkles className="w-3 h-3" /> Gemini Answer
                </div>
                {speech.supported && (
                  <button
                    type="button"
                    onClick={() => speech.toggle(aiReply, 'organ-ai-reply')}
                    className="inline-flex items-center gap-1 text-[10px] font-semibold text-sky-700 hover:text-sky-900 cursor-pointer"
                  >
                    {speech.speakingId === 'organ-ai-reply' ? (
                      <>
                        <Square className="w-2.5 h-2.5 fill-current" />
                        Stop
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-3 h-3" />
                        Listen
                      </>
                    )}
                  </button>
                )}
              </div>
              {aiReply}
            </div>
          )}
        </div>

        {/* Inline Ask Gemini box */}
        <form onSubmit={handleAskSubmit} className="p-2.5 border-t border-slate-200 bg-slate-50 flex items-center gap-1.5">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={`Ask about ${selectedOrgan.name.toLowerCase()}...`}
            className="flex-1 min-w-0 px-2.5 py-2 text-xs rounded-lg bg-white border border-slate-300 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-slate-600"
          />
          <button
            type="submit"
            disabled={aiBusy || !question.trim()}
            className="h-8 w-8 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white flex items-center justify-center shrink-0 cursor-pointer"
            aria-label="Ask Gemini"
          >
            {aiBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
          </button>
        </form>
      </aside>
    </div>
  );
}
