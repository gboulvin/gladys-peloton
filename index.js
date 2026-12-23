// -----------------------------------------------------------------------------
// Entry point of the Gladys external integration: SDK wiring only. The logic
// lives in src/. Handlers are registered BEFORE connect().
//
// The SDK reads GLADYS_HOST_API_URL, GLADYS_INTEGRATION_TOKEN and
// GLADYS_INTEGRATION_SELECTOR from the container environment by itself.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { normalizeConfig } from './src/config.js';
import { createSync } from './src/devices/index.js';
import { fetchSnapshot } from './src/peloton.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';
import { createConnectedListener } from './src/lifecycle.js';

const gladys = new GladysIntegration();
const sync = createSync();

// Current configuration (hot-reloaded via onConfigUpdated).
let config = normalizeConfig();

async function publishDevices() {
  await gladys.publishDiscoveredDevices(await sync.discover(gladys, config));
}

// --- Discovery: Gladys asks for the list of devices --------------------------
gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> publishing discovered devices');
  await publishDevices();
});

// --- Polling: Gladys polls the device once a minute, the sync paces itself ---
gladys.onPoll(async (device) => {
  if (!(await sync.poll(gladys, device, config))) {
    logger.debug(`onPoll skipped for ${device.external_id}`);
  }
  refreshWidgets(gladys);
});

// --- Manifest action: "Test the connection" button ---------------------------
gladys.onAction('test_connection', async () => {
  const snapshot = await fetchSnapshot(config);
  return {
    en: `Peloton connection OK: ${snapshot.totalWorkouts} workouts on the account.`,
    fr: `Connexion à Peloton OK : ${snapshot.totalWorkouts} séances sur le compte.`,
    de: `Verbindung zu Peloton OK: ${snapshot.totalWorkouts} Trainings im Konto.`,
    es: `Conexión con Peloton correcta: ${snapshot.totalWorkouts} entrenamientos en la cuenta.`,
  };
});

// --- Scene actions -----------------------------------------------------------
for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(actionKey, () => handler(gladys, { config, sync }));
}

// --- Dashboard widgets -------------------------------------------------------
for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(widgetKey, (request) => widget.get(gladys, { ...request, config, sync }));
  gladys.onWidgetAction(widgetKey, async (actionKey, params, { settings }) => {
    const toast = await widget.action(gladys, { actionKey, params, settings, config, sync });
    refreshWidgets(gladys);
    return toast;
  });
}

// --- Configuration updated by the user ---------------------------------------
gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  config = normalizeConfig(newConfig);
  await initialize();
});

async function initialize() {
  try {
    await publishDevices();
    if (config.username && config.password) {
      await sync.refresh(gladys, config, { events: false });
    }
    refreshWidgets(gladys);
    await gladys.setConnectionStatus(true);
  } catch (err) {
    // The message carries no credential (see src/peloton.js).
    logger.error(`Peloton initialization failed: ${err.message}`);
    await gladys
      .setConnectionStatus(false, {
        en: 'Peloton login failed, check your account in the settings.',
        fr: 'Connexion à Peloton impossible, vérifiez votre compte dans les réglages.',
        de: 'Peloton-Anmeldung fehlgeschlagen, prüfen Sie Ihr Konto in den Einstellungen.',
        es: 'No se pudo iniciar sesión en Peloton, revise su cuenta en los ajustes.',
      })
      .catch(() => {});
  }
}

// --- Connection lifecycle ----------------------------------------------------
gladys.on(
  'connected',
  createConnectedListener(gladys, {
    configure: (newConfig) => {
      config = normalizeConfig(newConfig);
    },
    start: initialize,
  }),
);

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
});

logger.info('Starting the Peloton integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
