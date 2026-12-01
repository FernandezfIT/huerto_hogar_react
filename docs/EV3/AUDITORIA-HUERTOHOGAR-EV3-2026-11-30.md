# HuertoHogar — revisión previa de Ruta A, rúbrica EV3 y repositorio local

**Fecha:**30/11/2026.

**Alcance:** auditoría y preparación, no implementación ni sincronización de ramas.

**Repositorio:**https://github.com/FernandezfIT/huerto_hogar_react

> **Adenda posterior a la auditoría:** Felipe confirmó excepción docente de CRUD limitado al carrito y despliegue local permitido —también Docker—; el resto sigue la rúbrica. Eligió CRUD del carrito por API y base de datos. Ver [alcance actualizado y ajustes A/B/C](AJUSTES-HUERTOHOGAR-EV3-2026-11-30.md). Las comparaciones siguientes describen el plan anterior y explican por qué debe ajustarse, no revocan esas decisiones posteriores.

## 1. Dictamen breve

1. **Ruta A tiene un avance sustancial y reutilizable**, concentrado en catálogo: modelo/DTO/repositorios, tres GET, migraciones, servicio cliente, fuente compartida y cuatro vistas adaptadas. Está en la rama `feature/ruta-a-catalogo-api`, no en `main`.
2. **Todavía no está integrada ni verificada contra MySQL.** Faltan entregas previstas de C y montaje de B. La PR declara los bloqueos; no corresponde interpretarlos automáticamente como errores o abandono del responsable A.
3. **Las tres rutas esenciales siguen siendo una buena separación de responsabilidades, pero su alcance ya no cubre literalmente la rúbrica recién incorporada.** Hay diferencias materiales en CRUD/Swagger, persistencia de autenticación y roles/órdenes. No se debe empezar C/B copiando sin cambios los contratos anteriores.
4. **La copia local de `main` está limpia y coincide con GitHub.** No hace falta actualizar `main` para alcanzar su estado remoto actual. Sí falta traer explícitamente la rama A para trabajar con ella; no se hizo fetch, checkout, merge, pull o push durante esta revisión.
5. La preparación de diagnóstico está lista. La decisión de alcance académico que se planteó al terminar esta auditoría **fue respondida después por Felipe**: CRUD de carrito API/BD, local permitido y resto de rúbrica vigente. Quedan los contratos técnicos, reparto y autorización Git antes de implementar; ver adenda.

---

## 2. Estado de GitHub y de la copia local

### Corte remoto inspeccionado

| Referencia | SHA / estado |
|---|---|
| `main` |`1e878534fd38718d0e728d8164b6aa954f317283`|
| `develop` |`7894520671da340fdafd77147b4f3e482bb07d7c`|
| `feature/ruta-a-catalogo-api` |`a815bf7076a9050d0c0a010b9d0e02e440e59624`|
| PR#5 |Abierta: «Ruta A: API de catalogo, migraciones y vistas conectadas»; destino `develop`; sin merge.|

El commit A fue publicado el20/11 por el autor Git `safagod`. No se infiere su nombre personal ni se atribuye a Claudio/Felipe sin confirmación.

- A añade **un commit** sobre la base de `develop`.
- Comparada con `main`, la historia diverge: **A tiene1 commit exclusivo y le faltan7 commits de main**.
- Esos7 commits no significan siete funciones nuevas ausentes: incluyen historia de merges y documentación. No confundir distancia histórica con cantidad de funcionalidades.
- El `main` actual contiene `docs/EV3`, con contratos/rutas del18/11; la rama A parte del `develop` anterior y no contiene ese paquete documental dentro de su árbol, aunque su implementación respeta buena parte del contrato.
- GitHub informa la PR como fusionable hacia su destino actual. **Eso no demuestra build, tests, migraciones o integración correctos.**
- No hay check-runs ni statuses publicados para el SHA A en las consultas realizadas. El agregado `pending` con lista vacía no acredita un job ejecutándose.

### Copia local encontrada

Ruta efectiva —hay dos carpetas anidadas—:

```text
C:\Users\DuocUC\Desktop\huerto_hogar_react\huerto_hogar_react
```

