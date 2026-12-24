# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.2.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

### Fixed

- An error of Gladys right after the connection (restart, too many requests) no longer stops the integration.

## [1.2.0] - 2026-12-05

## [1.1.0] - 2026-12-05

### Added

- Peloton account device (cloud): workout in progress, average power, cadence, calories, duration and distance of the last workout, last workout title, total workouts.
- Scene triggers `workout_started` and `workout_completed`, scene action `refresh_workouts`, dashboard widget `peloton_status`.
- Account settings (username, password, refresh interval) and a "Test the Peloton connection" action.
- Real descriptions and texts in English, French, German and Spanish, and a cover image.

### Changed

- Checked `@gladysassistant/integration-sdk`: 0.16.1 is already the latest version.

### Removed

- The template demo devices, weather example and their manifest entries, tests and docs.

[Unreleased]: https://github.com/gboulvin/gladys-peloton/compare/v1.2.1...HEAD
[1.2.1]: https://github.com/gboulvin/gladys-peloton/compare/v1.2.0...v1.2.1
[1.2.0]: https://github.com/gboulvin/gladys-peloton/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/gboulvin/gladys-peloton/releases/tag/v1.1.0
