// -----------------------------------------------------------------------------
// Dashboard widgets: declarative contents the core renders itself, declared in
// the manifest `widgets` and registered by index.js.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { FEATURE, featureExternalId } from './devices/account.js';

const logger = createLogger({ name: 'widgets' });

export const PELOTON_STATUS_WIDGET = 'peloton_status';
const ACTIONS = { REFRESH: 'refresh' };

const NO_ACCOUNT = {
  en: 'Enter your Peloton account in the integration settings.',
  fr: "Renseignez votre compte Peloton dans les réglages de l'intégration.",
  de: 'Geben Sie Ihr Peloton-Konto in den Einstellungen der Integration ein.',
  es: 'Introduzca su cuenta de Peloton en los ajustes de la integración.',
};

export const WIDGETS = {
  [PELOTON_STATUS_WIDGET]: {
    async get(gladys, { sync }) {
      logger.debug(`onWidgetGet <- ${PELOTON_STATUS_WIDGET}`);
      const snapshot = sync.snapshot;
      if (!snapshot) {
        return { ttl_seconds: 60, components: [{ type: 'text', text: NO_ACCOUNT }] };
      }
      const feature = (key) => featureExternalId(gladys, snapshot.userId, key);
      const { last } = snapshot;
      return {
        // The nudge after every read (refreshWidgets) is the main refresh.
        ttl_seconds: 300,
        components: [
          // Live tiles follow the published states by themselves.
          {
            type: 'value',
            label: {
              en: 'Average power',
              fr: 'Puissance moyenne',
              de: 'Ø Leistung',
              es: 'Potencia media',
            },
            icon: 'zap',
            device_feature: feature(FEATURE.POWER),
          },
          {
            type: 'value',
            label: { en: 'Calories', fr: 'Calories', de: 'Kalorien', es: 'Calorías' },
            icon: 'flame',
            device_feature: feature(FEATURE.CALORIES),
          },
          {
            type: 'status',
            items: [
              {
                label: { en: 'Workout', fr: 'Séance', de: 'Training', es: 'Entrenamiento' },
                icon: 'activity',
                value: snapshot.inWorkout
                  ? { en: 'In progress', fr: 'En cours', de: 'Läuft', es: 'En curso' }
                  : { en: 'None', fr: 'Aucune', de: 'Keines', es: 'Ninguno' },
                color: snapshot.inWorkout ? WIDGET_COLORS.SUCCESS : WIDGET_COLORS.NEUTRAL,
              },
              {
                label: {
                  en: 'Last workout',
                  fr: 'Dernière séance',
                  de: 'Letztes Training',
                  es: 'Último entrenamiento',
                },
                icon: 'calendar',
                value: last?.title || '-',
                color: WIDGET_COLORS.NEUTRAL,
              },
              {
                label: {
                  en: 'Total workouts',
                  fr: 'Séances au total',
                  de: 'Trainings gesamt',
                  es: 'Entrenamientos totales',
                },
                icon: 'hash',
                value: snapshot.totalWorkouts,
                color: WIDGET_COLORS.INFO,
              },
            ],
          },
          {
            type: 'button',
            label: { en: 'Refresh', fr: 'Actualiser', de: 'Aktualisieren', es: 'Actualizar' },
            icon: 'refresh-cw',
            style: 'secondary',
            action: { key: ACTIONS.REFRESH, params: {} },
          },
        ],
      };
    },

    // Resolve a toast of 200 characters at most; throwing shows the error.
    async action(gladys, { actionKey, config, sync }) {
      logger.info(`onWidgetAction <- ${PELOTON_STATUS_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.REFRESH) {
        // No events: the user asked for a refresh, not for a notification.
        await sync.refresh(gladys, config, { events: false });
        return {
          en: 'Peloton data refreshed.',
          fr: 'Données Peloton actualisées.',
          de: 'Peloton-Daten aktualisiert.',
          es: 'Datos de Peloton actualizados.',
        };
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/**
 * Ask the core to re-pull every widget now instead of waiting for the TTL
 * (fire-and-forget, rate-limited core-side, dropped while disconnected).
 */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
