package huertohogar.integration;

import cl.huertohogar.backend.HuertoHogarApplication;
import java.net.*;
import java.net.http.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.time.*;
import java.util.*;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.parallel.Execution;
import org.junit.jupiter.api.parallel.ExecutionMode;
import org.springframework.boot.SpringApplication;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.jdbc.core.JdbcTemplate;
import tools.jackson.databind.json.JsonMapper;
import static org.junit.jupiter.api.Assertions.*;

/** C3: aplicación/BD reales y navegador real dedicado. No controllers, decoder o datos simulados en el test. */
@Execution(ExecutionMode.SAME_THREAD)
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
class OrdenesSwaggerMySqlIT {
    private static final JsonMapper JSON = JsonMapper.builder().build();
    private static final List<String> DOCS = List.of("/swagger-ui.html", "/swagger-ui/index.html", "/swagger-ui/swagger-initializer.js",
            "/swagger-ui/swagger-ui-bundle.js", "/swagger-ui/swagger-ui.css", "/v3/api-docs", "/v3/api-docs/swagger-config", "/v3/api-docs.yaml");
    private static ConfigurableApplicationContext context;
    private static JdbcTemplate jdbc;
    private static String origin;
    @BeforeAll static void initialize() {
        assertTrue(Objects.requireNonNull(System.getenv("TEST_DB_URL")).matches("jdbc:mysql://127\\.0\\.0\\.1:[0-9]+/huerto_hogar_test(?:\\?.*)?"));
        assertEquals("huerto_test", System.getenv("TEST_DB_USER")); start();
    }
    static void start() {
        context = new SpringApplication(HuertoHogarApplication.class).run("--spring.profiles.active=test,demo", "--server.address=127.0.0.1",
                "--server.port=0", "--hh.security.cookie-secure=false", "--spring.main.banner-mode=off");
        jdbc = context.getBean(JdbcTemplate.class);
        origin = "http://127.0.0.1:" + Objects.requireNonNull(context.getEnvironment().getProperty("local.server.port"));
    }
    @AfterAll static void stop() { if (context != null) context.close(); }