La carpeta exterior no es el repositorio Git.

| Elemento local | Resultado |
|---|---|
| Rama activa |`main`|
| HEAD |`1e878534fd38718d0e728d8164b6aa954f317283`|
| Working tree |Limpio; `git status --porcelain` sin salida.|
| Frente a main remoto real |Mismo SHA, comprobado con GitHub API y `git ls-remote`.|
| `main...origin/main` |0 delante /0 detrás.|
| `develop` local |`6dbeb3d`;0 delante /17 detrás del `origin/develop` observado, que coincide con el remoto real.|
| Rama/remoto-tracking de A |No existe localmente. El avance está en GitHub y se leyó mediante snapshot independiente.|
| Backend local en main |No hay fuentes backend versionadas en esa rama.|

**No ejecutar todavía:** actualizar `develop` a ciegas o fusionar A sin acordar base de integración. Es necesario conservar la documentación de `main` y evitar continuar sobre una historia desactualizada. La sincronización requiere una instrucción posterior explícita.

### Entorno inspeccionado, sin modificarlo

- Node:`v24.17.0`.
- npm:`11.13.0`.
- Java:Temurin/OpenJDK21.0.6.
- `package.json`, lock, App, main y configuración Vite tienen el mismo contenido en main local y en A para esos archivos comprobados.
- No se validó disponibilidad/versión del servidor MySQL, credenciales, puertos de trabajo, resolución Maven o arranque backend. No se iniciaron ni detuvieron servicios.

---

## 3. Qué avanzó realmente la Ruta A

### Backend y datos

- Entidades JPA `Categoria` y `Producto`, con relación de categoría por FK.
- IDs String conservados, como `FR001`.
- Precios Java `BigDecimal` y SQL `DECIMAL(19,0)`; oferta nullable.
- DTO explícitos, sin exponer directamente relaciones JPA al frontend.
- Repositorios y servicio de lectura; listas ordenadas por ID, detalle inexistente con404.
- `@EntityGraph` en las lecturas de productos con categoría: intención explícita de cargar esa relación junto al producto. No se midieron consultas reales ni rendimiento.
- `V1__catalogo.sql`: tablas, PK/FK y restricciones de precio positivo, oferta válida y stock no negativo.
- `V2__semilla_catalogo.sql`: **siete productos y cuatro categorías** del proyecto previo; lácteos existe sin productos.
- Tres rutas versionadas escritas:
  - `GET /api/v1/productos`.
  - `GET /api/v1/productos/{id}`.
  - `GET /api/v1/categorias`.

### Frontend

- `productService` consume el cliente común previsto `request`; normaliza `precioOferta:null` para los helpers existentes.
- `CatalogProvider` y `useCatalog` comparten productos/categorías y estados de carga, éxito, error y recarga.
- Cancelación mediante AbortController e ignorar respuestas de cargas canceladas.
- Catálogo/categorías/ofertas consumen la fuente compartida; detalle pide su producto por ID, con404/error/carga y protección frente a respuesta de otro ID.
- Conserva búsqueda/filtros por URL, cards y conexión con callbacks de carrito.
- Helpers productivos dejan de usar arrays estáticos como fuente por defecto; las colecciones previas siguen como fixtures/historial.
- Distingue API caída de catálogo realmente vacío, sin fallback productivo a productos ficticios.

### Pruebas presentes y evidencia disponible

- T02 —API caída— está escrito con un rechazo controlado del servicio; también hay casos de reintento/vacío.
- Se actualizaron tests de las cuatro vistas y se añadieron pruebas de `productService` con mock del cliente HTTP.
- Backend sólo aporta `ProductoDtoTest` con dos casos de mapeo; **no existe todavía el T01 de integración MySQL+HTTP** en el árbol inspeccionado.
- La PR reporta «lint sin errores» y «281 tests pasan», **pero también declara suites y build fallidos**. No interpretar281 como suite completa aprobada.
- No se ejecutaron nuevamente esos tests en esta auditoría; su resultado es evidencia relatada por el autor de la PR, no reproducción independiente.

