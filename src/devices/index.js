// -----------------------------------------------------------------------------
// Account sync: reads Peloton, publishes the states and fires the scene
// triggers. One instance per process (index.js); tests create their own.
// -----------------------------------------------------------------------------

import { createLogger, DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { fetchSnapshot } from '../peloton.js';
import { buildDevice, buildStates, DEVICE_TYPE } from './account.js';

const logger = createLogger({ name: 'peloton-sync' });

export const WORKOUT_STARTED_TRIGGER = 'workout_started';
export const WORKOUT_COMPLETED_TRIGGER = 'workout_completed';

// Every scene trigger key the code fires: each one must be declared in the
// manifest `scene_triggers`, or the core answers 404 (see the tests).
export const SCENE_TRIGGER_KEYS = [WORKOUT_STARTED_TRIGGER, WORKOUT_COMPLETED_TRIGGER];

const hasCredentials = (config) => Boolean(config.username && config.password);

export function createSync({ fetchImpl } = {}) {
  let snapshot = null;
  // Last workout seen: a completed workout is announced once, and never at
  // the first read (the history that was already there is not news).
  let seenWorkoutId = null;
  let wasInWorkout = null;
  let lastReadAt = null;

  const read = (config) => fetchSnapshot(config, fetchImpl);

  async function fireEvents(gladys, next) {
    if (next.inWorkout && wasInWorkout === false) {
      // `discipline` is a filter of the trigger, so it must be set.
      await gladys.publishSceneEvent(WORKOUT_STARTED_TRIGGER, {
        discipline: next.last?.discipline ?? 'other',
        title: next.last?.title ?? '',
      });
    }
    const { last } = next;
    if (last && !next.inWorkout && seenWorkoutId !== null && last.id !== seenWorkoutId) {
      await gladys.publishSceneEvent(WORKOUT_COMPLETED_TRIGGER, {
        discipline: last.discipline,
        title: last.title,
        duration_minutes: last.durationMinutes,
        calories: last.calories,
        distance_km: last.distanceKm,
        avg_power: last.avgPower === null ? null : Math.round(last.avgPower),
        avg_cadence: last.avgCadence === null ? null : Math.round(last.avgCadence),
      });
    }
  }

  return {
    /** Last snapshot read, `null` before the first successful read. */
    get snapshot() {
      return snapshot;
    },

    /**
     * Log in and build the discovery payload. Empty without credentials, so
     * Gladys shows nothing instead of failing.
     */
    async discover(gladys, config) {
      if (!hasCredentials(config)) {
        return [];
      }
      snapshot = await read(config);
      return [buildDevice(gladys, snapshot.userId)];
    },

    /**
     * Read Peloton and publish. `events: false` for a refresh the user asked
     * for in a scene: firing a trigger from an action could loop.
     * Resolves the snapshot.
     */
    async refresh(gladys, config, { events = true } = {}) {
      if (!hasCredentials(config)) {
        throw new Error('Peloton username and password are not configured');
      }
      const next = await read(config);
      await gladys.publishStates(buildStates(gladys, next.userId, next));
      if (events) {
        await fireEvents(gladys, next);
      }
      wasInWorkout = next.inWorkout;
      if (next.last && !next.inWorkout) {
        seenWorkoutId = next.last.id;
      } else {
        // First read with no workout, or during one: the history is "seen"
        // (empty marker), and the workout in progress counts when it ends.
        seenWorkoutId ??= '';
      }
      lastReadAt = Date.now();
      snapshot = next;
      logger.debug('Peloton refreshed');
      return next;
    },

    /**
     * Device poll. Gladys polls once a minute at most: the slower interval the
     * user chose (`poll_frequency`) is applied by skipping the polls between.
     * Resolves `false` when skipped. A failed read is retried at the next poll.
     */
    async poll(gladys, device, config) {
      const own = snapshot && gladys.externalIds(DEVICE_TYPE, String(snapshot.userId)).device;
      if (device.external_id !== own) {
        return false;
      }
      const tolerance = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;
      if (
        lastReadAt !== null &&
        Date.now() - lastReadAt < config.poll_frequency * 1000 - tolerance
      ) {
        return false;
      }
      await this.refresh(gladys, config);
      return true;
    },
  };
}
