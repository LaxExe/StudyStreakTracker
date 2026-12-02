import { PlantSpecies } from "@/types/tracker";

export interface PlantGrowthPulse {
  intensity: number; // ~0.1..1.5 (hours / maxDailyHours or weight / 10)
  focus: number; // 0..1 (1 = focused / zero breaks, 0 = break-heavy)
  shrunk?: boolean; // true if breaks exceeded study or day was stressed
}

export type LeafTone =
  | "pale"
  | "light"
  | "main"
  | "mid"
  | "deep"
  | "foliageLight"
  | "foliageMain"
  | "foliageDeep"
  | "dry";

export type LeafKind =
  | "cotyledon"
  | "fern_pinna"
  | "heart"
  | "lance"
  | "blade"
  | "cloud_pad"
  | "lily_pad"
  | "floret_pair"
  | "fiddlehead"
  | "tulip_leaf";

export type BloomKind =
  | "sunflower"
  | "tulip"
  | "lotus"
  | "lavender_tip"
  | "agave_bud"
  | "bonsai_blossom";

export interface StemPath {
  d: string;
  width: number;
  depth: 0 | 1 | 2;
  style: "green" | "wood" | "bamboo" | "deep_species";
  highlightD?: string;
  nodes?: { x: number; y: number; angle: number; width: number }[];
}

export interface LeafNode {
  x: number;
  y: number;
  angle: number; // degrees, 0 = pointing right, -90 = straight up
  scale: number;
  kind: LeafKind;
  tone: LeafTone;
  flip?: boolean;
}

export interface BloomNode {
  x: number;
  y: number;
  angle: number;
  scale: number;
  openness: number; // 0..1 (0..0.45 bud, 0.45..1 opening/full bloom)
  kind: BloomKind;
}

export interface AccentNode {
  x: number;
  y: number;
  kind: "dewdrop" | "sparkle";
  r: number;
}

export interface PlantSpecimen {
  extraViewY: number;
  stemHeight: number;
  stems: StemPath[];
  backLeaves: LeafNode[];
  leaves: LeafNode[];
  blooms: BloomNode[];
  accents: AccentNode[];
}

export interface PlantDNA {
  lean: number; // -1..1 gentle directional lean
  swayFreq: number; // organic wave frequency along main stem
  swayAmp: number; // organic wave amplitude
  swayPhase: number;
  branchSpread: number; // primary branch fork angle (degrees)
  subBranchSpread: number; // secondary fork angle (degrees)
  asymmetry: number; // left/right bias 0.78..1.22
  firstBranchSide: 1 | -1;
  nodeSpacing: number; // vertical spacing factor 0.86..1.14
  leafScale: number; // 0.85..1.18
  multiStemCount: number; // for bamboo/lavender/tulip/fern clusters
  quirk: number; // extra unique trait 0..1
}