### Bloqueos concretos y responsables previstos

| Hallazgo | Impacto actual | Dependencia / responsabilidad del plan |
|---|---|---|
| Falta `src/services/httpClient.js`, importado por `productService` y su test |La resolución de imports del frontend no está completa; la PR declara build fallido.|C /E04. A hizo bien en no inventar otro wrapper.|
| Backend sin `pom.xml`, Wrapper, clase de arranque o configuración |No es un proyecto Spring autónomo compilable/arrancable tal como está.|C /E01–E02. Las clases de A están preparadas para integrarse.|
| `App.jsx` y `main.jsx` no montan `CatalogProvider` |Catálogo/categorías/ofertas usan un hook que lanza error fuera de su provider, aun resuelto el import.|B /E07. A tenía prohibida la edición paralela de App.|
| Vite sin proxy `/api` |No queda preparada la comunicación relativa prevista hacia Spring.|C /E04.|
| T01 aún ausente y V1/V2 no probadas en MySQL |No se acredita persistencia real, validate o reinicio sin duplicación.|A+C /E02–E03.|
|404 usa `ResponseStatusException` temporal |Falta unificar el contrato de errores JSON.|A+C. Declarado en la PR.|
| Tests globales de App conservan composición/expectativas anteriores |Agregar httpClient por sí solo no garantiza regresión verde.|B y revisión conjunta A/C.|

**Valoración:** buena entrega parcial dentro de sus límites; estado adecuado **«preparado con fakes / pendiente de integración»**, no «Ruta A terminada y verificada». No hay que reescribirla desde cero.

---

## 4. Todos los archivos de la carpeta Sources

Refresh light: frescura verificada,10 fuentes nuevas en el inventario global. En la carpeta solicitada se localizaron **cinco archivos**. La ruta catalogada usa `FullStack 2` con espacio y no muestra el prefijo local `material_duoc`; corresponde al mismo contexto académico solicitado.

Ruta:

```text
SEMESTRE 4 3036/FullStack 2/EA3/EV_Parcial_3
```

Se abrieron los cinco originales y se leyeron sus extracciones completas. Además se abrió la imagen del modelo de datos del Anexo1, que no aparecía en el texto. DOCX sin imágenes embebidas; Excel tiene una hoja y16 filas no vacías hasta la fila23 —la dimensión1003 es formato/filas vacías, no mil endpoints—.

| Archivo | Contenido y consecuencia |
|---|---|
| **DSY1104 Evaluación Parcial3_EE_EP_Estudiante.pdf** — `src-3fd0575920415109ba67` |Pauta principal,10páginas. Evaluación40% de la asignatura; dentro de ella **encargo grupal40% /presentación individual60%**. Exige BD/lógica, RESTCRUD+Swagger, integración, JWT/roles, autenticación persistente al recargar y restricciones de UI. Instrucciones mencionan generación/verificación/renovación JWT.|
| **Anexo1 Instrucciones.pdf** — `src-a108bebb080b58b02bd6` |Tres páginas. Rutas versionadas, Swagger, fetch/axios, SecurityJWT; roles Administrador, Vendedor y Cliente. Vendedor consulta productos/detalles y órdenes/detalles, sin los demás accesos. Figura de esquema **propuesto**: Usuario→Boleta→Detalle_Boleta←Producto←Categoría. Entrega ERS terminado y documentación; exposición **15min por equipo+5min preguntas**.|
| **Anexo2 Documentación APIs e Integración.docx** — `src-34e35290a4f6cb21f83a` |Plantilla con nombre/versión/fecha, descripción, URLs API/Swagger, endpoints/métodos/entradas/respuestas/autenticación/observaciones e integración visual con capturas de éxito y error y pies explicativos. Ejemplos Pokémon no son requisitos del dominio.|
| **Anexo3 Documentación APIs.xlsx** — `src-f578125437f1d50d7d5d` |Inventario de endpoints: método, ruta, descripción, entrada, respuestas, pública/privada, autenticación, roles, observaciones y cabecera API/Swagger. Tiene ejemplos duplicados y clasificación pública/autenticada ambigua; reemplazar por el contrato real, no copiar esas contradicciones.|
| **Anexo4 Manual de usuario.docx** — `src-c1a4cc5793947aa4bad5` |Plantilla de introducción, requisitos, instalación/configuración, login/interfaz y uso de funciones. Cada captura con **número, título, imagen y nota; borde negro1px**. Retirar hoja de instrucciones. La mención de crear cuenta es ejemplo de plantilla, no una obligación independiente de registro público.|

