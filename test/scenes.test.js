import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { createSync, WORKOUT_COMPLETED_TRIGGER } from '../src/devices/index.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { normalizeConfig } from '../src/config.js';
import { fakePeloton, WORKOUT } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const config = normalizeConfig({ username: 'me', password: 'pw' });
const keysOf = (list) => (list ?? []).map((entry) => entry.key);

test('refresh_workouts returns declared outputs and fires no event', async () => {
  const gladys = createFakeGladys();
  const state = {};
  const sync = createSync({ fetchImpl: fakePeloton(state).fetchImpl });
  await sync.refresh(gladys, config);
  state.workout = { ...WORKOUT, id: 'w2' };
  const outputs = await SCENE_ACTIONS.refresh_workouts(gladys, { config, sync });
  assert.deepEqual(outputs, { in_workout: false, total_workouts: 42, last_calories: 312 });
  const declared = keysOf(manifest.scene_actions.find((a) => a.key === 'refresh_workouts').outputs);
  for (const key of Object.keys(outputs)) {
    assert.ok(declared.includes(key), `output "${key}" is not declared`);
  }
  assert.equal(gladys.fake.sceneEvents.length, 0, 'an action never fires a trigger');
});

test('refresh_workouts fails without credentials, so the scene logs it', async () => {
  const sync = createSync({ fetchImpl: fakePeloton().fetchImpl });
  await assert.rejects(
    SCENE_ACTIONS.refresh_workouts(createFakeGladys(), { config: normalizeConfig(), sync }),
    /not configured/,
  );
});

test('workout_completed data only carries declared keys, with primitive values', async () => {
  const gladys = createFakeGladys();
  const state = {};
  const sync = createSync({ fetchImpl: fakePeloton(state).fetchImpl });
  await sync.refresh(gladys, config);
  state.workout = { ...WORKOUT, id: 'w2' };
  await sync.refresh(gladys, config);
  const [{ key, data }] = gladys.fake.sceneEvents;
  assert.equal(key, WORKOUT_COMPLETED_TRIGGER);
  const trigger = manifest.scene_triggers.find((t) => t.key === key);
  const declared = [...keysOf(trigger.fields), ...keysOf(trigger.variables)];
  const disciplines = trigger.fields[0].options.map((o) => o.value);
  for (const [name, value] of Object.entries(data)) {
    assert.ok(declared.includes(name), `data.${name} is not declared, the core would drop it`);
    assert.ok(value === null || typeof value !== 'object');
  }
  assert.ok(disciplines.includes(data.discipline));
});
