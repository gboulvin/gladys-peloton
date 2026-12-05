// -----------------------------------------------------------------------------
// Scene actions: operations a scene author places in a scene, declared in the
// manifest `scene_actions` and handled here by the same `key`.
//
// Scene TRIGGERS are fired by the sync (src/devices/index.js).
// A scene action is never a condition and never fires a trigger itself.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Read Peloton now, publish the states, and hand the figures to the scene.
  async refresh_workouts(gladys, { config, sync }) {
    logger.info('Scene action refresh_workouts');
    // No events: a trigger fired from an action could loop through a scene.
    const snapshot = await sync.refresh(gladys, config, { events: false });
    const outputs = {
      in_workout: snapshot.inWorkout,
      total_workouts: snapshot.totalWorkouts,
    };
    if (snapshot.last?.calories !== null && snapshot.last?.calories !== undefined) {
      outputs.last_calories = snapshot.last.calories;
    }
    return outputs;
  },
};
