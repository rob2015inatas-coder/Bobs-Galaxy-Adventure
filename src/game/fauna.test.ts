import test from 'node:test';
import assert from 'node:assert/strict';
import { generatePlanet } from './galaxy';
import {
  ANIMAL_SPECIES_CATALOG,
  BASELINE_SPECIES_COUNT,
  FEEDS_TO_TAME,
  feedPassiveCreature,
  generatePlanetFaunaSpecs,
  NEW_ANIMAL_SPECIES_COUNT,
  PASSIVE_TRUST_DURATION_SEC,
  PASSIVE_TRUST_MAX_SEC,
  stepCreatureBehavior,
} from './fauna';

test('ANIMAL_SPECIES_CATALOG includes 74+ newly added distinct animal species across 11 body plans', () => {
  assert.ok(NEW_ANIMAL_SPECIES_COUNT >= 74);
  assert.equal(ANIMAL_SPECIES_CATALOG.length, BASELINE_SPECIES_COUNT + NEW_ANIMAL_SPECIES_COUNT);
  assert.ok(ANIMAL_SPECIES_CATALOG.length >= 80);

  const ids = new Set(ANIMAL_SPECIES_CATALOG.map((s) => s.id));
  const names = new Set(ANIMAL_SPECIES_CATALOG.map((s) => s.name));
  assert.equal(ids.size, ANIMAL_SPECIES_CATALOG.length);
  assert.equal(names.size, ANIMAL_SPECIES_CATALOG.length);

  const plans = new Set(ANIMAL_SPECIES_CATALOG.map((s) => s.bodyPlan));
  for (const expectedPlan of [
    'quadruped',
    'manta',
    'hopper',
    'stalker',
    'aquatic',
    'beetle',
    'serpent',
    'avian',
    'biped',
    'jelly',
    'crab',
  ]) {
    assert.ok(plans.has(expectedPlan as (typeof ANIMAL_SPECIES_CATALOG)[number]['bodyPlan']), `Missing bodyPlan: ${expectedPlan}`);
  }
});

test('generatePlanetFaunaSpecs deterministically includes passive, neutral, aggressive, and aquatic fauna', () => {
  const planet = generatePlanet('BOB-EUCLID-1', 0, 0, 0);
  const runA = generatePlanetFaunaSpecs(planet);
  const runB = generatePlanetFaunaSpecs(planet);

  assert.deepEqual(runA, runB);
  assert.equal(runA.species.length, 10);
  assert.ok(runA.spawns.length >= 40);
  assert.equal(runA.species[0].temperament, 'passive');
  assert.equal(runA.species[0].isAerial, false);

  const predator = runA.species.find((s) => s.temperament === 'aggressive');
  assert.ok(predator);
  assert.ok(predator.aggroRadius <= 16, `Expected smaller predator detection radius <= 16, got ${predator.aggroRadius}`);

  assert.equal(runA.species.some((s) => s.temperament === 'passive'), true);
  assert.equal(runA.species.some((s) => s.temperament === 'neutral'), true);
  assert.equal(runA.species.some((s) => s.temperament === 'aggressive'), true);
  assert.equal(runA.species.some((s) => s.temperament === 'aquatic'), true);
});

test('predator ignores player outside smaller detection zone and chases when close', () => {
  const outOfRange = stepCreatureBehavior({
    x: 0,
    z: 0,
    homeX: 0,
    homeZ: 0,
    heading: 0,
    patrolRadius: 20,
    moveSpeed: 6,
    temperament: 'aggressive',
    aggroRadius: 14,
    playerX: 22,
    playerY: 2,
    playerZ: 0,
    groundY: 2,
    state: 'wander',
    stateTimer: 0,
    wanderAngle: 0,
    dt: 0.1,
  });
  assert.equal(outOfRange.state, 'wander');

  const inRange = stepCreatureBehavior({
    x: 0,
    z: 0,
    homeX: 0,
    homeZ: 0,
    heading: 0,
    patrolRadius: 20,
    moveSpeed: 6,
    temperament: 'aggressive',
    aggroRadius: 14,
    playerX: 10,
    playerY: 2,
    playerZ: 0,
    groundY: 2,
    state: 'wander',
    stateTimer: 0,
    wanderAngle: 0,
    dt: 0.1,
  });
  assert.equal(inRange.state, 'chase');
});

test('different planets generate distinct fauna species rosters', () => {
  const planetA = generatePlanet('BOB-EUCLID-1', 0, 0, 0);
  const planetB = generatePlanet('BOB-EUCLID-1', 1, 0, 1);

  const faunaA = generatePlanetFaunaSpecs(planetA);
  const faunaB = generatePlanetFaunaSpecs(planetB);

  const namesA = faunaA.species.map((s) => s.name).join(',');
  const namesB = faunaB.species.map((s) => s.name).join(',');
  assert.notEqual(namesA, namesB);
});

