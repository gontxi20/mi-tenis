# Mi Tenis

App web instalable en iPhone (Safari → Compartir → Añadir a pantalla de inicio) para seguir mis partidos, torneos, ranking, estadísticas y head to head.

- `data/federado.json`: torneos y ranking de la RFET. Los torneos antiguos vienen del Excel (`python3 scripts/importar_excel.py TENIS.xlsx`).
- `data/otros.json`: KTK (revisión diaria, `scripts/ktk.mjs`) y demás competiciones.
- `.github/workflows/revision-diaria.yml`: revisión automática cada mañana. Necesita los secretos `KTK_USER`, `KTK_PASS` y `RFET_ID_JUGADOR` (y, opcionalmente, `ISQUAD_USER` e `ISQUAD_PASS` para ver los torneos en los que estás inscrito) (Settings → Secrets and variables → Actions).
- Los partidos añadidos a mano con el botón `+` se guardan en el propio móvil; se pueden exportar e importar.

Las credenciales de RFET y KTK nunca van en el código: se guardan como secretos del repositorio.
