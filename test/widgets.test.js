import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { createSync } from '../src/devices/index.js';
import { buildDevice } from '../src/devices/account.js';
import { PELOTON_STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';
import { fakePeloton } from './helpers.js';

const config = normalizeConfig({ username: 'me', password: 'pw' });
const widget = WIDGETS[PELOTON_STATUS_WIDGET];
const get = (gladys, sync) =>
  widget.get(gladys, { settings: {}, language: 'en', units: 'metric', config, sync });

async function readySync(gladys) {
  const sync = createSync({ fetchImpl: fakePeloton().fetchImpl });
  await sync.refresh(gladys, config);
  return sync;
}

test('the widget content is rendered exactly as sent', async () => {
  const gladys = createFakeGladys();
  assert.deepEqual(validateWidgetContent(await get(gladys, await readySync(gladys))), []);
});

test('before the first read the widget asks for the account, validly', async () => {
  const content = await get(createFakeGladys(), createSync());
  assert.deepEqual(validateWidgetContent(content), []);
  assert.equal(content.components[0].type, 'text');
});

test('the live tiles reference features the integration publishes', async () => {
  const gladys = createFakeGladys();
  const featureIds = new Set(buildDevice(gladys, 'u1').features.map((f) => f.external_id));
  const tiles = (await get(gladys, await readySync(gladys))).components.filter(
    (c) => c.device_feature,
  );
  assert.ok(tiles.length > 0);
  for (const tile of tiles) {
    assert.ok(featureIds.has(tile.device_feature), `unknown feature ${tile.device_feature}`);
  }
});

test('the refresh button is handled and answers a short toast in four languages', async () => {
  const gladys = createFakeGladys();
  const sync = await readySync(gladys);
  const buttons = (await get(gladys, sync)).components.filter((c) => c.type === 'button');
  assert.ok(buttons.length > 0);
  for (const { action } of buttons) {
    const toast = await widget.action(gladys, { actionKey: action.key, params: {}, config, sync });
    for (const lang of ['en', 'fr', 'de', 'es']) {
      assert.ok(toast[lang] && toast[lang].length <= 200, lang);
    }
  }
});

test('an unknown widget action fails, so the user sees the error', async () => {
  await assert.rejects(
    widget.action(createFakeGladys(), {
      actionKey: 'nope',
      params: {},
      config,
      sync: createSync(),
    }),
    /Unknown widget action/,
  );
});

test('refreshWidgets nudges every widget', () => {
  const fresh = createFakeGladys();
  refreshWidgets(fresh);
  assert.deepEqual(fresh.fake.widgetRefreshes, Object.keys(WIDGETS));
});