test('passive wander unless startled, neutral retaliate only when provoked, aggressive strike', () => {
  const calmPassive = stepCreatureBehavior({
    x: 0,
    z: 0,
    homeX: 0,
    homeZ: 0,
    heading: 0,
    patrolRadius: 20,
    moveSpeed: 5,
    temperament: 'passive',
    aggroRadius: 12,
    provoked: false,
    playerX: 8,
    playerY: 3,
    playerZ: 0,
    groundY: 2,
    state: 'wander',
    stateTimer: 0,
    wanderAngle: 0,
    dt: 0.1,
  });
  assert.equal(calmPassive.state, 'wander');

  const startledPassive = stepCreatureBehavior({
    x: 0,
    z: 0,
    homeX: 0,
    homeZ: 0,
    heading: 0,
    patrolRadius: 20,
    moveSpeed: 5,
    temperament: 'passive',
    aggroRadius: 12,
    provoked: true,
    playerX: 8,
    playerY: 3,
    playerZ: 0,
    groundY: 2,
    state: 'wander',
    stateTimer: 0,
    wanderAngle: 0,
    dt: 0.1,
  });
  assert.equal(startledPassive.state, 'flee');

  const calmNeutral = stepCreatureBehavior({
    x: 0,
    z: 0,
    homeX: 0,
    homeZ: 0,
    heading: 0,
    patrolRadius: 20,
    moveSpeed: 5,
    temperament: 'neutral',
    aggroRadius: 34,
    provoked: false,
    playerX: 10,
    playerY: 3,
    playerZ: 0,
    groundY: 2,
    state: 'wander',
    stateTimer: 0,
    wanderAngle: 0,
    dt: 0.1,
  });
  assert.equal(calmNeutral.state, 'wander');

  const provokedNeutral = stepCreatureBehavior({
    x: 0,
    z: 0,
    homeX: 0,
    homeZ: 0,
    heading: 0,
    patrolRadius: 20,
    moveSpeed: 5,
    temperament: 'neutral',
    aggroRadius: 34,
    provoked: true,
    playerX: 10,
    playerY: 3,
    playerZ: 0,
    groundY: 2,
    state: 'wander',
    stateTimer: 0,
    wanderAngle: 0,
    dt: 0.1,
  });
  assert.equal(provokedNeutral.state, 'chase');

  const strikeResult = stepCreatureBehavior({
    x: 0,
    z: 0,
    homeX: 0,
    homeZ: 0,
    heading: 0,
    patrolRadius: 20,
    moveSpeed: 8,
    temperament: 'aggressive',
    aggroRadius: 36,
    playerX: 3,
    playerY: 4,
    playerZ: 2,
    groundY: 2,
    state: 'chase',
    stateTimer: 0,
    wanderAngle: 0,
    dt: 0.1,
  });
  assert.equal(strikeResult.triggeredStrike, true);
  assert.equal(strikeResult.state, 'cooldown');
});

