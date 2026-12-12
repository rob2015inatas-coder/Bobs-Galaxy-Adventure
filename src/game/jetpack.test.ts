import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialJetpackState,
  evaluateFallDamage,
  JETPACK_MAX_FLIGHT_SEC,
  JETPACK_OVERHEAT_COOLDOWN_SEC,
  stepJetpackState,
} from './jetpack';

test('jetpack boots on Shift, flies for 10s, then overheats and requires 20s recharge', () => {
  let state = createInitialJetpackState();
  assert.equal(state.status, 'ready');
  assert.equal(state.fuelSec, JETPACK_MAX_FLIGHT_SEC);

  // Initial Shift press boots up jetpack
  const boot = stepJetpackState({ state, shiftHeld: true, isGrounded: true, dt: 0.1 });
  assert.equal(boot.justBooted, true);
  assert.equal(boot.isThrusting, true);
  assert.equal(boot.nextState.status, 'booting');
  state = boot.nextState;

  // Continue flying for total ~9.8s -> still flying
  for (let i = 0; i < 97; i++) {
    const step = stepJetpackState({ state, shiftHeld: true, isGrounded: false, dt: 0.1 });
    state = step.nextState;
    assert.equal(step.isThrusting, true);
  }
  assert.equal(state.status, 'flying');
  assert.ok(state.fuelSec > 0 && state.fuelSec <= 0.3);

  // Pushing past 10s -> overheats and dies with 20s cooldown
  let overheatedEvent = false;
  for (let i = 0; i < 5; i++) {
    const step = stepJetpackState({ state, shiftHeld: true, isGrounded: false, dt: 0.1 });
    state = step.nextState;
    if (step.justOverheated) overheatedEvent = true;
  }
  assert.equal(overheatedEvent, true);
  assert.equal(state.status, 'overheated');
  assert.equal(state.fuelSec, 0);
  assert.ok(Math.abs(state.cooldownRemainingSec - JETPACK_OVERHEAT_COOLDOWN_SEC) < 0.5);

  // Holding Shift during 19s of cooldown cannot ignite jetpack
  for (let i = 0; i < 19; i++) {
    const blocked = stepJetpackState({ state, shiftHeld: true, isGrounded: true, dt: 1.0 });
    state = blocked.nextState;
    assert.equal(blocked.isThrusting, false);
    assert.equal(state.status, 'overheated');
  }

  // Completing the full 20s recharge restores jetpack to ready with 10s fuel
  const recovered = stepJetpackState({ state, shiftHeld: false, isGrounded: true, dt: 1.5 });
  assert.equal(recovered.justRecharged, true);
  assert.equal(recovered.nextState.status, 'ready');
  assert.equal(recovered.nextState.fuelSec, JETPACK_MAX_FLIGHT_SEC);
});

test('evaluateFallDamage protects gentle/water landings and punishes high overheat drops', () => {
  assert.equal(
    evaluateFallDamage({ fallHeightM: 3.5, impactSpeed: 12, landedInWater: false }).damage,
    0,
  );
  assert.equal(
    evaluateFallDamage({ fallHeightM: 18, impactSpeed: 8.5, landedInWater: false }).damage,
    0,
  );
  assert.equal(
    evaluateFallDamage({ fallHeightM: 30, impactSpeed: 32, landedInWater: true }).damage,
    0,
  );

  const midFall = evaluateFallDamage({
    fallHeightM: 14,
    impactSpeed: 24,
    landedInWater: false,
    wasOverheated: false,
  });
  assert.ok(midFall.damage >= 35);
  assert.equal(midFall.severity, 'heavy');

  const highOverheatFall = evaluateFallDamage({
    fallHeightM: 28,
    impactSpeed: 34,
    landedInWater: false,
    wasOverheated: true,
  });
  assert.ok(highOverheatFall.damage >= 95);
  assert.equal(highOverheatFall.severity, 'lethal');
});
