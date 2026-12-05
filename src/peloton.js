// -----------------------------------------------------------------------------
// Peloton cloud client.
//
// Peloton has no public API: this talks to the same web API as the Peloton
// website (the one the Home Assistant "peloton-sensor" integration uses), so it
// can change without notice. Only the account owner's own data is read, and
// nothing is ever written. Node provides `fetch` natively.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'peloton' });

export const API_BASE = 'https://api.onepeloton.com';
const TIMEOUT_MS = 15_000;
const KM_PER_MILE = 1.609344;

// Peloton `fitness_discipline` values, mapped to the filter options of the
// scene triggers. Anything else is reported as `other`.
export const DISCIPLINES = [
  'cycling',
  'running',
  'walking',
  'strength',
  'yoga',
  'cardio',
  'stretching',
  'meditation',
  'other',
];

export function normalizeDiscipline(raw) {
  const value = String(raw ?? '').toLowerCase();
  if (value === 'bike_bootcamp' || value === 'tread_bootcamp') {
    return 'cardio';
  }
  return DISCIPLINES.includes(value) ? value : 'other';
}

async function request(path, { method = 'GET', body, sessionId, fetchImpl }) {
  const response = await fetchImpl(`${API_BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'peloton-platform': 'web',
      ...(sessionId ? { Cookie: `peloton_session_id=${sessionId}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) {
    // Never include the request body: it holds the password.
    throw new Error(`Peloton HTTP ${response.status} on ${method} ${path.split('?')[0]}`);
  }
  return response.json();
}

/**
 * Open a session. Resolves `{ sessionId, userId }`.
 */
export async function login(username, password, fetchImpl = globalThis.fetch) {
  if (!username || !password) {
    throw new Error('Peloton username and password are required');
  }
  const body = await request('/auth/login', {
    method: 'POST',
    body: { username_or_email: username, password },
    fetchImpl,
  });
  if (!body.session_id || !body.user_id) {
    throw new Error('Peloton login answered without a session');
  }
  return { sessionId: body.session_id, userId: body.user_id };
}

function summaryValue(list, slug) {
  const entry = (list ?? []).find((item) => item.slug === slug);
  return entry && Number.isFinite(entry.value) ? entry : undefined;
}

function metricOf(metrics, slug) {
  return (metrics ?? []).find((item) => item.slug === slug);
}

/**
 * Turn a workout and its performance graph into the numbers the integration
 * publishes. A value Peloton does not report (a yoga class has no power) is
 * `null`, never 0.
 */
export function summarizeWorkout(workout, graph = {}) {
  const startedAt = workout.start_time ?? workout.created_at;
  const endedAt = workout.end_time;
  const distance = summaryValue(graph.summaries, 'distance');
  const calories = summaryValue(graph.summaries, 'calories');
  const power = metricOf(graph.metrics, 'output');
  const cadence = metricOf(graph.metrics, 'cadence');
  const number = (value) => (Number.isFinite(value) ? value : null);
  return {
    id: workout.id,
    title: workout.ride?.title ?? workout.name ?? '',
    discipline: normalizeDiscipline(workout.fitness_discipline),
    startedAt: number(startedAt),
    durationMinutes:
      Number.isFinite(startedAt) && Number.isFinite(endedAt)
        ? Math.round((endedAt - startedAt) / 60)
        : number(workout.ride?.duration ? workout.ride.duration / 60 : undefined),
    calories: calories ? Math.round(calories.value) : null,
    distanceKm: distance
      ? Math.round(distance.value * (distance.display_unit === 'mi' ? KM_PER_MILE : 1) * 100) / 100
      : null,
    avgPower: number(power?.average_value),
    maxPower: number(power?.max_value),
    avgCadence: number(cadence?.average_value),
  };
}

/**
 * Read the account: its id, its workout count, whether a workout is running
 * and the figures of the latest workout.
 * @returns {Promise<{ userId: string, totalWorkouts: number, inWorkout: boolean, last: object | null }>}
 */
export async function fetchSnapshot({ username, password }, fetchImpl = globalThis.fetch) {
  const { sessionId, userId } = await login(username, password, fetchImpl);
  const call = (path) => request(path, { sessionId, fetchImpl });
  const user = await call(`/api/user/${userId}`);
  const list = await call(
    `/api/user/${userId}/workouts?joins=ride&limit=1&page=0&sort_by=-created`,
  );
  const workout = list.data?.[0];
  let last = null;
  if (workout) {
    let graph = {};
    try {
      graph = await call(`/api/workout/${workout.id}/performance_graph?every_n=3600`);
    } catch (err) {
      // The figures are a bonus: keep the workout itself.
      logger.warn(`Performance graph unavailable: ${err.message}`);
    }
    last = summarizeWorkout(workout, graph);
  }
  return {
    userId,
    totalWorkouts: Number.isFinite(user.total_workouts) ? user.total_workouts : 0,
    inWorkout: workout?.status === 'IN_PROGRESS',
    last,
  };
}
