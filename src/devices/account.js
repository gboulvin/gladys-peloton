// -----------------------------------------------------------------------------
// Device type: PELOTON ACCOUNT.
// One read-only device per Peloton account, keyed by the user id Peloton gives
// the account (never the username, which can change).
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';

export const DEVICE_TYPE = 'peloton-account';

// Feature keys, kept in one place so discovery and publication always agree.
export const FEATURE = {
  IN_WORKOUT: 'in-workout',
  POWER: 'power',
  CADENCE: 'cadence',
  CALORIES: 'calories',
  DURATION: 'duration',
  DISTANCE: 'distance',
  TOTAL_WORKOUTS: 'total-workouts',
  LAST_WORKOUT: 'last-workout',
};

const sensor = (ids, key, name, category, type, extra = {}) => ({
  name,
  external_id: ids.feature(key),
  category,
  type,
  min: 0,
  max: 0,
  read_only: true,
  has_feedback: false,
  keep_history: true,
  ...extra,
});

export function featureExternalId(gladys, userId, key) {
  return gladys.externalIds(DEVICE_TYPE, String(userId)).feature(key);
}

export function buildDevice(gladys, userId) {
  const ids = gladys.externalIds(DEVICE_TYPE, String(userId));
  const { UNKNOWN, ENERGY_SENSOR, SPEED_SENSOR, DURATION, SWITCH, TEXT } =
    DEVICE_FEATURE_CATEGORIES;
  const TYPES = DEVICE_FEATURE_TYPES;
  return {
    name: 'Peloton',
    external_id: ids.device,
    should_poll: true,
    poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
    features: [
      sensor(ids, FEATURE.IN_WORKOUT, 'Workout in progress', SWITCH, TYPES.SWITCH.BINARY, {
        max: 1,
      }),
      sensor(
        ids,
        FEATURE.POWER,
        'Average power (last workout)',
        ENERGY_SENSOR,
        TYPES.ENERGY_SENSOR.POWER,
        {
          unit: DEVICE_FEATURE_UNITS.WATT,
          max: 2000,
        },
      ),
      sensor(
        ids,
        FEATURE.CADENCE,
        'Average cadence in rpm (last workout)',
        SPEED_SENSOR,
        TYPES.SPEED_SENSOR.INTEGER,
        {
          max: 300,
        },
      ),
      sensor(
        ids,
        FEATURE.CALORIES,
        'Calories in kcal (last workout)',
        UNKNOWN,
        TYPES.UNKNOWN.UNKNOWN,
        {
          max: 5000,
        },
      ),
      sensor(ids, FEATURE.DURATION, 'Duration (last workout)', DURATION, TYPES.DURATION.INTEGER, {
        unit: DEVICE_FEATURE_UNITS.MINUTES,
        max: 600,
      }),
      sensor(ids, FEATURE.DISTANCE, 'Distance (last workout)', UNKNOWN, TYPES.UNKNOWN.UNKNOWN, {
        unit: DEVICE_FEATURE_UNITS.KM,
        max: 500,
      }),
      sensor(ids, FEATURE.TOTAL_WORKOUTS, 'Total workouts', UNKNOWN, TYPES.UNKNOWN.UNKNOWN, {
        max: 100000,
      }),
      sensor(ids, FEATURE.LAST_WORKOUT, 'Last workout', TEXT, TYPES.TEXT.TEXT, {
        keep_history: false,
      }),
    ],
  };
}

/**
 * The states to publish for a snapshot. A figure the last workout does not
 * have is left out, so the previous value is not overwritten by a fake 0.
 */
export function buildStates(gladys, userId, snapshot) {
  const id = (key) => featureExternalId(gladys, userId, key);
  const states = [
    { device_feature_external_id: id(FEATURE.IN_WORKOUT), state: snapshot.inWorkout ? 1 : 0 },
    { device_feature_external_id: id(FEATURE.TOTAL_WORKOUTS), state: snapshot.totalWorkouts },
  ];
  const { last } = snapshot;
  if (last) {
    const figures = [
      [FEATURE.POWER, last.avgPower === null ? null : Math.round(last.avgPower)],
      [FEATURE.CADENCE, last.avgCadence === null ? null : Math.round(last.avgCadence)],
      [FEATURE.CALORIES, last.calories],
      [FEATURE.DURATION, last.durationMinutes],
      [FEATURE.DISTANCE, last.distanceKm],
    ];
    for (const [key, state] of figures) {
      if (state !== null) {
        states.push({ device_feature_external_id: id(key), state });
      }
    }
    states.push({
      device_feature_external_id: id(FEATURE.LAST_WORKOUT),
      text: `${last.title} (${last.discipline})`.slice(0, 255),
    });
  }
  return states;
}
