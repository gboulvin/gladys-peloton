# Peloton

Peloton-Konto: vergangene und laufende Trainings, Leistung, Trittfrequenz, Kalorien. Die Integration liest Ihr Peloton-Konto (nur lesend) und zeigt es in Gladys an.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **Peloton** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist, und öffnen Sie dann den Tab **Konfiguration**.

## Konfiguration

- **Benutzername oder E-Mail** und **Passwort** Ihres Peloton-Kontos. Das Passwort bleibt in Gladys und wird nur an Peloton gesendet. Mit **Peloton-Verbindung testen** prüfen Sie beides.
- **Aktualisierungsintervall**: wie oft Peloton gelesen wird, 60 bis 3600 Sekunden (standardmäßig 300).

Peloton ist ein Cloud-Dienst: es gibt keinen lokalen Modus. Es gibt keine öffentliche API, daher nutzt die Integration dieselbe Web-API wie die Peloton-Website, die sich ohne Vorankündigung ändern kann.

## Verwendung

Öffnen Sie den Tab zur Geräteerkennung und fügen Sie das Gerät **Peloton** hinzu. Es enthält Sensoren (nur lesend): laufendes Training und für das letzte Training die durchschnittliche Leistung (W), die durchschnittliche Trittfrequenz (U/min), Kalorien (kcal), Dauer (Min.), Distanz (km), den Titel des letzten Trainings und die Gesamtzahl Ihrer Trainings. Ein Wert, den das Training nicht hat (Leistung bei Yoga), bleibt unverändert.

## Szenen und Dashboards

- Auslöser **Training gestartet**: ein Training beginnt. Filter nach Disziplin; Variablen: `discipline`, `title`.
- Auslöser **Training beendet**: ein Training endet. Filter nach Disziplin; Variablen: `discipline`, `title`, `duration_minutes`, `calories`, `distance_km`, `avg_power`, `avg_cadence`. Trainings, die beim Start der Integration schon im Konto sind, lösen ihn nicht aus.
- Aktion **Peloton-Daten aktualisieren**: liest das Konto jetzt. Ausgaben: `in_workout`, `total_workouts`, `last_calories`. Sie löst nie einen Auslöser aus.
- Widget **Peloton**: Kacheln für Leistung und Kalorien, laufendes Training, letztes Training, Gesamtzahl und eine Aktualisieren-Taste.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder öffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-peloton/issues).
