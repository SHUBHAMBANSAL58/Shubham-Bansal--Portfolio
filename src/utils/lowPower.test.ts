import test from 'node:test';
import assert from 'node:assert/strict';
import { isLowPowerInput } from './lowPower';

test('isLowPowerInput flags reduced motion, <=4 CPU cores, or <=4GB RAM', () => {
  assert.equal(isLowPowerInput({ prefersReducedMotion: true, hardwareConcurrency: 16, deviceMemory: 16 }), true);
  assert.equal(isLowPowerInput({ hardwareConcurrency: 4, deviceMemory: 16 }), true);
  assert.equal(isLowPowerInput({ hardwareConcurrency: 8, deviceMemory: 4 }), true);
  assert.equal(isLowPowerInput({ hardwareConcurrency: 8, deviceMemory: 8, prefersReducedMotion: false }), false);
  assert.equal(isLowPowerInput({}), false);
});
