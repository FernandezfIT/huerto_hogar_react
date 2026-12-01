# HuertoHogar — EV3 FullStack II

> **Estado actual:** carrito propio API/BD/V5/UI implementado por reasignación expresa a Felipe, verificado en App→Vite/proxy→Spring/MySQLtest/Edge. **383 frontend y 108 backend aprobados**, build375/lint correctos. [Resultados y límites](docs/EV3/CARRITO-RESULTADOS.md), [manual/captura](docs/EV3/MANUAL-CARRITO.md). Rama `integration/ev3-c-local`, base a8c9ad40: carrito resguardado en este commit local autorizado, sin push (consultar `git log -1`). Recursos temporales cerrados; no cierre colectivo EV3.

Base React existente + backend Spring/MySQL. **Corte C4 del01/12/2026:** clientesauth/órdenes ycontratos deentrega listos, conVite/proxy/Edge reales sobrecatálogo/auth/órdenesDEMO/Swagger. **78 controles backend aprobados**; frontend327aprobadas/6fallidas/333. App/AuthProvider/carrito siguen pendientesB; no es cierreEV3.

- [Contrato vigente y reparto A/B/C](docs/EV3/CONTRATOS.md). Felipe asume C.
- [Arranque vigente y secretos privados](docs/EV3/ARRANQUE-C2.md), con Compose/requisitos deC1.
- [Resultados C4](docs/EV3/C4-RESULTADOS.md), [interfaces paraA/B](docs/EV3/ENTREGA-C4.md) y [aporte documental](docs/EV3/APORTE-ERS-INTEGRACION-C4.md). MySQLtest/Vite/Spring/Edge temporales cerrados; volumen conservado. C1/C0/C2/C3 históricos.
- [Índice EV3](docs/EV3/README.md).

La suite completa y el gate de App real verificaron también CRUD/recarga/ownership/concurrencia del carrito. El corte C4 anterior se conserva como histórico, no como pendiente actual. V1–V5 aplicadas en MySQLtest son inmutables; datos/secretos/volumen conservados. Build/jsdom solos no acreditan HTTP/BD. Pendientes revisión de equipo, documentos finales e instalación por otro integrante. No servicios o Git automáticos. Plazo docente por confirmar;25/11 es histórico.

## Antecedentes del frontend EV2

Los apartados siguientes describen la base anterior, no requisitos o funciones nuevas de EV3.

Proyecto frontend para la Evaluación Parcial 2 de Desarrollo FullStack II.

El objetivo es migrar el ecommerce anterior de Huerto Hogar a una aplicación React con Vite, Bootstrap, componentes reutilizables, navegación, estado, datos simulados y pruebas unitarias.

## Stack

- React
- Vite
- Bootstrap / React-Bootstrap
- Vitest
- React Testing Library
- jsdom

> Nota académica: la rúbrica menciona Jasmine/Karma, pero el docente recomendó usar Vitest. El equipo trabajará con Vitest y documentará esta decisión en el informe de testing.

## Instalación

```bash
npm install
```

## Ejecutar en desarrollo

```bash
npm run dev
```

## Ejecutar pruebas

Modo interactivo/watch:

```bash
npm run test
```

Ejecución única recomendada antes de mergear:

```bash
npm run test -- --run
```

## Build de producción

```bash
npm run build
```

## Estructura actual

```txt
src/
  components/       Componentes reutilizables: tarjetas, navbar, resumen de carrito
  context/          Contexto y provider del carrito
  data/             Datos simulados de productos
  hooks/            Hooks propios, como useCart
  layouts/          Layout principal con navbar, contenido y footer
  pages/            Vistas de catálogo, carrito, checkout y páginas públicas
  test/             Configuración global de pruebas
  utils/            Funciones puras: cálculos, validaciones, storage y checkout
  App.jsx           Enrutamiento principal con React Router
  main.jsx          Punto de montaje de React

docs/
  PLAN_EV2.md              Plan general de la evaluación
  BRANCH_WORKFLOW.md       Flujo de ramas y trabajo colaborativo
  TESTING.md               Manual de pruebas con Vitest
  TEAM_TODO.md             Reparto de trabajo por ramas
  COVERAGE.md              Documento de cobertura de testing
  ERS_V2.md                Especificación de requisitos actualizada
  PRESENTATION_CHECKLIST.md Checklist para presentación y defensa
```

## Flujo de trabajo del equipo

1. No trabajar directo sobre `main`.
2. Crear una rama `develop` para integración.
3. Crear ramas `feature/...` desde `develop`.
4. Antes de pedir merge:
   - correr `npm run test -- --run`;
   - correr `npm run build`;
   - revisar que el código esté comentado de forma clara cuando sea necesario.
5. Integrar mediante Pull Request.

Ver detalles en [`docs/BRANCH_WORKFLOW.md`](docs/BRANCH_WORKFLOW.md).

## Documentos importantes

- [`docs/PLAN_EV2.md`](docs/PLAN_EV2.md)
- [`docs/TEAM_TODO.md`](docs/TEAM_TODO.md)
- [`docs/TESTING.md`](docs/TESTING.md)
- [`docs/BRANCH_WORKFLOW.md`](docs/BRANCH_WORKFLOW.md)