### Entregables resultantes

- Enlaces públicos del proyecto frontend y backend.
- Fuentes comprimidas de ambos componentes.
- ERS finalizado.
- Manual de usuario con capturas detalladas.
- Documentación de APIs —plantillaExcel—.
- Documento APIs e integración con modelo, comunicación, pruebas y resultados.
- Swagger funcional, no sólo una tabla escrita.
- Presentación15+5 y preparación individual de los seis ámbitos técnicos.

La redacción pide enlaces de ambos proyectos, pero no se concluye automáticamente que obliga a dos repositorios separados. Si se mantiene monorepo, confirmar que los enlaces a cada componente son aceptados antes de crear o migrar repositorios por iniciativa.

**No trasladar condiciones de EspaLearn:** aquí no aparece80% de unitarias, API externa obligatoria ni presentación10+5. Tampoco se fija despliegue cloud, Docker, CRUD de usuarios o CRUD de cada tabla del esquema propuesto.

---

## 5. Correspondencia entre rúbrica y rutas

Las ponderaciones son puntos dentro de la evaluación: total40 para encargo y60 para defensa. No son una nota estimada del proyecto.

| Ámbito | Encargo /defensa | Cobertura del plan esencial | Avance observable | Ajuste necesario o decisión |
|---|---:|---|---|---|
| BD, modelos y lógica |8%+12%|A catálogo;C base/Flyway/usuarios.|Modelo/SQL A escritos, sin proyecto Spring ni ejecuciónMySQL.|Completar base C y comprobar integración real A+C.|
| RESTCRUD y Swagger |8%+12%|A sóloGET;escrituras ySwagger excluidos expresamente.|TresGET escritos;sin C/U/D ni Swagger.|**Brecha explícita**. Ratificar dispensa o reponer CRUD mínimo del dominio —candidato:productos— yOpenAPI/Swagger compatible. No implica CRUDusuarios.|
| Integración REST |6%+10%|A servicios/vistas;B composición;C HTTP/proxy.|Preparación A con fakes;faltancliente,provider,base yproxy.|Cerrar E01–E04/E07 y probar navegador→API→MySQL, no sólo componentes.|
| JWT y roles servidor |6%+10%|C loginBD/JWT/roles;B identidad.|Sin implementación observada en ramas revisadas.|ConservarJWT, pero revisar permisos/roles del anexo y mecanismo de renovación citado. No adjudicarla automáticamente a un endpoint refresh sin diseño.|
| Sesiónfrontendpersistente |6%+8%|Contrato obliga JWTsóloenmemoria y perderloginalrecargar.|Aún no implementada;el plan ya contradice el requisito de recarga.|**Brecha explícita de diseño**. Acordar restauración segura B+C;no resolver automáticamente guardando JWTenlocalStorage.|
| Restricciones frontend |6%+8%|B guards/listaAdmin;C permisosAPI.|UIlogin/perfilactuales siguen siendo maquetas;sin guards reales.|Ampliar matriz al rolVendedor si sigue vigente;no basta ocultarlinks.|

**Conclusión:** las rutas están relacionadas con los seis ámbitos, pero ese vínculo conceptual no acredita cobertura completa. No asignar un porcentaje global de cumplimiento sin ejecutar y sin resolver el alcance.

### Diferencias que sí cambian el plan

