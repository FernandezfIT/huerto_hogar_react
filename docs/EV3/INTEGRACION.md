# EV3 — Integración y manejo de ramas

> **Cierre interno: 25/11/2026.** Este documento define cómo integrar las rutas A/B/C sin romper `main` y cómo evitar conflictos.

## 1. Política de ramas

- `main`: base estable. **No se mergea nada directo a `main`.**
- `integration/ev3`: rama de integración compartida. Acumula A+B+C.
- `feature/*`: una por ruta/tarea. Se mergean a `integration/ev3` mediante PR pequeño.
- `docs`: solo documentación; no programar ahí.

## 2. Creación de ramas (una sola vez)

```bash
git checkout main
git pull origin main
git checkout -b integration/ev3
git push -u origin integration/ev3
```

Cada ruta crea su rama desde `main` (base estable) o desde `integration/ev3` si necesita integración temprana y el equipo lo acuerda.

## 3. Flujo de la Ruta B (`feature/carrito-interfaz`)

1. Crear desde `main`.
2. Desarrollar B1–B5 con commits granulares (ver `RUTA-B-CARRITO-INTERFAZ.md`).
3. Verificar: `npm run test -- --run`, `npm run build`, `npm run lint`, T03/T04/T05/T15.
4. Integrar A cuando libere E03/E07 (merge, no rebase si ya hay commits propios).
5. Re-verificar completo.
6. Abrir PR → `integration/ev3`.

## 4. Zonas de conflicto conocidas

| Archivo | Propietario | Riesgo de conflicto | Cómo evitarlo |
|---|---|---|---|
| `src/App.jsx` | B (editor coordinado) | A puede tocarlo para montar `CatalogProvider` | A no edita App en paralelo; B compone providers al final |
| `src/main.jsx` | B | A puede inyectar `CatalogProvider` | Coordinar; B monta la cadena completa |
| `src/pages/ProductDetailPage.jsx` | A (vista) / B (adaptador) | Cambio de firma `idDelProducto` | Mantener adaptador; coordinar renombres |
| `src/App.test.jsx` | B | A cambia expectativas de catálogo | A no asume rutas de checkout/registro que B retira |
| `package.json` / lock | C coordina | Cambios masivos de dependencias | Una sola edición acordada |
| `backend/*` | C | A crea catálogo backend | A/C coordinan migraciones V1/V2 vs V3 |

El resto de los dominios son disjuntos:
- A: catálogo, `productService`, `CatalogProvider`, `useCatalog`, vistas públicas.
- B: carrito, auth UI, `App.jsx`, `AppNavbar.jsx`, Admin.
- C: backend, seguridad, HTTP, tokenStore, authService.

## 5. Reglas para evitar problemas

1. **No reescribir ramas ajenas.**
2. **Un commit por tarea/archivo principal**; no mezclar dominios.
3. **Cada commit debe dejar tests verdes** o documentar exactamente lo que falla y por qué.
4. **No fingir integración real**: “preparado con fake” no acredita MySQL ni JWT.
5. **Congelar interfaces** antes de integrar: A debe estabilizar `getProducts`, `getCategories`, `CatalogProvider`, `useCatalog`; C debe estabilizar `authService`, `tokenStore`, `httpClient`.
6. **No editar App simultáneamente**: B es editor coordinado; A entrega exports/requisitos.

## 6. Proceso de merge a `integration/ev3`

1. PR pequeño con descripción de tareas y casos Txx cubiertos.
2. Revisar diff cruzado en archivos compartidos.
3. Resolver conflictos manualmente manteniendo:
   - composición de providers de B,
   - exports de A,
   - seguridad/HTTP de C.
4. Ejecutar verificación completa en la rama resultante.
5. Registrar evidencia: archivos modificados, comandos, resultados observados, entorno (SO, versiones, MySQL test o mocks).

## 7. Protección de `main`

- `main` permanece estable hasta el cierre.
- `integration/ev3` acumula todo el desarrollo de EV3.
- Solo al cierre (25/11), con verificación y documentación completas, se evalúa merge a `main` o entrega directa desde `integration/ev3` según acuerdo docente.

## 8. Evidencia mínima por PR

1. Tareas y casos Txx cubiertos; archivo/test o comprobación manual exacta.
2. Contrato usado, archivos modificados, dependencias Exx liberadas o pendientes.
3. Comandos ejecutados y resultado observado (no ejecutado / falló / aprobado).
4. Entorno: SO, versiones, uso de MySQL test o mocks.
5. Defectos encontrados/corregidos y límites que aún existen.

## 9. Commit sugerido (cuando estén en Build)

```bash
git checkout docs
git add docs/EV3/INTEGRACION.md
git commit -m "docs(ev3): documentar integracion, ramas y conflictos"
```