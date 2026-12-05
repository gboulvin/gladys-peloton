import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fetchSnapshot, login, normalizeDiscipline, summarizeWorkout } from '../src/peloton.js';
import { fakePeloton, GRAPH, WORKOUT } from './helpers.js';

const credentials = { username: 'me', password: 'secret-pw' };

test('login sends the credentials once and returns the session', async () => {
  const { fetchImpl, calls } = fakePeloton();
  assert.deepEqual(await login('me', 'secret-pw', fetchImpl), {
    sessionId: 's1',
    userId: 'u1',
  });
  assert.equal(calls.length, 1);
});

test('login refuses an empty account without calling Peloton', async () => {
  const { fetchImpl, calls } = fakePeloton();
  await assert.rejects(login('', '', fetchImpl), /required/);
  assert.equal(calls.length, 0);
});

test('a refused login fails without leaking the password', async () => {
  const { fetchImpl } = fakePeloton({ badLogin: true });
  await assert.rejects(login('me', 'secret-pw', fetchImpl), (err) => {
    assert.match(err.message, /HTTP 401/);
    assert.doesNotMatch(err.message, /secret-pw/);
    return true;
  });
});

test('summarizeWorkout converts miles to km and keeps the figures', () => {
  const summary = summarizeWorkout(WORKOUT, GRAPH);
  assert.equal(summary.durationMinutes, 30);
  assert.equal(summary.calories, 312);
  assert.equal(summary.distanceKm, 16.09);
  assert.equal(summary.avgPower, 150.6);
  assert.equal(summary.avgCadence, 82.2);
  assert.equal(summary.discipline, 'cycling');
});

test('summarizeWorkout reports null for a figure Peloton does not give', () => {
  const summary = summarizeWorkout({ ...WORKOUT, fitness_discipline: 'yoga' }, {});
  assert.equal(summary.avgPower, null);
  assert.equal(summary.calories, null);
  assert.equal(summary.distanceKm, null);
});

test('normalizeDiscipline maps unknown disciplines to other', () => {
  assert.equal(normalizeDiscipline('bike_bootcamp'), 'cardio');
  assert.equal(normalizeDiscipline('Yoga'), 'yoga');
  assert.equal(normalizeDiscipline('caesar'), 'other');
  assert.equal(normalizeDiscipline(undefined), 'other');
});

test('fetchSnapshot reads the account and its latest workout', async () => {
  const { fetchImpl } = fakePeloton();
  const snapshot = await fetchSnapshot(credentials, fetchImpl);
  assert.equal(snapshot.userId, 'u1');
  assert.equal(snapshot.totalWorkouts, 42);
  assert.equal(snapshot.inWorkout, false);
  assert.equal(snapshot.last.title, '30 min Pop Ride');
});

test('fetchSnapshot flags a workout in progress', async () => {
  const { fetchImpl } = fakePeloton({ workout: { ...WORKOUT, status: 'IN_PROGRESS' } });
  assert.equal((await fetchSnapshot(credentials, fetchImpl)).inWorkout, true);
});

test('fetchSnapshot survives an account without workout and a missing graph', async () => {
  const empty = await fetchSnapshot(credentials, fakePeloton({ workout: null }).fetchImpl);
  assert.equal(empty.last, null);
  const noGraph = await fetchSnapshot(credentials, fakePeloton({ noGraph: true }).fetchImpl);
  assert.equal(noGraph.last.avgPower, null);
  assert.equal(noGraph.last.title, '30 min Pop Ride');
});
