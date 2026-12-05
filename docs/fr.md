# Peloton

Compte Peloton : séances passées et en cours, puissance, cadence, calories. L'intégration lit votre compte Peloton (lecture seule) et l'affiche dans Gladys.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis la boutique des intégrations externes.
2. Cherchez **Peloton** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur, puis ouvrez son onglet **Configuration**.

## Configuration

- **Identifiant ou e-mail** et **Mot de passe** de votre compte Peloton. Le mot de passe reste dans Gladys et n'est envoyé qu'à Peloton. Le bouton **Tester la connexion Peloton** les vérifie.
- **Intervalle de rafraîchissement** : fréquence de lecture de Peloton, de 60 à 3600 secondes (300 par défaut).

Peloton est un service cloud : il n'y a pas de mode local. Il n'a pas d'API publique, l'intégration utilise donc la même API web que le site Peloton, qui peut changer sans préavis.

## Utilisation

Ouvrez l'onglet de découverte et ajoutez l'appareil **Peloton**. Il porte des capteurs en lecture seule : séance en cours et, pour la dernière séance, la puissance moyenne (W), la cadence moyenne (tr/min), les calories (kcal), la durée (min), la distance (km), le titre de la dernière séance et votre nombre total de séances. Un chiffre que la séance n'a pas (la puissance d'un cours de yoga) reste inchangé.

## Scènes et tableaux de bord

- Déclencheur **Séance démarrée** : une séance commence. Filtre par discipline ; variables : `discipline`, `title`.
- Déclencheur **Séance terminée** : une séance se termine. Filtre par discipline ; variables : `discipline`, `title`, `duration_minutes`, `calories`, `distance_km`, `avg_power`, `avg_cadence`. Les séances déjà présentes au démarrage de l'intégration ne le déclenchent pas.
- Action **Actualiser les données Peloton** : lit le compte maintenant. Sorties : `in_workout`, `total_workouts`, `last_calories`. Elle ne déclenche jamais de déclencheur.
- Widget **Peloton** : tuiles puissance et calories, séance en cours, dernière séance, total et bouton d'actualisation.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-peloton/issues).