1. **GET únicamente vs CRUD+Swagger.** El documento principal lo exige en instrucciones y rúbrica. El paquete18/11 prohíbe esas escrituras y excluye OpenAPI: no se puede seguir tal cual y prometer cumplimiento literal.
2. **Memoria vs persistencia ante recarga.** La pérdida de login fue una decisión técnica explícita anterior. El documento nuevo pide continuidad autenticada incluso tras reload. No es un defecto intrínseco de JWT; falta un mecanismo de recuperación/persistencia diseñado con sus riesgos. Si cambia a credenciales por cookie, también cambian decisiones de CSRF/origen/logout y pruebas; no hacer ese cambio de forma oculta.
3. **ADMIN/CLIENTE/INVITADO vs Admin/Vendedor/Cliente.** Invitado anónimo puede seguir como comportamiento público, pero no sustituye a Vendedor. Anexo1 da permisos de lectura sobre productos y órdenes. Falta confirmar si el docente mantiene la indicación previa de terminar sin pedidos; la tensión es real.
4. **Sin compra/órdenes vs acceso del Vendedor a órdenes.** No convertir la figura propuesta en obligación de recrear todas las tablas o implementar pasarela de pago. Sí pedir resolución sobre cómo se demostrará ese acceso si no hay órdenes en el alcance. No usar checkout ficticio como evidencia de integración.
5. **Documentación técnica breve vs entregables formales.** README no sustituye automáticamente ERS, manual con capturas, Excel y documento integración. Repartir esas contribuciones entreA/B/C.
6. **15tests como tope interno, no indicador de la pauta.** No fija una cantidad ni porcentaje de cobertura. La lógica debe estar probada y deben documentarse pruebas de integración. Revisar los15 casos anteriores según los nuevos contratos sin borrar regresión ni añadir una campaña ilimitada por defecto.
7. **Fechas anteriores vencidas.** El cierre interno25/11 ya pasó. La pauta dice una semana de desarrollo, pero no da en estos originales una fecha/hora efectiva de AVA; actualizar calendario con el plazo real, no inventar una nueva semana desde hoy.

Las plantillas Pokémon son formatos ilustrativos: sus URLs, v1/v2, fechas y operaciones no determinan la API de HuertoHogar ni obligan a consumir PokeAPI. El esquema de boletas está rotulado como propuesta; no impone por sí solo CRUD para todas las entidades.

---

## 6. Preparación recomendada antes de implementar

**No ejecutada; requiere decisiones técnicas y autorización.** El punto1 de alcance académico fue respondido posteriormente y consta en la adenda; los pasos no son autorización automática de implementación o Git.

1. Resolver con Felipe qué fuente de alcance está vigente: nueva pauta completa o excepciones docentes posteriores acreditables. Conservar las decisiones previas como antecedentes, no borrarlas ni tratarlas como dispensa universal.
2. Confirmar fecha/hora real de entrega y responsable de cada ruta. Sólo A tiene evidencia de implementación publicada; no se presume que B/C carezcan de trabajo en copias privadas.
3. Actualizar un único contrato y reparto —sin editar todavía el repo durante esta auditoría—:
   - **A:** conservar todo el catálogo ya hecho; añadir escrituras mínimas sólo si se ratifica CRUD.
   - **B:** composición de providers/guards, restauración de autenticación acordada, pantallas por rol y CRUDvisual si corresponde.
   - **C:** scaffold, cliente HTTP, proxy, base/migraciones, JWT/roles y Swagger; protocolo de restauración/renovación que se acuerde con B.
   - Documentación/pruebas por dueño; C no absorbe todo.
4. Acordar base de integración que conserve `main` y sus documentos y recupere A. Después autorizar las operaciones Git concretas necesarias, sin borrar o reescribir ramas ajenas.
5. Materializar C1/HTTP cuanto antes, montar provider con B y ejecutar primera integraciónMySQL. Eliminar el bloqueo funcional antes de añadir más vistas.
6. Aplicar V1/V2 en una BDtest propia, comprobar esquema/semilla/lecturas y escribir/ejecutar T01. No editar migraciones que ya estén aplicadas en una copia del compañero sin inspeccionarla.
7. Registrar tests/build/lint/compilación y prueba de arranque por otro integrante; distinguir resultado observado, relato de PR y pendiente.

