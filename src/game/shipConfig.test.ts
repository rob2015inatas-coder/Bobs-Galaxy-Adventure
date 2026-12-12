import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ATTACHMENT_OPTIONS,
  CANOPY_OPTIONS,
  computeShipStats,
  DEFAULT_SHIP_CONFIG,
  ENGINE_OPTIONS,
  getEngineSpec,
  getPaintPalette,
  HULL_OPTIONS,
  NOSE_ART_OPTIONS,
  PAINT_OPTIONS,
  WING_OPTIONS,
} from './shipConfig';

test('computeShipStats scales meaningfully across hull, wing, and engine choices', () => {
  const dartStats = computeShipStats({
    ...DEFAULT_SHIP_CONFIG,
    hull: 'dart',
    wings: 'delta',
    engine: 'solar_amber',
  });
  const haulerStats = computeShipStats({
    ...DEFAULT_SHIP_CONFIG,
    hull: 'hauler',
    wings: 'heavy',
    engine: 'emerald_ion',
  });

  assert.ok(dartStats.maxSpeedUnits > haulerStats.maxSpeedUnits);
  assert.ok(haulerStats.maxHullHp > dartStats.maxHullHp);
  assert.ok(haulerStats.armor > dartStats.armor);
  assert.ok(dartStats.turnRate > haulerStats.turnRate);
});

test('twin fins improve handling stat', () => {
  const withFins = computeShipStats({ ...DEFAULT_SHIP_CONFIG, twinFins: true });
  const withoutFins = computeShipStats({ ...DEFAULT_SHIP_CONFIG, twinFins: false });
  assert.ok(withFins.handling > withoutFins.handling);
});

test('expanded customization catalogs contain 110+ distinct options across categories', () => {
  assert.ok(HULL_OPTIONS.length >= 16);
  assert.ok(WING_OPTIONS.length >= 16);
  assert.ok(ENGINE_OPTIONS.length >= 16);
  assert.ok(PAINT_OPTIONS.length >= 32);
  assert.ok(CANOPY_OPTIONS.length >= 12);
  assert.ok(NOSE_ART_OPTIONS.length >= 12);
  assert.ok(ATTACHMENT_OPTIONS.length >= 8);

  const totalOptions =
    HULL_OPTIONS.length +
    WING_OPTIONS.length +
    ENGINE_OPTIONS.length +
    PAINT_OPTIONS.length +
    CANOPY_OPTIONS.length +
    NOSE_ART_OPTIONS.length +
    ATTACHMENT_OPTIONS.length;
  assert.ok(totalOptions >= 112);

  const paint = getPaintPalette('chrome_mirror');
  assert.equal(paint.id, 'chrome_mirror');
  const engine = getEngineSpec('hyper_teal');
  assert.equal(engine.id, 'hyper_teal');
});

test('customizations change ship stats moderately rather than drastically across all parts', () => {
  const speeds: number[] = [];
  const handlings: number[] = [];
  const armors: number[] = [];
  const scanners: number[] = [];
  const hullHps: number[] = [];

  for (const h of HULL_OPTIONS) {
    for (const w of WING_OPTIONS) {
      for (const e of ENGINE_OPTIONS) {
        for (const a of ATTACHMENT_OPTIONS) {
          for (const twinFins of [false, true]) {
            const s = computeShipStats({
              ...DEFAULT_SHIP_CONFIG,
              hull: h.id,
              wings: w.id,
              engine: e.id,
              attachment: a.id,
              twinFins,
            });
            speeds.push(s.speed);
            handlings.push(s.handling);
            armors.push(s.armor);
            scanners.push(s.scanner);
            hullHps.push(s.maxHullHp);
          }
        }
      }
    }
  }

  assert.ok(Math.max(...speeds) - Math.min(...speeds) <= 18);
  assert.ok(Math.max(...handlings) - Math.min(...handlings) <= 16);
  assert.ok(Math.max(...armors) - Math.min(...armors) <= 16);
  assert.ok(Math.max(...scanners) - Math.min(...scanners) <= 16);
  assert.ok(Math.max(...hullHps) - Math.min(...hullHps) <= 12);
});
