# Radiografía · Edición descriptiva 1.0

## Alcance autorizado

El 09-12-2026 el propietario autorizó ejecutar dos fases: adaptar la presentación de la radiografía y verificar la entrega. Audiencia: equipos que reutilizan la investigación documental. Dificultades estimadas: implementación 5/10; revisión y entrega 4/10. Es una edición adicional; no sustituye la experiencia de investigación ni su portada de cuatro etapas.

- Entrada: `/preview/descriptiva/index.html`.
- Dos accesos: Problemas documentados y Métodos y fuentes.
- Se reutilizan los siete temas, las 31 fichas y los 245 hallazgos.
- Las fichas presentan descripción, evidencia y población; el detalle se despliega a petición.
- Los vínculos entre problemas y fuentes conservan la misma evidencia del catálogo.
- La investigación de cursos permanece separada. No se agregan cruces entre investigaciones, recomendaciones, prioridades ni análisis nuevos.
- Los textos procedentes de los perfiles existentes conservan sus afirmaciones y límites. Se cambia su orden y presentación.

## Datos originales

Esta edición consume directamente los JSON originales de `analisis/` y `preview/h0/h1-data.json`; importa los perfiles, notas y selector originales. No crea otra base ni modifica cifras, poblaciones, fuentes, fechas o estados ND.

Base de implementación: `325274a1bd9c5b327e2118782981ea4cdcf9f16e`, rama main. Las investigaciones posteriores en otras ramas no se fusionan como parte de esta entrega. El corte de datos mostrado conserva noviembre de 2026; la fecha de esta adaptación no representa una actualización de evidencia.

## Navegación y reversión

Las rutas de esta edición usan parámetros del mismo HTML; permiten recargar una ficha o fuente y regresar a su problema sin depender de nuevas reglas de Vercel. Se conserva el selector Tercer sector / Fundaciones y los filtros originales. Los enlaces de retorno admiten únicamente la ruta de esta edición.

Los archivos históricos, la experiencia H0/H1/HM y `vercel.json` se mantienen intactos. La versión de producción continúa marcada por `versiones.json`. Reversión: retirar esta edición o revertir su PR; no hay migraciones de datos.

## Criterios de cierre

1. Entrada directa al mapa, dos accesos, siete temas y 31 fichas.
2. Hallazgos visibles iguales a sus registros originales; filtros y etiquetas de población coherentes.
3. Recorrido P20 → F03 → regreso a P20 y recarga del enlace.
4. P48 con alcance sectorial y P54 con ND, sin extrapolación.
5. Búsquedas sin resultados recuperables y descarga CSV de las fuentes.
6. Navegación usable en escritorio y anchos 390/320 px, sin errores de página ni recursos locales rotos.
7. Baseline de 54 comprobaciones conservado y archivos originales idénticos.

## Verificación

- `python3 scripts/validate_baseline.py`
- `node --check preview/descriptiva/app.mjs` (también los otros módulos).
- `node tests/descriptiva.e2e.cjs` con Chromium instalado.
- Workflow `Edición descriptiva QA`: pruebas del catálogo completo, recorridos, exportación y capturas; evidencia en el artefacto `descriptiva-capturas`.
- Las pruebas verifican presentación e integridad, no recertifican los estudios ni la disponibilidad de todos los sitios externos.