test('feeding passive animals earns trust, permanently tames at threshold, and follows indefinitely when tamed', () => {
  const firstFeed = feedPassiveCreature({
    temperament: 'passive',
    dead: false,
    playerFood: 4,
    currentTrustTimer: 0,
    currentFeedCount: 0,
    alreadyTamed: false,
  });
  assert.equal(firstFeed.fed, true);
  assert.equal(firstFeed.remainingFood, 3);
  assert.equal(firstFeed.nextTrustTimer, PASSIVE_TRUST_DURATION_SEC);
  assert.equal(firstFeed.nextFeedCount, 1);
  assert.equal(firstFeed.tamed, false);
  assert.equal(firstFeed.newlyTamed, false);

  const secondFeed = feedPassiveCreature({
    temperament: 'passive',
    dead: false,
    playerFood: firstFeed.remainingFood,
    currentTrustTimer: firstFeed.nextTrustTimer,
    currentFeedCount: firstFeed.nextFeedCount,
    alreadyTamed: firstFeed.tamed,
  });
  assert.equal(secondFeed.nextFeedCount, 2);
  assert.equal(secondFeed.tamed, false);

  const thirdFeed = feedPassiveCreature({
    temperament: 'passive',
    dead: false,
    playerFood: secondFeed.remainingFood,
    currentTrustTimer: secondFeed.nextTrustTimer,
    currentFeedCount: secondFeed.nextFeedCount,
    alreadyTamed: secondFeed.tamed,
  });
  assert.equal(thirdFeed.nextFeedCount, FEEDS_TO_TAME);
  assert.equal(thirdFeed.tamed, true);
  assert.equal(thirdFeed.newlyTamed, true);
  assert.equal(thirdFeed.nextTrustTimer, PASSIVE_TRUST_MAX_SEC);

  const healTamed = feedPassiveCreature({
    temperament: 'passive',
    dead: false,
    playerFood: thirdFeed.remainingFood,
    currentTrustTimer: 10,
    currentFeedCount: thirdFeed.nextFeedCount,
    alreadyTamed: true,
  });
  assert.equal(healTamed.fed, true);
  assert.equal(healTamed.tamed, true);
  assert.equal(healTamed.newlyTamed, false);
  assert.ok(healTamed.healedHp > 0);

  assert.equal(
    feedPassiveCreature({ temperament: 'aggressive', dead: false, playerFood: 3, currentTrustTimer: 0 }).fed,
    false,
  );
  assert.equal(
    feedPassiveCreature({ temperament: 'passive', dead: false, playerFood: 0, currentTrustTimer: 0 }).reason,
    'no_food',
  );

  // Permanently tamed creature keeps following forever even with trustTimer passed low
  const permanentFollow = stepCreatureBehavior({
    x: 0,
    z: 0,
    homeX: 0,
    homeZ: 0,
    heading: Math.PI / 2,
    patrolRadius: 20,
    moveSpeed: 5,
    temperament: 'passive',
    aggroRadius: 12,
    tamed: true,
    trustTimer: 0,
    playerX: 15,
    playerY: 2,
    playerZ: 0,
    groundY: 2,
    state: 'wander',
    stateTimer: 0,
    wanderAngle: 0,
    dt: 0.5,
  });
  assert.equal(permanentFollow.state, 'follow');
  assert.ok(permanentFollow.x > 0);
  assert.equal(permanentFollow.trustTimer, PASSIVE_TRUST_MAX_SEC);

  // Close trusting passive creature waits peacefully without fleeing or crowding
  const waitingClose = stepCreatureBehavior({
    x: 0,
    z: 0,
    homeX: 0,
    homeZ: 0,
    heading: 0,
    patrolRadius: 20,
    moveSpeed: 5,
    temperament: 'passive',
    aggroRadius: 12,
    trustTimer: 12,
    playerX: 3,
    playerY: 2,
    playerZ: 0,
    groundY: 2,
    state: 'follow',
    stateTimer: 12,
    wanderAngle: 0,
    dt: 0.2,
  });
  assert.equal(waitingClose.state, 'follow');
  assert.equal(waitingClose.speedMultiplier, 0);

  // Once untamed trust expires, creature calmly returns to wander
  const expired = stepCreatureBehavior({
    x: 0,
    z: 0,
    homeX: 0,
    homeZ: 0,
    heading: 0,
    patrolRadius: 20,
    moveSpeed: 5,
    temperament: 'passive',
    aggroRadius: 12,
    tamed: false,
    trustTimer: 0.1,
    playerX: 10,
    playerY: 2,
    playerZ: 0,
    groundY: 2,
    state: 'follow',
    stateTimer: 0.1,
    wanderAngle: 0,
    dt: 0.2,
  });
  assert.equal(expired.state, 'wander');
  assert.equal(expired.trustTimer, 0);

  // Provoking an untamed trusting creature immediately breaks trust and flees
  const betrayed = stepCreatureBehavior({
    x: 0,
    z: 0,
    homeX: 0,
    homeZ: 0,
    heading: 0,
    patrolRadius: 20,
    moveSpeed: 5,
    temperament: 'passive',
    aggroRadius: 12,
    provoked: true,
    tamed: false,
    trustTimer: 15,
    playerX: 8,
    playerY: 2,
    playerZ: 0,
    groundY: 2,
    state: 'follow',
    stateTimer: 15,
    wanderAngle: 0,
    dt: 0.1,
  });
  assert.equal(betrayed.state, 'flee');
  assert.equal(betrayed.trustTimer, 0);

  // Tamed companion told to sit stays stationary and remains tamed/following mode
  const sittingCompanion = stepCreatureBehavior({
    x: 5,
    z: 7,
    homeX: 0,
    homeZ: 0,
    heading: 1.2,
    patrolRadius: 20,
    moveSpeed: 5,
    temperament: 'passive',
    aggroRadius: 12,
    tamed: true,
    sitting: true,
    trustTimer: 10,
    playerX: 50,
    playerY: 2,
    playerZ: 50,
    groundY: 2,
    state: 'follow',
    stateTimer: 10,
    wanderAngle: 0,
    dt: 0.5,
  });
  assert.equal(sittingCompanion.state, 'follow');
  assert.equal(sittingCompanion.speedMultiplier, 0);
  assert.equal(sittingCompanion.x, 5);
  assert.equal(sittingCompanion.z, 7);
});