    @Test void matrizDeOrdenesAnonimo401Cliente403VendedorYAdmin200() throws Exception {
        var guest = new Browser();
        assertEquals(200, guest.call("GET", "/api/v1/productos", null, null).statusCode());
        for (String path : List.of("/api/v1/ordenes", "/api/v1/ordenes/DEMO-001", "/api/v1/ordenes/DEMO-AUSENTE")) error(guest.call("GET", path, null, null), 401, "NO_AUTENTICADO");
        var client = new Browser(); client.login("CLIENTE");
        assertEquals(200, client.call("GET", "/api/v1/productos", null, null).statusCode());
        for (String path : List.of("/api/v1/ordenes", "/api/v1/ordenes/DEMO-001", "/api/v1/ordenes/DEMO-AUSENTE")) error(client.call("GET", path, null, null), 403, "ACCESO_DENEGADO");
        for (String role : List.of("ADMIN", "VENDEDOR")) {
            var b = new Browser(); b.login(role);
            assertEquals(200, b.call("GET", "/api/v1/productos", null, null).statusCode());
            var response = b.call("GET", "/api/v1/ordenes", null, null);
            assertEquals(200, response.statusCode()); assertEquals(2, JSON.readTree(response.body()).size());
            assertEquals("DEMO-002", JSON.readTree(response.body()).get(0).get("id").asString());
            assertTrue(response.body().contains("no generadas por compras"));
        }
    }
    @Test void detalleEsInstantaneaNoRecalculoDelCatalogoActual() throws Exception {
        var b = new Browser(); b.login("VENDEDOR");
        var response = b.call("GET", "/api/v1/ordenes/DEMO-001", null, null); assertEquals(200, response.statusCode());
        var order = JSON.readTree(response.body());
        assertEquals("DEMO", order.get("origen").asString()); assertEquals("DEMO", order.get("estado").asString());
        assertEquals(Instant.parse("2026-11-01T10:00:00Z"), Instant.parse(order.get("fecha").asString()));
        assertEquals(2900, order.get("total").asInt()); assertEquals(2, order.get("lineas").size());
        var first = order.get("lineas").get(0);
        assertEquals("FR001", first.get("productoId").asString()); assertEquals("Manzanas Fuji", first.get("nombreProducto").asString());
        assertEquals(2, first.get("cantidad").asInt()); assertEquals(950, first.get("precioUnitario").asInt()); assertEquals(1900, first.get("subtotal").asInt());
        assertEquals(990, JSON.readTree(b.call("GET", "/api/v1/productos/FR001", null, null).body()).get("precioOferta").asInt());
        assertFalse(response.body().contains("usuarioId")); assertFalse(response.body().contains("password"));
    }
    @Test void detalleAusenteEs404JsonSoloParaRolPermitido() throws Exception {
        for (String role : List.of("ADMIN", "VENDEDOR")) {
            var b = new Browser(); b.login(role);
            error(b.call("GET", "/api/v1/ordenes/DEMO-AUSENTE", null, null), 404, "RECURSO_NO_ENCONTRADO");
        }
    }
    @Test void ningunMetodoMutanteCreaOrdenNiDescuentaStock() throws Exception {
        var products = products(); var orders = orders(); var lines = lines();
        for (String role : List.of("ADMIN", "VENDEDOR", "CLIENTE")) {
            var b = new Browser(); b.login(role); String csrf = b.csrf();
            for (String method : List.of("POST", "PUT", "DELETE")) for (String path : List.of("/api/v1/ordenes", "/api/v1/ordenes/DEMO-001")) {
                error(b.call(method, path, csrf, "{}"), 403, "ACCESO_DENEGADO");
            }
            assertEquals(role.equals("CLIENTE") ? 403 : 200, b.call("GET", "/api/v1/ordenes/DEMO-001", null, null).statusCode());
        }
        assertEquals(products, products()); assertEquals(orders, orders()); assertEquals(lines, lines());
    }
    @Test void swaggerUiSpecConfigYamlYAssetsNoSonPublicosNiDeVendedorCliente() throws Exception {
        var guest = new Browser();
        for (String path : DOCS) error(guest.call("GET", path, null, null), 401, "NO_AUTENTICADO");
        for (String role : List.of("CLIENTE", "VENDEDOR")) {
            var b = new Browser(); b.login(role);
            for (String path : DOCS) error(b.call("GET", path, null, null), 403, "ACCESO_DENEGADO");
        }
    }
    @Test void adminObtieneSwaggerCompletoSinCacheNiPetstore() throws Exception {
        var b = new Browser(); b.login("ADMIN");
        for (String path : DOCS) {
            var response = b.call("GET", path, null, null);
            assertEquals(path.equals("/swagger-ui.html") ? 302 : 200, response.statusCode(), path);
            assertTrue(response.headers().firstValue("cache-control").orElse("").contains("no-store"), path);
        }
        String initializer = b.call("GET", "/swagger-ui/swagger-initializer.js", null, null).body();
        assertTrue(initializer.contains("requestInterceptor") && initializer.contains("isSameOrigin") && initializer.contains("X-XSRF-TOKEN"));
        assertFalse(initializer.contains("HH_AUTH")); // No leer la cookie JWT desdeJS.
        assertFalse(initializer.contains("petstore.swagger.io"));
        var config = JSON.readTree(b.call("GET", "/v3/api-docs/swagger-config", null, null).body());
        assertEquals("/v3/api-docs", config.get("url").asString());
    }
    @Test void openApiDescribeTreceRutasRealesSinJwtNiHashComoInputs() throws Exception {
        var b = new Browser(); b.login("ADMIN");
        var response = b.call("GET", "/v3/api-docs", null, null); assertEquals(200, response.statusCode());
        var spec = JSON.readTree(response.body());
        assertTrue(spec.get("openapi").asString().startsWith("3.")); assertEquals("/", spec.get("servers").get(0).get("url").asString());
        assertEquals(13, spec.get("paths").size());
        assertNotNull(spec.get("components").get("schemas").get("ApiError"));
        var refs = java.util.regex.Pattern.compile("\"[$]ref\"\\s*:\\s*\"(#[^\"]+)\"").matcher(response.body());
        int references = 0;
        while (refs.find()) {
            references++;
            assertFalse(spec.at(refs.group(1).substring(1)).isMissingNode(), "Referencia local rota: " + refs.group(1));
        }
        assertTrue(references > 0, "El control debe examinar referencias reales.");
        assertFalse(response.body().contains("tokenValue")); assertFalse(response.body().contains("passwordHash"));
        assertFalse(response.body().contains("/checkout"));
        var paths = spec.get("paths");
        assertEquals("carritoConsultar", paths.get("/api/v1/carrito").get("get").get("operationId").asString());
        assertEquals("carritoAgregar", paths.get("/api/v1/carrito/lineas").get("post").get("operationId").asString());
        var cartLine = paths.get("/api/v1/carrito/lineas/{productoId}");
        assertEquals(2, cartLine.size());
        assertEquals("carritoFijar", cartLine.get("put").get("operationId").asString());
        assertEquals("carritoEliminar", cartLine.get("delete").get("operationId").asString());
        assertNotNull(cartLine.get("delete").get("responses").get("204"));
        assertNull(cartLine.get("delete").get("responses").get("200"));
        assertTrue(cartLine.get("put").get("description").asString().contains("CSRF obligatorio"));
        assertNotNull(spec.get("components").get("schemas").get("CarritoLineaDto"));
        assertEquals("ordenesLista", paths.get("/api/v1/ordenes").get("get").get("operationId").asString());
        assertEquals(1, paths.get("/api/v1/ordenes").size()); // No operaciones CRUDinventadas.
        assertNotNull(paths.get("/api/v1/auth/logout").get("post").get("responses").get("204"));
        assertNull(paths.get("/api/v1/auth/logout").get("post").get("responses").get("200"));
        var parameters = paths.get("/api/v1/usuarios/me").get("get").get("parameters");
        assertTrue(parameters == null || parameters.isEmpty());
        var login = spec.get("components").get("schemas").get("LoginRequest").get("properties");
        assertEquals("password", login.get("password").get("format").asString());
        assertTrue(login.get("password").get("writeOnly").asBoolean()); assertNull(login.get("passwordUtf8Valid"));
        assertEquals("cookie", spec.get("components").get("securitySchemes").get("cookieAuth").get("in").asString());
    }
    @Test void jwtViejoOAdminInactivoNoReutilizanPermisoDeDocumentacion() throws Exception {
        var b = new Browser(); b.login("ADMIN");
        long id = Objects.requireNonNull(jdbc.queryForObject("SELECT id FROM usuarios WHERE username = 'admin.demo'", Long.class));
        try {
            jdbc.update("UPDATE usuarios SET activo = FALSE WHERE id = ?", id);
            error(b.call("GET", "/v3/api-docs", null, null), 401, "NO_AUTENTICADO");
            error(b.call("GET", "/api/v1/ordenes", null, null), 401, "NO_AUTENTICADO");
        } finally { jdbc.update("UPDATE usuarios SET activo = TRUE WHERE id = ?", id); }
        b.auth("credencial-invalida"); error(b.call("GET", "/swagger-ui/index.html", null, null), 401, "NO_AUTENTICADO");
        assertEquals(200, b.call("GET", "/api/v1/productos", null, null).statusCode());
    }
    @Test void aliasWebjarsNoAbreUnaSegundaEntradaPublica() throws Exception {
        for (String role : List.of("ADMIN", "VENDEDOR", "CLIENTE")) {
            var b = new Browser(); b.login(role);
            error(b.call("GET", "/webjars/swagger-ui/swagger-ui-bundle.js", null, null), 403, "ACCESO_DENEGADO");
        }
    }
    @Test void esquemaV4TieneRelacionesYTotalesCoherentes() {
        assertEquals(2, jdbc.queryForObject("SELECT COUNT(*) FROM ordenes_demo", Integer.class));
        assertEquals(3, jdbc.queryForObject("SELECT COUNT(*) FROM orden_demo_lineas", Integer.class));
        assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM ordenes_demo o WHERE o.total <> (SELECT SUM(l.subtotal) FROM orden_demo_lineas l WHERE l.orden_id = o.id)", Integer.class));
        assertTrue(jdbc.queryForList("SELECT CONSTRAINT_NAME FROM information_schema.TABLE_CONSTRAINTS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'orden_demo_lineas'", String.class)
                .containsAll(List.of("fk_orden_demo_linea_orden", "fk_orden_demo_linea_producto", "uk_orden_demo_linea")));
        assertEquals(List.of("1", "2", "3", "4", "5"), jdbc.queryForList("SELECT version FROM flyway_schema_history WHERE version IS NOT NULL ORDER BY installed_rank", String.class));
    }
    @Test void logoutDeAdminImpideNuevasLecturasDeSwagger() throws Exception {
        var b = new Browser(); b.login("ADMIN"); assertEquals(200, b.call("GET", "/v3/api-docs", null, null).statusCode());
        assertEquals(204, b.call("POST", "/api/v1/auth/logout", b.csrf(), null).statusCode());
        error(b.call("GET", "/v3/api-docs", null, null), 401, "NO_AUTENTICADO");
        error(b.call("GET", "/swagger-ui/index.html", null, null), 401, "NO_AUTENTICADO");
    }
    @Test @Order(990) void swaggerTryItOutEnNavegadorRealMantieneCsrfYCookiesHttpOnly() throws Exception {
        Path script = Path.of("src/test/browser/swagger-ui.mjs").toAbsolutePath(); assertTrue(Files.isRegularFile(script));
        var builder = new ProcessBuilder(Objects.requireNonNullElse(System.getenv("HH_NODE_EXECUTABLE"), "node"), script.toString(), origin).redirectErrorStream(true);
        Process process = builder.start();
        try {
            if (!process.waitFor(150, TimeUnit.SECONDS)) fail("Timeout de prueba navegador; no declarar Try it out verificado.");
            String output = new String(process.getInputStream().readAllBytes(), StandardCharsets.UTF_8);
            assertEquals(0, process.exitValue(), output);
            System.out.println(output.trim()); // Sólo resumen sanitizado, nunca tráfico/credenciales.
            assertTrue(output.contains("\"passed\":true"));
        } finally {
            if (process.isAlive()) {
                process.descendants().forEach(ProcessHandle::destroyForcibly); process.destroyForcibly();
            }
        }
    }
    @Test @Order(999) void reinicioNoDuplicaOrdenesYConservaCatalogoEHistorial() throws Exception {
        var orders = orders(); var lines = lines(); var products = products();
        var history = jdbc.queryForList("SELECT version, checksum, success FROM flyway_schema_history WHERE version IS NOT NULL ORDER BY installed_rank");
        context.close(); start();
        assertEquals(orders, orders()); assertEquals(lines, lines()); assertEquals(products, products());
        assertEquals(history, jdbc.queryForList("SELECT version, checksum, success FROM flyway_schema_history WHERE version IS NOT NULL ORDER BY installed_rank"));
        var b = new Browser(); b.login("VENDEDOR"); assertEquals(200, b.call("GET", "/api/v1/ordenes/DEMO-002", null, null).statusCode());
    }
    static List<Map<String, Object>> orders() { return jdbc.queryForList("SELECT id, fecha, estado, origen, total FROM ordenes_demo ORDER BY id"); }
    static List<Map<String, Object>> lines() { return jdbc.queryForList("SELECT id, orden_id, numero, producto_id, nombre_producto, cantidad, precio_unitario, subtotal FROM orden_demo_lineas ORDER BY id"); }
    static List<Map<String, Object>> products() { return jdbc.queryForList("SELECT id, nombre, precio, precio_oferta, stock FROM productos ORDER BY id"); }
    static void error(HttpResponse<String> response, int status, String code) {
        assertEquals(status, response.statusCode(), response.body());
        assertEquals(code, JSON.readTree(response.body()).get("codigo").asString());
    }
    static final class Browser {
        final CookieManager cookies = new CookieManager(null, CookiePolicy.ACCEPT_ALL);
        final HttpClient client = HttpClient.newBuilder().cookieHandler(cookies).connectTimeout(Duration.ofSeconds(5)).build();
        HttpResponse<String> call(String method, String path, String csrf, String body) throws Exception {
            var builder = HttpRequest.newBuilder(URI.create(origin + path)).timeout(Duration.ofSeconds(20));
            if (csrf != null) builder.header("X-XSRF-TOKEN", csrf);
            if (body != null) builder.header("Content-Type", "application/json");
            return client.send(builder.method(method, body == null ? HttpRequest.BodyPublishers.noBody() : HttpRequest.BodyPublishers.ofString(body)).build(), HttpResponse.BodyHandlers.ofString());
        }
        String csrf() throws Exception {
            var response = call("GET", "/api/v1/auth/csrf", null, null); assertEquals(200, response.statusCode());
            return JSON.readTree(response.body()).get("token").asString();
        }
        void login(String role) throws Exception {
            String username = switch (role) { case "ADMIN" -> "admin.demo"; case "VENDEDOR" -> "vendedor.demo"; default -> "cliente.demo"; };
            String password = Objects.requireNonNull(System.getenv("HH_DEMO_" + role + "_PASSWORD"));
            assertEquals(200, call("POST", "/api/v1/auth/login", csrf(), JSON.writeValueAsString(Map.of("username", username, "password", password))).statusCode());
        }
        void auth(String value) {
            cookies.getCookieStore().removeAll(); var cookie = new HttpCookie("HH_AUTH", value); cookie.setVersion(0); cookie.setPath("/"); cookies.getCookieStore().add(URI.create(origin), cookie);
        }
    }
}
