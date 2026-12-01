# HuertoHogar EV3 — alcance confirmado después de revisar la rúbrica

**30/11/2026.** Adenda a [la auditoría](AUDITORIA-HUERTOHOGAR-EV3-2026-11-30.md). Tiene precedencia sobre exclusiones incompatibles del plan esencial17/11 y `docs/EV3`18/11. Su preparación no incluyó implementación.

**Actualización posterior autorizada:** G0Git ya se ejecutó: fetch y rama `feature/ev3-c-plataforma-jwt`, merge local main+A sin conflictos, commit `6fd1c169c2b8ef58cc2a38ce8b20733f1a86e41d`. Main/develop intactos y árbol limpio;sinpush. No código nuevo deC, pruebas o servicios. Los contratosactualizados siguen aquí enFelipeLearn, no se publicaron/copiaronaún enelrepo.

## 1. Decisiones confirmadas por Felipe

Después de conocer las diferencias con la nueva documentación, Felipe comunica estas excepciones del docente:

> «Limitar el crud al funcionamiento básico del carrito de compras».
>
> «No es necesario implementar el backend en la nube (puede ser un docker local para efectos de esta ev)».
>
> «Aparte de eso, señirse a las rubricas».

Se registran como indicación docente **transmitida por Felipe**, no como documento escrito inspeccionado.

Ante la falta de precisión sobre dónde debía operar el carrito, Felipe eligió explícitamente:

> «No lo precisó; sigamos la rúbrica con API y base de datos».

Esto último es una **decisión de implementación de Felipe compatible con la pauta**, no una cita adicional del docente.

## 2. Alcance vigente

### Incluir

- Conservar React/Vite/Bootstrap y el catálogo de Ruta A: no rehacerlo.
- Un backend Spring Boot con MySQL y datos/modelo/lógica verificables.
- **CRUD mínimo del carrito mediante API y base de datos**: consultar contenido, añadir una línea, actualizar cantidad y eliminar una línea. El contrato definitivo debe identificar correctamente el carrito y la propiedad de sus datos.
- Catálogo de productos/categorías de lectura; no hace falta un mantenedor CRUD de esos recursos para demostrar el CRUD autorizado del carrito.
- Rutas versionadas y **Swagger funcional**, más el inventario de endpoints y documentación de integración.
- Login JWT, roles y autorización del servidor.
- **Continuidad de autenticación tras recargar**, además de logout/expiración y restricciones de interfaces. Cambia el contrato anterior de perder login en cada recarga.
- Roles del Anexo1: **Administrador, Vendedor y Cliente**. Invitado puede conservarse como acceso público si encaja, pero no sustituye a Vendedor.
- Entregables: ERS terminado, manual con capturas, documentación de API/Excel, documento integración, enlaces y fuentes frontend/backend.
- Preparación de defensa **15min por equipo+5min de preguntas**, con evaluación individual.

### No ampliar por defecto

- No CRUD de usuarios/productos/categorías, edición de roles o registro público sólo para satisfacer una plantilla.
- No pasarela de pago, correos, despacho o compra transaccional completa por el solo hecho de persistir el carrito.
- Añadir al carrito **no equivale** a comprar ni debe descontar/reservar definitivamente stock sin una regla acordada. El servidor sí deberá validar cantidades/productos y calcular importes de forma coherente con el dominio definido.
- No nube obligatoria. **Docker local está permitido, no elegido o instalado automáticamente.** La selección final de entorno local se hará sin tocar servicios ajenos.
- No copiar PokeAPI/v1-v2/operaciones de ejemplo de los anexos como requisitos del proyecto.
- La pauta no fija80% de cobertura ni una cantidad de tests. El presupuesto anterior de quince casos debe revisarse según los contratos nuevos; no borrar regresión ni inflar una campaña sin acordarla.

## 3. Reparto A/B/C — cerrado funcionalmente, todavía sin implementar

**Contrato detallado vigente:** [CONTRATOS.md](CONTRATOS.md). **Guía de Felipe:** [Ruta C v2](RUTA-C-BACKEND-JWT.md). Los puntos de la sección4 quedan desarrollados allí; no copiar las guías antiguas como autoridad contradictoria.

| Ruta | Conservar | Cambio necesario por la pauta vigente |
|---|---|---|
| **A — catálogo/datos** |Las entidades,DTO,V1/V2,3GET,servicios/provider y cuatro vistas del commit `a815bf7`.|Cerrar integración MySQL/T01 y errores comunes conC; aportar modelo/Swagger/documentación de sus GET. **No añadir CRUD de productos.**|
| **B — carrito/interfaz** |Componentes y recorrido visual del carrito, helpers útiles y callbacks existentes.|Dueño del carrito completo: persistencia/endpoints/DTO/pruebas y UI; manejo de confirmación/error, providers/login/guards y vistas por rol. localStorage deja de ser autoridad del carrito autenticado.|
| **C — backend/seguridad/HTTP — Felipe** |Base técnica,Flyway,cuentas/JWT,clienteHTTP/proxy y arranque local previstos.|Scaffold para desbloquearA; JWTcookie/CSRF/recarga/renovación/logout; Swagger y permisos; API de órdenes demo sólo lectura. Entregar identidad/HTTP aB, no absorber el carrito.|
| **Equipo** |Revisión cruzada y pruebas por autor.|ERS/APIExcel/manual/integración con evidencias reales; actualizar contrato único antes de que agentes distintos implementen variantes incompatibles.|

