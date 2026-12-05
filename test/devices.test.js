import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { buildDevice, buildStates, FEATURE } from '../src/devices/account.js';
import {
  createSync,
  WORKOUT_COMPLETED_TRIGGER,
  WORKOUT_STARTED_TRIGGER,
} from '../src/devices/index.js';
import { normalizeConfig } from '../src/config.js';
import { fakePeloton, WORKOUT } from './helpers.js';

const config = normalizeConfig({ username: 'me', password: 'pw' });

test('Gladys accepts the discovery payload', async () => {
  const gladys = createFakeGladys();
  await gladys.publishDiscoveredDevices([buildDevice(gladys, 'u1')]);
  assert.equal(gladys.fake.discoveredDevices.length, 1);
});

test('the device id is built from the Peloton user id, never from a label', () => {
  const gladys = createFakeGladys();
  const device = buildDevice(gladys, 'u1');
  assert.equal(device.external_id, gladys.externalIds('peloton-account', 'u1').device);
});

test('every feature carries the columns Gladys needs to create it', () => {
  const gladys = createFakeGladys();
  for (const feature of buildDevice(gladys, 'u1').features) {
    assert.ok(feature.name, 'name');
    assert.ok(Number.isFinite(feature.min) && Number.isFinite(feature.max), feature.name);
    assert.ok(feature.min <= feature.max, feature.name);
    assert.equal(typeof feature.read_only, 'boolean');
    assert.equal(typeof feature.has_feedback, 'boolean');
  }
});

test('the device is polled once a minute', () => {
  const device = buildDevice(createFakeGladys(), 'u1');
  assert.equal(device.should_poll, true);
  assert.equal(device.poll_frequency, DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
});

test('buildStates publishes a figure only when the workout has it', () => {
  const gladys = createFakeGladys();
  const snapshot = {
    inWorkout: false,
    totalWorkouts: 3,
    last: {
      title: 'Yoga flow',
      discipline: 'yoga',
      durationMinutes: 20,
      calories: null,
      distanceKm: null,
      avgPower: null,
      avgCadence: null,
    },
  };
  const ids = buildStates(gladys, 'u1', snapshot).map((s) => s.device_feature_external_id);
  const has = (key) => ids.includes(gladys.externalIds('peloton-account', 'u1').feature(key));
  assert.ok(has(FEATURE.DURATION) && has(FEATURE.LAST_WORKOUT));
  assert.ok(!has(FEATURE.POWER) && !has(FEATURE.CALORIES));
});

test('discover returns nothing without credentials, and the device with them', async () => {
  const gladys = createFakeGladys();
  const sync = createSync({ fetchImpl: fakePeloton().fetchImpl });
  assert.deepEqual(await sync.discover(gladys, normalizeConfig()), []);
  assert.equal((await sync.discover(gladys, config)).length, 1);
});

test('refresh publishes the states and fires nothing at the first read', async () => {
  const gladys = createFakeGladys();
  const sync = createSync({ fetchImpl: fakePeloton().fetchImpl });
  await sync.refresh(gladys, config);
  assert.ok(gladys.fake.states.length >= 5);
  assert.equal(gladys.fake.sceneEvents.length, 0, 'the history is not news');
});

test('refresh without credentials fails with a clear message', async () => {
  const sync = createSync({ fetchImpl: fakePeloton().fetchImpl });
  await assert.rejects(sync.refresh(createFakeGladys(), normalizeConfig()), /not configured/);
});

test('a new completed workout fires workout_completed once', async () => {
  const gladys = createFakeGladys();
  const state = {};
  const sync = createSync({ fetchImpl: fakePeloton(state).fetchImpl });
  await sync.refresh(gladys, config);
  await sync.refresh(gladys, config);
  assert.equal(gladys.fake.sceneEvents.length, 0, 'same workout, no event');
  state.workout = { ...WORKOUT, id: 'w2' };
  await sync.refresh(gladys, config);
  await sync.refresh(gladys, config);
  assert.equal(gladys.fake.sceneEvents.length, 1);
  assert.equal(gladys.fake.sceneEvents[0].key, WORKOUT_COMPLETED_TRIGGER);
  assert.equal(gladys.fake.sceneEvents[0].data.calories, 312);
});

test('a workout starting then ending fires both triggers', async () => {
  const gladys = createFakeGladys();
  const state = {};
  const sync = createSync({ fetchImpl: fakePeloton(state).fetchImpl });
  await sync.refresh(gladys, config);
  state.workout = { ...WORKOUT, id: 'w2', status: 'IN_PROGRESS' };
  await sync.refresh(gladys, config);
  state.workout = { ...WORKOUT, id: 'w2' };
  await sync.refresh(gladys, config);
  assert.deepEqual(
    gladys.fake.sceneEvents.map((e) => e.key),
    [WORKOUT_STARTED_TRIGGER, WORKOUT_COMPLETED_TRIGGER],
  );
});

test('refresh with events: false never fires, and swallows the new workout', async () => {
  const gladys = createFakeGladys();
  const state = {};
  const sync = createSync({ fetchImpl: fakePeloton(state).fetchImpl });
  await sync.refresh(gladys, config);
  state.workout = { ...WORKOUT, id: 'w2' };
  await sync.refresh(gladys, config, { events: false });
  await sync.refresh(gladys, config);
  assert.equal(gladys.fake.sceneEvents.length, 0);
});

test('poll reads at the refresh interval of the config', async (t) => {
  t.mock.timers.enable({ apis: ['Date'] });
  const gladys = createFakeGladys();
  const sync = createSync({ fetchImpl: fakePeloton().fetchImpl });
  const [device] = await sync.discover(gladys, config);
  const slow = normalizeConfig({ username: 'me', password: 'pw', poll_frequency: 300 });
  assert.equal(await sync.poll(gladys, device, slow), true, 'first poll reads');
  for (let minute = 1; minute < 5; minute += 1) {
    t.mock.timers.tick(DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
    assert.equal(await sync.poll(gladys, device, slow), false, `skipped at ${minute} min`);
  }
  t.mock.timers.tick(DEVICE_POLL_FREQUENCIES.EVERY_MINUTES - 50);
  assert.equal(await sync.poll(gladys, device, slow), true, 'read again at 5 min');
});

test('poll ignores a device that is not the account', async () => {
  const gladys = createFakeGladys();
  const sync = createSync({ fetchImpl: fakePeloton().fetchImpl });
  await sync.discover(gladys, config);
  assert.equal(await sync.poll(gladys, { external_id: 'other' }, config), false);
});
