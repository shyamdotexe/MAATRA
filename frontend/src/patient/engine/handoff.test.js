import test from 'node:test';
import assert from 'node:assert/strict';
import { findHandoff, saveHandoff } from './handoff.js';

function storage() {
  const values = new Map();
  return {
    getItem(key) { return values.get(key) ?? null; },
    setItem(key, value) { values.set(key, value); },
  };
}

test('return links recover the token belonging to each prescription', () => {
  const store = storage();
  saveHandoff(store, 'first', 'first-token');
  saveHandoff(store, 'second', 'second-token');
  assert.deepEqual(findHandoff(store, 'first'), { rx_id: 'first', patient_token: 'first-token' });
  assert.deepEqual(findHandoff(store, 'second'), { rx_id: 'second', patient_token: 'second-token' });
  assert.equal(findHandoff(store, 'other'), null);
  assert.equal(findHandoff(store).rx_id, 'second');
});

test('legacy handoffs still work without exposing them to a different prescription', () => {
  const store = storage();
  store.setItem('maatra-patient-handoff', JSON.stringify({ rx_id: 'first', patient_token: 'first-token' }));
  assert.equal(findHandoff(store, 'first').patient_token, 'first-token');
  assert.equal(findHandoff(store, 'second'), null);
  store.setItem('maatra-patient-handoff', '{invalid');
  assert.equal(findHandoff(store), null);
});