Se equilibró el reparto pasando a B el bloque completo de carrito, incluida su API/BD; Felipe asumió C. Las identidades y horas de los compañeros siguen por confirmar. Cada ruta conserva propiedad, pruebas y documentación; no tres implementaciones paralelas de HTTP/seguridad.

## 4. Decisiones adicionales y contratos por cerrar

**Decisiones confirmadas durante el cierre de contratos:**

- **Órdenes:** datos ficticios de demostración previamente guardados en MySQL, identificados como demo, con endpoints reales de lista y detalle de sólo lectura. Sin checkout, creación de compras, pagos o descuento de stock.
- **Autenticación:** mantener login en recargas mediante JWT en cookie HttpOnly con protección CSRF; al vencer, nuevo login. Renovación sólo mientras siga válido y con límite absoluto. Sin sistema adicional de refresh tokens; logout no revoca inmediatamente una copia externa del JWT.
- **Entorno:** MySQL en Docker Compose local; React/Vite y Spring en el equipo. Recursos exclusivos de HuertoHogar. No se arrancaron o instalaron servicios por esta decisión.
- **Reparto:** Felipe asume **Ruta C**. Para equilibrar el alcance, B pasa a ser dueño del carrito completo —dominio/API/BD e interfaz—; A conserva el catálogo. Las identidades de los compañeros de A/B no se inventan.
- **Visitante:** puede consultar la tienda; debe iniciar sesión para usar el carrito persistido. No carrito anónimo en BD ni fusión automática desde localStorage. Cada cuenta autorizada opera su carrito; Vendedor conserva sólo las funciones de lectura indicadas por el anexo.

Son decisiones de implementación de Felipe, no nuevas excepciones docentes ni evidencia de funciones ya construidas. El detalle técnico se consolida en el contrato v2 de esta carpeta.

1. **Propiedad del carrito:** identificación, usuario asociado o tratamiento de visitante; impedir lectura/escritura de un carrito ajeno. No basta enviar un ID desde React y confiar en él.
2. **Operaciones mínimas:** forma de líneas/cantidades, consulta y CRUD, errores y respuestas. El precio no debe venir aceptado como autoridad comercial desde localStorage.
3. **Persistencia de autenticación:** cómo restaurar la sesión tras reload y cómo renovar/expirar credenciales, con riesgos y controles. No seleccionar automáticamente localStorage como lugar de JWT ni copiar sin revisión el viejo contrato de token exclusivamente en memoria y sin recuperación. Si se usan cookies credenciales, revisar CSRF/origen/logout; no mantener por inercia `credentials:omit` o desactivar CSRF sin sus condiciones.
4. **Vendedor/órdenes:** decisión ya ratificada arriba: órdenes demo persistidas y sólo lectura. El contrato debe fijar datos/DTO/permisos y semilla, sin fingir que se originaron por una compra real ni añadir escrituras de órdenes.
5. **Base de integración Git y entorno local:** conservar main/docs y A; decidir qué ramas traer/integrar y qué runtime local usar. Docker permitido no implica cambiar ya MySQL o los puertos de otros trabajos.
6. **Responsables/plazo efectivo:** el cierre interno25/11 ya pasó; confirmar plazo docente real y capacidad antes de prometer calendario.

Estos puntos son preparación técnica pendiente, no vacíos que deba rellenar un agente con su preferencia sin avisar. Las antiguas guías de `docs/EV3` aún prohíben algunas funciones ahora necesarias; **no usarlas como instrucciones de implementación sin actualizar primero el contrato acordado**.

## 5. Orden de trabajo recomendado tras autorización

1. Acordar los contratos mínimos anteriores y distribuir los bloques añadidos.
2. Autorizar expresamente la preparación Git necesaria; main local ya coincide con remoto. A sigue en PR#5 sin integrar y sin ref local.
3. Entregar baseC/HTTP/proxy y montajeB que desbloquean A. Conservar sus migraciones sin modificarlas si ya fueron aplicadas por un compañero.
4. Probar lectura MySQL→Spring→React y T01; después integrar CRUD del carrito y autenticación/permisos con datos propios de prueba.
5. Registrar compilación/tests/build/lint y evidencias; sólo entonces declarar integración verificada.

**Resultado de esta preparación:** auditoría, alcance, autenticación/entorno/carrito y reparto consolidados en contrato v2;guíaC deFelipe y G0Git local completados. Pendiente actualizar las guías delrepo coordinadamente y materializarC1, además de confirmar capacidades/plazo. Sin instalaciones, servicios, SQL, tests o implementaciónnueva;el cambio enHuertoHogar fue exclusivamente elmergeA autorizado.

## 6. Fuentes de continuidad

- [Auditoría y originales académicos](AUDITORIA-HUERTOHOGAR-EV3-2026-11-30.md).
- Pauta: `src-3fd0575920415109ba67`; Anexo1: `src-a108bebb080b58b02bd6`; anexos2–4 y sus evidencias en el informe.
- Conversación de Felipe30/11: excepciones docentes transmitidas y elección de CRUD API/BD. No aprobación académica general ni evidencia de aplicación ya funcionando.
