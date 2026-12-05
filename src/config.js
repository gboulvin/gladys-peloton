// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. Defaults MUST stay consistent with the manifest `default`s.
// -----------------------------------------------------------------------------

export const DEFAULT_CONFIG = {
  username: '',
  password: '',
  // Seconds between two reads of Peloton (Gladys polls once a minute at most:
  // slower intervals are applied by skipping polls, see createSync).
  poll_frequency: 300,
};

/**
 * Merge the user config with the defaults, forcing the types (a form can send
 * strings). The password is never logged.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const frequency = Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency);
  return {
    username: String(raw.username ?? DEFAULT_CONFIG.username).trim(),
    password: String(raw.password ?? DEFAULT_CONFIG.password),
    poll_frequency: Number.isFinite(frequency) ? frequency : DEFAULT_CONFIG.poll_frequency,
  };
}
