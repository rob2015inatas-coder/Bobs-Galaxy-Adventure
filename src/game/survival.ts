export interface SurvivalStepInput {
  playerHp: number;
  maxPlayerHp: number;
  hungerPct: number;
  oxygenPct: number;
  terrainY: number;
  playerY?: number;
  oceanLevel: number;
  isLanded: boolean;
  isSprinting: boolean;
  hazardousAtmosphere?: boolean;
  insideShelter?: boolean;
  oxygenDrainMultiplier?: number;
  hungerDrainMultiplier?: number;
  dt: number;
}

export interface SurvivalStepResult {
  playerHp: number;
  hungerPct: number;
  oxygenPct: number;
  isSwimming: boolean;
  isSubmerged: boolean;
  isDrowning: boolean;
  isStarving: boolean;
  waterDepthM: number;
}

export interface ConsumeFoodInput {
  playerHp: number;
  maxPlayerHp: number;
  hungerPct: number;
  foodCount: number;
}

export interface ConsumeFoodResult {
  consumed: boolean;
  playerHp: number;
  hungerPct: number;
  foodCount: number;
}

export function stepExplorerSurvival(input: SurvivalStepInput): SurvivalStepResult {
  const dt = Math.max(0, input.dt);
  const effectiveY = input.playerY ?? input.terrainY;
  const waterDepthM = input.isLanded ? Math.max(0, input.oceanLevel - effectiveY) : 0;
  const isSwimming = input.isLanded && waterDepthM > 0.35;
  // Swimming in deep ocean clamps playerY around oceanLevel - 0.62, so >0.38 ensures swimming drains oxygen
  const isSubmerged = input.isLanded && waterDepthM > 0.38;

  // Hunger drains gently over long expeditions (way slower across flight and foot travel)
  const hungerScale = input.hungerDrainMultiplier ?? 1;
  const hungerRate = (!input.isLanded
    ? 0.035
    : isSwimming
      ? 0.18
      : input.isSprinting
        ? 0.2
        : 0.09) * hungerScale;
  const hungerPct = Math.max(0, Math.min(100, input.hungerPct - hungerRate * dt));
  const isStarving = hungerPct <= 0.01;

  // Oxygen depletes while swimming in water or exposed to toxic/suffocating storms outside shelter
  let oxygenPct = input.oxygenPct;
  const suffocatingAir = Boolean(input.hazardousAtmosphere) && !input.insideShelter;
  if (input.isLanded && !input.insideShelter && (isSubmerged || suffocatingAir)) {
    const o2Scale = input.oxygenDrainMultiplier ?? 1;
    const baseDrain = isSubmerged ? (waterDepthM > 0.85 ? 15 : 11) : 4.5;
    oxygenPct = Math.max(0, oxygenPct - baseDrain * o2Scale * dt);
  } else {
    oxygenPct = Math.min(100, oxygenPct + 36 * dt);
  }

  const isDrowning = input.isLanded && (isSubmerged || suffocatingAir) && oxygenPct <= 0.01;

  let playerHp = input.playerHp;
  if (isDrowning) {
    playerHp = Math.max(0, playerHp - 12 * dt);
  }
  if (isStarving) {
    playerHp = Math.max(0, playerHp - 2.4 * dt);
  }
  if (!isDrowning && !isStarving && hungerPct >= 60 && playerHp < input.maxPlayerHp && playerHp > 0) {
    playerHp = Math.min(input.maxPlayerHp, playerHp + 1.8 * dt);
  }

  return {
    playerHp,
    hungerPct,
    oxygenPct,
    isSwimming,
    isSubmerged,
    isDrowning,
    isStarving,
    waterDepthM,
  };
}

export function consumeFoodRation(input: ConsumeFoodInput): ConsumeFoodResult {
  if (input.foodCount <= 0) {
    return {
      consumed: false,
      playerHp: input.playerHp,
      hungerPct: input.hungerPct,
      foodCount: input.foodCount,
    };
  }
  if (input.hungerPct >= 99 && input.playerHp >= input.maxPlayerHp) {
    return {
      consumed: false,
      playerHp: input.playerHp,
      hungerPct: input.hungerPct,
      foodCount: input.foodCount,
    };
  }

  return {
    consumed: true,
    playerHp: Math.min(input.maxPlayerHp, input.playerHp + 20),
    hungerPct: Math.min(100, input.hungerPct + 38),
    foodCount: input.foodCount - 1,
  };
}