**Estado de salida de esta revisión:** diagnóstico listo, alcance académico aclarado posteriormente en la adenda; **no iniciar implementación hasta cerrar contratos técnicos/reparto y acordar la ruta de Felipe**. No hay motivo para rehacer Ruta A ni actualizar `main` sólo por asumir que todo avance remoto está fusionado.

---

## 7. Evidencia y trazabilidad

### Código y GitHub

- [main inspeccionado](https://github.com/FernandezfIT/huerto_hogar_react/tree/1e878534fd38718d0e728d8164b6aa954f317283)
- [Ruta A inspeccionada](https://github.com/FernandezfIT/huerto_hogar_react/tree/a815bf7076a9050d0c0a010b9d0e02e440e59624)
- [PR#5](https://github.com/FernandezfIT/huerto_hogar_react/pull/5)
- [Comparación main…A](https://github.com/FernandezfIT/huerto_hogar_react/compare/1e878534fd38718d0e728d8164b6aa954f317283...a815bf7076a9050d0c0a010b9d0e02e440e59624)
- [Contrato que realmente está publicado](https://github.com/FernandezfIT/huerto_hogar_react/blob/1e878534fd38718d0e728d8164b6aa954f317283/docs/EV3/CONTRATOS.md)
- [Coordinación publicada](https://github.com/FernandezfIT/huerto_hogar_react/blob/1e878534fd38718d0e728d8164b6aa954f317283/docs/EV3/COORDINACION.md)

### Originales académicos leídos

- [Pauta principal](https://drive.google.com/file/d/1F1h0IxeY5fws6McbSpbF_5J67CqSzB-v/view)
- [Anexo1](https://drive.google.com/file/d/1oIvStDYS9hjNpvpwh50yMNqAtqPgxFG3/view)
- [Anexo2](https://drive.google.com/file/d/1tcVmj3dU6xVKgNo5aLQdlCpmTNi0owFS/view)
- [Anexo3](https://drive.google.com/file/d/1ku62Mp6iuQjo1D2Vb9SslbPgmpXhIO-z/view)
- [Anexo4](https://drive.google.com/file/d/1czqr2V9lyWTizQpG2AjAMD5iXxo_GMCZ/view)

### Corroboración independiente

Un investigador independiente consultó con herramientasweb los originales remotos fijados aSHA, árbol backend/servicios, PR/checks y contrato publicado. Corroboró dependencias pendientes, pruebas con fakes y ausencia de integración autónoma; **no ejecutó el proyecto** ni abrió los originales institucionales locales, que sí leyó el agente principal. No atribuirle verificación independiente de ponderaciones o requisitos académicos.

Referencias técnicas retenidas:
- [Spring Security: autorización por petición](https://docs.spring.io/spring-security/reference/servlet/authorization/authorize-http-requests.html)
- [OWASP: controles de autorización en el lugar correcto](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html#verify-that-authorization-checks-are-performed-in-the-right-location)
- [OWASP: WebStorage y credenciales](https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html#local-storage)
- [OWASP: memoria y refresh de página](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html#web-workers)
- [MDN: persistencia del lado cliente](https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Client-side_APIs/Client-side_storage#the_data_persists!)

### Límites y operaciones realizadas

- Lectura de Git local: status, refs/branches, log, rev-list, ls-files y ls-remote. Consultas GitHubAPI de ramas/commits/comparaciones/PR/checks.
- Snapshot A descargado sólo a `.cache/huertohogar-auditoria/`, separado de la copia del proyecto.
- Inspección estática de imports confirmó falta de httpClient; se revisó montaje de providers. No equivale a una ejecución de build.
- Sources refrescado, cinco originales abiertos/leídos e indexados semánticamente; imagen de modelo extraída con pypdf y abierta. El intento de render con PyMuPDF no fue posible porque no está instalado; no se instaló nada y se leyó directamente la imagen embebida.
- No npm install/ci, nuevos tests/builds, arranque de servidores, conexionesSQL o migraciones. No lectura de secretos, `.env` o credenciales.
- **Sin cambios en código/documentos de HuertoHogar, workingtree, ramas o sincronización remota.** Este informe se guarda sólo en Felipe Learn. No nuevo quiz, lección o afirmación de dominio individual por una auditoría de preparación.
