# Peloton

Cuenta Peloton: entrenamientos pasados y en curso, potencia, cadencia, calorías. La integración lee su cuenta de Peloton (solo lectura) y la muestra en Gladys.

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **Peloton** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor y abra su pestaña **Configuración**.

## Configuración

- **Usuario o correo** y **Contraseña** de su cuenta de Peloton. La contraseña se queda en Gladys y solo se envía a Peloton. El botón **Probar la conexión con Peloton** los comprueba.
- **Intervalo de actualización**: cada cuánto se lee Peloton, de 60 a 3600 segundos (300 por defecto).

Peloton es un servicio en la nube: no hay modo local. No tiene API pública, así que la integración usa la misma API web que el sitio de Peloton, que puede cambiar sin previo aviso.

## Uso

Abra la pestaña de descubrimiento y añada el dispositivo **Peloton**. Contiene sensores de solo lectura: entrenamiento en curso y, del último entrenamiento, la potencia media (W), la cadencia media (rpm), las calorías (kcal), la duración (min), la distancia (km), el título del último entrenamiento y su número total de entrenamientos. Una cifra que el entrenamiento no tiene (la potencia en yoga) no cambia.

## Escenas y paneles

- Disparador **Entrenamiento iniciado**: empieza un entrenamiento. Filtro por disciplina; variables: `discipline`, `title`.
- Disparador **Entrenamiento terminado**: termina un entrenamiento. Filtro por disciplina; variables: `discipline`, `title`, `duration_minutes`, `calories`, `distance_km`, `avg_power`, `avg_cadence`. Los entrenamientos que ya estaban en la cuenta al arrancar la integración no lo activan.
- Acción **Actualizar datos de Peloton**: lee la cuenta ahora. Salidas: `in_workout`, `total_workouts`, `last_calories`. Nunca activa un disparador.
- Widget **Peloton**: mosaicos de potencia y calorías, entrenamiento en curso, último entrenamiento, total y un botón de actualizar.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-peloton/issues).
