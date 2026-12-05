// Fake Peloton API for the tests: no network. Not a test file (no test inside).

export const WORKOUT = {
  id: 'w1',
  status: 'COMPLETE',
  fitness_discipline: 'cycling',
  start_time: 1_700_000_000,
  end_time: 1_700_001_800,
  ride: { title: '30 min Pop Ride', duration: 1800 },
};

export const GRAPH = {
  summaries: [
    { slug: 'distance', value: 10, display_unit: 'mi' },
    { slug: 'calories', value: 312.4 },
  ],
  metrics: [
    { slug: 'output', average_value: 150.6, max_value: 310 },
    { slug: 'cadence', average_value: 82.2, max_value: 105 },
  ],
};

/**
 * Build a fetch that answers like Peloton. `state` can change between reads.
 */
export function fakePeloton(state = {}) {
  const calls = [];
  const fetchImpl = async (url, init = {}) => {
    const path = new URL(url).pathname;
    calls.push({ path, method: init.method ?? 'GET', body: init.body });
    const json = (body, status = 200) => ({ ok: status < 400, status, json: async () => body });
    if (path === '/auth/login') {
      return state.badLogin ? json({}, 401) : json({ session_id: 's1', user_id: 'u1' });
    }
    if (path === '/api/user/u1') {
      return json({ total_workouts: state.total ?? 42 });
    }
    if (path === '/api/user/u1/workouts') {
      return json({ data: state.workout === null ? [] : [state.workout ?? WORKOUT] });
    }
    if (path.endsWith('/performance_graph')) {
      return state.noGraph ? json({}, 500) : json(GRAPH);
    }
    return json({}, 404);
  };
  return { fetchImpl, calls };
}
