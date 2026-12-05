import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig keeps user values and trims the username', () => {
  const config = normalizeConfig({ username: '  me@example.com ', password: 'pw' });
  assert.equal(config.username, 'me@example.com');
  assert.equal(config.password, 'pw');
});

test('normalizeConfig coerces the refresh interval and ignores garbage', () => {
  assert.equal(normalizeConfig({ poll_frequency: '600' }).poll_frequency, 600);
  assert.equal(normalizeConfig({ poll_frequency: 'abc' }).poll_frequency, 300);
});