/** Deterministic FNV-1a 32-bit hash for cross-device identical plant DNA */
function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Fast deterministic PRNG (Mulberry32) */
function createRng(seedStr: string): () => number {
  let state = hashSeed(seedStr) || 1;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

/**
 * True slow botanical height curve:
 * - 0%:     0 units (resting seed)
 * - 0.5%:   ~6.5 units (tiny sprout peeking out after 30 min of study)
 * - 4%:     ~16 units (day 1 full 4h sprout)
 * - 15%:    ~35 units (young seedling)
 * - 40%:    ~64 units (branching sapling)
 * - 75%:    ~92 units (thriving & budding)
 * - 100%:   108 units (full mature canopy)
 * - >100%:  grows infinitely taller (+0.62 SVG units per +1%)
 */
export function computeStemHeight(growth: number): number {
  const g = Math.max(0, growth);
  if (g === 0) return 0;
  if (g <= 5) {
    // 0.1..5% -> 5..18 units
    return 5 + (g / 5) * 13;
  }
  if (g <= 15) {
    // 5..15% -> 18..35 units
    return 18 + ((g - 5) / 10) * 17;
  }
  if (g <= 40) {
    // 15..40% -> 35..64 units
    return 35 + ((g - 15) / 25) * 29;
  }
  if (g <= 75) {
    // 40..75% -> 64..92 units
    return 64 + ((g - 40) / 35) * 28;
  }
  if (g <= 100) {
    // 75..100% -> 92..108 units
    return 92 + ((g - 75) / 25) * 16;
  }
  // Unbounded infinite vertical climb past 100%
  return 108 + (g - 100) * 0.62;
}

export function derivePlantDNA(seed: string, species: PlantSpecies): PlantDNA {
  const rng = createRng(`${seed}:${species}:dna`);
  const speciesSpread: Record<PlantSpecies, [number, number]> = {
    bonsai: [38, 60],
    fern: [34, 52],
    agave: [28, 48],
    sunflower: [28, 44],
    lavender: [18, 32],
    bamboo: [22, 38],
    tulip: [20, 36],
    lotus: [30, 48],
  };
  const [minSp, maxSp] = speciesSpread[species];

  return {
    lean: (rng() - 0.5) * 1.4,
    swayFreq: 0.045 + rng() * 0.035,
    swayAmp: species === "bamboo" ? 2 + rng() * 3.5 : 4 + rng() * 8,
    swayPhase: rng() * Math.PI * 2,
    branchSpread: lerp(minSp, maxSp, rng()),
    subBranchSpread: 22 + rng() * 24,
    asymmetry: 0.8 + rng() * 0.4,
    firstBranchSide: rng() > 0.5 ? 1 : -1,
    nodeSpacing: 0.86 + rng() * 0.28,
    leafScale: 0.88 + rng() * 0.28,
    multiStemCount: species === "lavender" ? 3 + Math.floor(rng() * 3) : 2 + Math.floor(rng() * 2),
    quirk: rng(),
  };
}

export interface GeneratePlantInput {
  seed: string;
  species: PlantSpecies;
  growth: number; // 0..Infinity
  soilY: number;
  history?: PlantGrowthPulse[];
  vitality?: number; // 0..1 (1 = thriving streak, 0.5 = neutral, 0 = stressed)
  droop?: number; // 0..1 (0 = upright, 1 = heavy droop from missed days or excess breaks)
}

/**
 * Generates a one-of-a-kind procedural botanical specimen shaped by both:
 * 1) Deterministic genetics (`seed` + `species`), identical across laptop & phone
 * 2) Real study/activity history pulses (`intensity`, `focus`, `shrunk`)
 * 3) Living health (`vitality` & `droop`)
 */
export function generatePlantSpecimen({
  seed,
  species,
  growth,
  soilY,
  history = [],
  vitality = 0.7,
  droop = 0,
}: GeneratePlantInput): PlantSpecimen {
  const safeGrowth = Math.max(0, growth);
  const stemHeight = computeStemHeight(safeGrowth);
  const extraViewY = safeGrowth > 100 ? (safeGrowth - 100) * 0.62 : 0;

  if (safeGrowth <= 0) {
    return {
      extraViewY: 0,
      stemHeight: 0,
      stems: [],
      backLeaves: [],
      leaves: [],
      blooms: [],
      accents: [],
    };
  }

  const dna = derivePlantDNA(seed, species);
  const rng = createRng(`${seed}:${species}:grow`);
  const clampedDroop = clamp(droop, 0, 1);
  const clampedVitality = clamp(vitality, 0, 1);

  const stems: StemPath[] = [];
  const backLeaves: LeafNode[] = [];
  const leaves: LeafNode[] = [];
  const blooms: BloomNode[] = [];
  const accents: AccentNode[] = [];

  const getPulse = (idx: number): PlantGrowthPulse => {
    if (history.length > 0) {
      return history[idx % history.length];
    }
    // Deterministic fallback pulse when previewing without history (e.g. /trackers)
    return {
      intensity: 0.65 + (rng() - 0.5) * 0.4,
      focus: 0.8 + (rng() - 0.5) * 0.25,
      shrunk: false,
    };
  };

  // =========================================================================
  // STAGE 1: Tiny Sprout (0.1% .. <5%) — e.g. 30 min = 0.5%, 4h = 4%
  // Only a short tender shoot + 2 baby cotyledon leaves! No premature adult plant.
  // =========================================================================
  if (safeGrowth < 5) {
    const t = clamp(safeGrowth / 5, 0.08, 1);
    const tipX = round1(90 + dna.lean * 5 * t);
    const tipY = round1(soilY - stemHeight);
    const ctrlX = round1(90 + dna.lean * 2.5 * t);
    const ctrlY = round1(soilY - stemHeight * 0.55);

    stems.push({
      d: `M90 ${soilY} Q${ctrlX} ${ctrlY} ${tipX} ${tipY}`,
      width: round1(1.4 + t * 0.7),
      depth: 0,
      style: species === "bonsai" ? "wood" : "green",
    });

    // Two tiny cotyledon baby leaves opening gently as growth moves 0.1% -> 5%
    const cotScale = round1(0.32 + t * 0.36);
    const droopShift = clampedDroop * 18;
    leaves.push({
      x: tipX,
      y: tipY + 0.5,
      angle: round1(-142 - (1 - t) * 18 + droopShift),
      scale: cotScale,
      kind: "cotyledon",
      tone: clampedDroop > 0.5 ? "dry" : "light",
    });
    leaves.push({
      x: tipX,
      y: tipY + 0.5,
      angle: round1(-38 + (1 - t) * 18 + droopShift),
      scale: cotScale * (0.92 + dna.quirk * 0.14),
      kind: "cotyledon",
      tone: clampedDroop > 0.65 ? "dry" : "main",
      flip: true,
    });

    if (clampedVitality > 0.7 && t > 0.5) {
      accents.push({ x: tipX + 3, y: tipY - 3, kind: "dewdrop", r: 1.3 });
    }

    return {
      extraViewY: 0,
      stemHeight,
      stems,
      backLeaves,
      leaves,
      blooms,
      accents,
    };
  }

  // =========================================================================
  // STAGE 2+: Seedling (5..15%), Sapling (15..40%), Budding (40..75%),
  // Mature Bloom (75..100%), and Infinite Towering Specimen (100%+)
  // =========================================================================
  const stemStyle: StemPath["style"] =
    species === "bonsai"
      ? "wood"
      : species === "bamboo"
      ? "bamboo"
      : species === "fern" || species === "agave"
      ? "deep_species"
      : "green";

  // Helper to evaluate an organic curved point along the main trunk at progress u in [0..1]
  const trunkPoint = (u: number): { x: number; y: number } => {
    const h = u * stemHeight;
    const sway =
      Math.sin(h * dna.swayFreq + dna.swayPhase) *
      dna.swayAmp *
      Math.min(1, u * 1.4);
    const leanDrift =
      dna.lean * Math.min(18, stemHeight * 0.14) * Math.pow(u, 1.15);
    // Droop tilts upper trunk slightly outward
    const droopDrift = clampedDroop * (dna.firstBranchSide * 9) * Math.pow(u, 1.7);
    const rawX = 90 + sway + leanDrift + droopDrift;
    return {
      x: round1(clamp(rawX, 58, 122)),
      y: round1(soilY - h),
    };
  };

  // Build smooth piecewise cubic/quadratic trunk path from soilY to apex
  const trunkSteps = Math.max(4, Math.min(28, Math.ceil(stemHeight / 14)));
  const trunkPts: { x: number; y: number }[] = [];
  for (let i = 0; i <= trunkSteps; i++) {
    const u = i / trunkSteps;
    const pt = trunkPoint(u);
    // Inject subtle organic kink if the corresponding historical pulse was break-stressed
    if (i > 0 && i < trunkSteps) {
      const p = getPulse(i - 1);
      if (p.shrunk || p.focus < 0.45) {
        pt.x = round1(clamp(pt.x + (i % 2 === 0 ? 3.5 : -3.5), 54, 126));
      }
    }
    trunkPts.push(pt);
  }

  const buildSmoothPath = (pts: { x: number; y: number }[]): string => {
    if (pts.length < 2) return "";
    let d = `M${pts[0].x} ${pts[0].y}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = round1((pts[i].x + pts[i + 1].x) / 2);
      const my = round1((pts[i].y + pts[i + 1].y) / 2);
      d += ` Q${pts[i].x} ${pts[i].y} ${mx} ${my}`;
    }
    const last = pts[pts.length - 1];
    d += ` L${last.x} ${last.y}`;
    return d;
  };

  const baseTrunkWidth =
    species === "bonsai"
      ? clamp(3.2 + Math.sqrt(safeGrowth) * 0.52, 3.2, 10.5)
      : species === "bamboo"
      ? clamp(3.5 + Math.sqrt(safeGrowth) * 0.45, 3.5, 9.5)
      : species === "sunflower"
      ? clamp(2.4 + Math.sqrt(safeGrowth) * 0.24, 2.4, 5.4)
      : species === "agave"
      ? clamp(2.8 + Math.sqrt(safeGrowth) * 0.26, 2.8, 5.8)
      : clamp(1.8 + Math.sqrt(safeGrowth) * 0.18, 1.8, 4.2);

  // Bamboo internode markers along main culm
  const bambooNodes: StemPath["nodes"] =
    species === "bamboo"
      ? trunkPts
          .slice(1, -1)
          .filter((_, idx) => idx % 1 === 0)
          .map((pt) => ({
            x: pt.x,
            y: pt.y,
            angle: 0,
            width: baseTrunkWidth + 2.4,
          }))
      : undefined;

  stems.push({
    d: buildSmoothPath(trunkPts),
    width: round1(baseTrunkWidth),
    depth: 0,
    style: stemStyle,
    highlightD: buildSmoothPath(
      trunkPts.map((p) => ({ x: round1(p.x - baseTrunkWidth * 0.22), y: p.y }))
    ),
    nodes: bambooNodes,
  });

  // Companion basal stalks for naturally multi-stemmed species (Bamboo, Lavender, Fern, Tulip, Agave)
  if (safeGrowth >= 12) {
    if (species === "agave") {
      // Procedural Fibonacci sword-blade rosette at the base, growing denser with growth%
      const bladePairs = clamp(Math.floor(1 + safeGrowth / 16), 1, 6);
      for (let i = 0; i < bladePairs; i++) {
        const tierT = (i + 1) / Math.max(bladePairs, 1);
        const bladeScale =
          (0.42 + Math.min(1, safeGrowth / 75) * 0.68) *
          (1.08 - tierT * 0.22) *
          dna.leafScale;
        const spread = lerp(18, 66, tierT) + (rng() - 0.5) * 8 + clampedDroop * 10;
        const leftTone: LeafTone =
          clampedDroop > 0.6 && i === bladePairs - 1
            ? "dry"
            : i % 2 === 0
            ? "light"
            : "main";
        const rightTone: LeafTone =
          i % 2 === 0 ? "main" : "mid";

        backLeaves.push({
          x: round1(90 - 2 - i * 1.1),
          y: round1(soilY - 1 - i * 1.2),
          angle: round1(-90 - spread),
          scale: round1(bladeScale),
          kind: "blade",
          tone: leftTone,
        });
        backLeaves.push({
          x: round1(90 + 2 + i * 1.1),
          y: round1(soilY - 1 - i * 1.2),
          angle: round1(-90 + spread),
          scale: round1(bladeScale * dna.asymmetry),
          kind: "blade",
          tone: rightTone,
          flip: true,
        });
      }
    } else if (species === "tulip") {
      // Curling waxy basal tulip leaves
      const leafCount = safeGrowth >= 35 ? 3 : 2;
      for (let i = 0; i < leafCount; i++) {
        const side = i === 0 ? -1 : i === 1 ? 1 : dna.firstBranchSide;
        const sc = clamp(0.35 + (safeGrowth / 80) * 0.72, 0.35, 1.12) * dna.leafScale;
        const ang =
          -90 + side * (26 + i * 11 + (rng() - 0.5) * 8 + clampedDroop * 12);
        backLeaves.push({
          x: round1(90 + side * 3),
          y: soilY,
          angle: round1(ang),
          scale: round1(sc),
          kind: "tulip_leaf",
          tone: i % 2 === 0 ? "foliageLight" : "foliageMain",
          flip: side > 0,
        });
      }
    } else if (species === "bamboo" && safeGrowth >= 20) {
      // 1 or 2 unique companion culms rising beside main bamboo stalk
      const extraCulms = safeGrowth >= 55 ? 2 : 1;
      for (let c = 0; c < extraCulms; c++) {
        const side = c === 0 ? dna.firstBranchSide : -dna.firstBranchSide;
        const offsetX = side * (11 + rng() * 9);
        const culmH = stemHeight * (0.58 + rng() * 0.28);
        const cx0 = round1(90 + offsetX);
        const cx1 = round1(clamp(cx0 + side * (4 + rng() * 7), 34, 146));
        const cy1 = round1(soilY - culmH);
        const cw = round1(Math.max(2.6, baseTrunkWidth * (0.64 + rng() * 0.14)));
        const nodePts: { x: number; y: number; angle: number; width: number }[] = [];
        const nCount = Math.max(2, Math.floor(culmH / 20));
        for (let ni = 1; ni < nCount; ni++) {
          const nu = ni / nCount;
          nodePts.push({
            x: round1(lerp(cx0, cx1, nu)),
            y: round1(lerp(soilY, cy1, nu)),
            angle: 0,
            width: cw + 1.8,
          });
        }
        stems.push({
          d: `M${cx0} ${soilY} Q${round1((cx0 + cx1) / 2)} ${round1(
            soilY - culmH * 0.55
          )} ${cx1} ${cy1}`,
          width: cw,
          depth: 1,
          style: "bamboo",
          nodes: nodePts,
        });
        // Leaf fan at companion culm tip
        for (let lf = 0; lf < 2; lf++) {
          leaves.push({
            x: cx1,
            y: round1(cy1 + 3 + lf * 4),
            angle: round1(-90 + side * (36 + lf * 24 + clampedDroop * 14)),
            scale: round1((0.55 + rng() * 0.28) * dna.leafScale),
            kind: "lance",
            tone: lf === 0 ? "main" : "light",
            flip: side > 0,
          });
        }
      }
    } else if (species === "fern" && safeGrowth >= 10) {
      // Curled baby fiddlehead shoots emerging at base
      leaves.push({
        x: round1(84 - dna.quirk * 3),
        y: soilY - 1,
        angle: -110,
        scale: round1(0.55 + Math.min(0.45, safeGrowth / 80)),
        kind: "fiddlehead",
        tone: "deep",
      });
      if (safeGrowth >= 28) {
        leaves.push({
          x: round1(96 + dna.quirk * 3),
          y: soilY - 1,
          angle: -70,
          scale: round1(0.5 + Math.min(0.4, safeGrowth / 90)),
          kind: "fiddlehead",
          tone: "deep",
          flip: true,
        });
      }
    }
  }

  // =========================================================================
  // RECURSIVE PROCEDURAL BRANCHING ENGINE (Driven by DNA + Study History!)
  // =========================================================================
  const pickLeafKind = (): LeafKind => {
    switch (species) {
      case "fern":
        return "fern_pinna";
      case "sunflower":
        return "heart";
      case "bamboo":
        return "lance";
      case "agave":
        return "blade";
      case "bonsai":
        return "cloud_pad";
      case "lotus":
        return "lily_pad";
      case "lavender":
        return "floret_pair";
      case "tulip":
        return "tulip_leaf";
    }
  };

  const pickLeafTone = (
    pulse: PlantGrowthPulse,
    depth: number,
    index: number
  ): LeafTone => {
    // Living health: missed days / heavy breaks tint some outer tips dry
    if ((clampedDroop > 0.45 || pulse.shrunk) && (index + depth) % 3 === 0) {
      return "dry";
    }
    if (species === "sunflower" || species === "tulip" || species === "lotus") {
      return index % 2 === 0 ? "foliageLight" : "foliageMain";
    }
    const palette: LeafTone[] = ["light", "main", "mid", "pale"];
    return palette[(index + depth) % palette.length];
  };

  // Number of primary nodes grows smoothly with stemHeight (and infinitely past 100%!)
  const spacingPx =
    (species === "lavender" ? 13 : species === "bonsai" ? 18 : 15.5) *
    dna.nodeSpacing;
  const startHeightPx = safeGrowth < 15 ? 8 : 14;
  const usableHeight = Math.max(0, stemHeight - startHeightPx - 6);
  const nodeCount = Math.max(
    safeGrowth >= 5 ? 1 : 0,
    Math.floor(usableHeight / spacingPx) + 1
  );

  // Track candidate tip positions for buds/blooms
  const flowerTips: { x: number; y: number; angle: number; strength: number; pulse: PlantGrowthPulse }[] = [];

  for (let i = 0; i < nodeCount; i++) {
    const nodeFraction =
      nodeCount === 1
        ? 0.62
        : lerp(0.18, 0.9, i / Math.max(1, nodeCount - 1));
    const origin = trunkPoint(nodeFraction);
    const pulse = getPulse(i);
    const side: 1 | -1 =
      i % 2 === 0 ? dna.firstBranchSide : ((-dna.firstBranchSide) as 1 | -1);

    // Below 15% growth: seedling stage — sprout simple leaf pairs directly off the main stem!
    if (safeGrowth < 15) {
      const leafSc = round1(
        clamp(0.38 + ((safeGrowth - 5) / 10) * 0.28, 0.35, 0.72) * dna.leafScale
      );
      const ang = -90 + side * (42 + (rng() - 0.5) * 14 + clampedDroop * 18);
      leaves.push({
        x: origin.x,
        y: origin.y,
        angle: round1(ang),
        scale: leafSc,
        kind: species === "bonsai" ? "cotyledon" : pickLeafKind(),
        tone: pickLeafTone(pulse, 0, i),
        flip: side > 0,
      });
      continue;
    }

    // 15%+ growth: TRUE PROCEDURAL BRANCHING!
    // Focus & intensity from real study sessions scale branch length & fullness
    const pulseFactor = clamp(
      0.72 + pulse.intensity * 0.32 + (pulse.focus - 0.5) * 0.28 - (pulse.shrunk ? 0.22 : 0),
      0.45,
      1.32
    );
    // Tapering silhouette: wider in lower-mid canopy, more refined near the crown
    const crownTaper = 1.08 - nodeFraction * 0.32;
    const maturityFactor = clamp((safeGrowth - 12) / 55, 0.28, 1.05);
    const branchLen =
      (species === "bonsai" ? 36 : species === "fern" ? 42 : species === "lavender" ? 26 : 30) *
      maturityFactor *
      crownTaper *
      pulseFactor *
      (side > 0 ? dna.asymmetry : 2 - dna.asymmetry);

    const spreadAngle =
      dna.branchSpread +
      (rng() - 0.5) * 14 +
      clampedDroop * 22 + // stressed/missed days visibly droop branches!
      (pulse.shrunk ? 10 : 0);

    const branchAngleDeg = -90 + side * spreadAngle;
    const rad = degToRad(branchAngleDeg);
    const rawEndX = origin.x + Math.cos(rad) * branchLen;
    const endX = round1(clamp(rawEndX, 16, 164));
    const endY = round1(origin.y + Math.sin(rad) * branchLen);
    // Arching Bezier control point (upward arch when healthy, sagging downward when drooping)
    const archLift = clampedDroop > 0.35 ? -3 : 6 + dna.quirk * 5;
    const ctrlX = round1((origin.x + endX) / 2);
    const ctrlY = round1((origin.y + endY) / 2 - archLift);
    const branchW = round1(Math.max(1.2, baseTrunkWidth * (0.48 - nodeFraction * 0.14)));

    stems.push({
      d: `M${origin.x} ${origin.y} Q${ctrlX} ${ctrlY} ${endX} ${endY}`,
      width: branchW,
      depth: 1,
      style: stemStyle,
    });

    // Attach leaves along the primary branch
    const leafCountOnBranch =
      species === "fern"
        ? Math.max(2, Math.round(branchLen / 10))
        : species === "lavender"
        ? Math.max(2, Math.round(branchLen / 8))
        : species === "bonsai"
        ? 1
        : Math.max(1, Math.round(branchLen / 18));

    for (let li = 0; li < leafCountOnBranch; li++) {
      const lt = leafCountOnBranch === 1 ? 0.88 : lerp(0.32, 0.96, li / (leafCountOnBranch - 1));
      // Evaluate quadratic Bezier point at lt
      const omt = 1 - lt;
      const lx = round1(omt * omt * origin.x + 2 * omt * lt * ctrlX + lt * lt * endX);
      const ly = round1(omt * omt * origin.y + 2 * omt * lt * ctrlY + lt * lt * endY);

      const leafScale = round1(
        (species === "bonsai"
          ? (0.62 + pulseFactor * 0.34) * maturityFactor
          : (0.48 + (1 - lt * 0.35) * 0.44) * maturityFactor) * dna.leafScale
      );

      leaves.push({
        x: lx,
        y: ly,
        angle: round1(
          branchAngleDeg + (li % 2 === 0 ? -18 : 18) + clampedDroop * 10
        ),
        scale: leafScale,
        kind: pickLeafKind(),
        tone: pickLeafTone(pulse, 1, i + li),
        flip: side > 0,
      });
    }

    // DEPTH-2 SUB-BRANCHING (sprouts past 35% growth, especially on strong focused study pulses!)
    const canSubBranch =
      safeGrowth >= 35 &&
      (pulse.focus >= 0.45 || safeGrowth >= 65) &&
      branchLen >= 16;

    if (canSubBranch) {
      const subOriginX = round1(lerp(origin.x, endX, 0.56));
      const subOriginY = round1(lerp(origin.y, endY, 0.56) - archLift * 0.45);
      const subSide = rng() > 0.35 ? side : -side;
      const subAngleDeg =
        branchAngleDeg +
        subSide * (dna.subBranchSpread * 0.7 + (rng() - 0.5) * 10) +
        clampedDroop * 14;
      const subLen = branchLen * (0.42 + pulse.focus * 0.18);
      const subRad = degToRad(subAngleDeg);
      const subEndX = round1(clamp(subOriginX + Math.cos(subRad) * subLen, 14, 166));
      const subEndY = round1(subOriginY + Math.sin(subRad) * subLen);

      stems.push({
        d: `M${subOriginX} ${subOriginY} Q${round1(
          (subOriginX + subEndX) / 2
        )} ${round1((subOriginY + subEndY) / 2 - 2)} ${subEndX} ${subEndY}`,
        width: round1(Math.max(1.0, branchW * 0.68)),
        depth: 2,
        style: stemStyle,
      });

      leaves.push({
        x: subEndX,
        y: subEndY,
        angle: round1(subAngleDeg),
        scale: round1((0.46 + maturityFactor * 0.32) * dna.leafScale),
        kind: pickLeafKind(),
        tone: pickLeafTone(pulse, 2, i + 7),
        flip: subSide > 0,
      });

      // High-vitality focused sub-branches can also hold secondary buds/blooms past 75%!
      if (safeGrowth >= 75 && pulse.focus >= 0.65 && i >= nodeCount - 3) {
        flowerTips.push({
          x: subEndX,
          y: subEndY,
          angle: subAngleDeg + 90,
          strength: 0.62,
          pulse,
        });
      }
    }

    // Primary branch tips become secondary bloom/pad candidates on upper nodes
    if (safeGrowth >= 55 && (i >= Math.max(0, nodeCount - 3) || species === "lavender")) {
      flowerTips.push({
        x: endX,
        y: endY,
        angle: branchAngleDeg + 90,
        strength: 0.72 + pulse.focus * 0.18,
        pulse,
      });
    }
  }

  // Crown apex point at top of main trunk
  const apex = trunkPts[trunkPts.length - 1];
  const latestPulse = getPulse(Math.max(0, history.length - 1));

  // Crown foliage / pad for non-bloom or canopy species
  if (species === "bonsai" && safeGrowth >= 20) {
    leaves.push({
      x: apex.x,
      y: round1(apex.y - 2),
      angle: -90,
      scale: round1(clamp(0.55 + (safeGrowth / 90) * 0.62, 0.55, 1.22) * dna.leafScale),
      kind: "cloud_pad",
      tone: clampedDroop > 0.65 ? "dry" : "main",
    });
  } else if (species === "fern" && safeGrowth >= 15) {
    leaves.push({
      x: apex.x,
      y: apex.y,
      angle: -90,
      scale: round1(clamp(0.5 + (safeGrowth / 90) * 0.55, 0.5, 1.1) * dna.leafScale),
      kind: "fern_pinna",
      tone: "deep",
    });
  } else if (species === "bamboo" && safeGrowth >= 15) {
    for (let lf = -1; lf <= 1; lf++) {
      leaves.push({
        x: apex.x,
        y: round1(apex.y + 3),
        angle: round1(-90 + lf * (32 + clampedDroop * 10)),
        scale: round1(clamp(0.55 + (safeGrowth / 90) * 0.5, 0.55, 1.05) * dna.leafScale),
        kind: "lance",
        tone: lf === 0 ? "deep" : lf < 0 ? "main" : "light",
        flip: lf > 0,
      });
    }
  }

  // =========================================================================
  // BUDS & BLOOMS (Form gradually from 45% -> full open bloom at 90%+)
  // =========================================================================
  const speciesBloom: Partial<Record<PlantSpecies, BloomKind>> = {
    sunflower: "sunflower",
    tulip: "tulip",
    lotus: "lotus",
    lavender: "lavender_tip",
    agave: "agave_bud",
    bonsai: "bonsai_blossom",
  };
  const bloomKind = speciesBloom[species];

  if (bloomKind && safeGrowth >= 45) {
    const openness = clamp((safeGrowth - 45) / 48, 0.12, 1);

    // Primary crown bloom at apex (except bonsai which sprinkles blossoms on pads)
    if (bloomKind !== "bonsai_blossom") {
      blooms.push({
        x: apex.x,
        y: apex.y,
        angle: round1(dna.lean * 12 + clampedDroop * 16),
        scale: round1(
          (0.52 + openness * 0.55) *
            (0.92 + clampedVitality * 0.16) *
            dna.leafScale
        ),
        openness,
        kind: bloomKind,
      });
    }

    // Secondary procedural blooms on branch tips (more blooms as plant climbs past 75% / 100%+!)
    const maxSecondaryBlooms =
      bloomKind === "lavender_tip"
        ? 6 + Math.floor(Math.max(0, safeGrowth - 100) / 35)
        : bloomKind === "bonsai_blossom"
        ? clampedVitality >= 0.55
          ? 4 + Math.floor(Math.max(0, safeGrowth - 80) / 30)
          : 1
        : Math.max(0, Math.floor((safeGrowth - 65) / 28));

    const chosenTips = flowerTips.slice(-maxSecondaryBlooms);
    for (const tip of chosenTips) {
      if (tip.pulse.shrunk && clampedDroop > 0.5) continue;
      blooms.push({
        x: tip.x,
        y: tip.y,
        angle: round1(clamp(tip.angle * 0.35, -35, 35) + clampedDroop * 14),
        scale: round1(
          (0.38 + openness * 0.36) * tip.strength * dna.leafScale
        ),
        openness: clamp(openness * 0.88, 0.15, 1),
        kind: bloomKind,
      });
    }
  }

  // =========================================================================
  // LIVING VITALITY ACCENTS (Dewdrops & golden sunlit pollen on strong streaks!)
  // =========================================================================
  if (clampedVitality >= 0.72 && clampedDroop < 0.25 && safeGrowth >= 25) {
    const accentCount = Math.min(4, 1 + Math.floor(safeGrowth / 45));
    for (let a = 0; a < accentCount; a++) {
      const target = leaves[(a * 3 + 1) % Math.max(1, leaves.length)] || {
        x: apex.x,
        y: apex.y,
      };
      accents.push({
        x: round1(target.x + (a % 2 === 0 ? 4 : -4)),
        y: round1(target.y - 3),
        kind: a % 2 === 0 ? "dewdrop" : "sparkle",
        r: a % 2 === 0 ? 1.7 : 1.4,
      });
    }
  }

  // Silence unused variable if history is empty
  void latestPulse;

  return {
    extraViewY,
    stemHeight,
    stems,
    backLeaves,
    leaves,
    blooms,
    accents,
  };
}
