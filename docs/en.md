# Peloton

Peloton account: past and current workouts, power, cadence, calories. The integration reads your Peloton account (read-only) and shows it in Gladys.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Peloton** and click **Install**.
3. Wait for the container to start, then open its **Configuration** tab.

## Configuration

- **Username or email** and **Password** of your Peloton account. The password stays in Gladys and is only sent to Peloton. Use **Test the Peloton connection** to check them.
- **Refresh interval**: how often Peloton is read, 60 to 3600 seconds (300 by default).

Peloton is a cloud service: there is no local mode. It has no public API, so the integration uses the same web API as the Peloton site, which can change without notice.

## Usage

Open the discovery tab and add the **Peloton** device. It holds read-only sensors: workout in progress, and for the last workout the average power (W), average cadence (rpm), calories (kcal), duration (min), distance (km), the last workout title and your total number of workouts. A figure the workout does not have (power in a yoga class) is left unchanged.

## Scenes and dashboards

- Trigger **Workout started**: a workout begins. Filter by discipline; variables: `discipline`, `title`.
- Trigger **Workout completed**: a workout ends. Filter by discipline; variables: `discipline`, `title`, `duration_minutes`, `calories`, `distance_km`, `avg_power`, `avg_cadence`. Workouts already on the account when the integration starts do not fire it.
- Action **Refresh Peloton data**: reads the account now. Outputs: `in_workout`, `total_workouts`, `last_calories`. It never fires a trigger.
- Widget **Peloton**: power and calories tiles, workout in progress, last workout, total, and a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-peloton/issues).
