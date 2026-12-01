package huertohogar.integration;

import cl.huertohogar.backend.HuertoHogarApplication;
import java.net.*;
import java.net.http.*;
import java.time.Duration;
import java.util.*;
import java.util.concurrent.*;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.parallel.Execution;
import org.junit.jupiter.api.parallel.ExecutionMode;
import org.springframework.boot.SpringApplication;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.jdbc.core.JdbcTemplate;
import tools.jackson.databind.json.JsonMapper;
import static org.junit.jupiter.api.Assertions.*;

/** HTTP/App/JWT/CSRF/MySQL reales. Sólo fixtures propios, sin reset de cuentas/carritos demo. */
@Execution(ExecutionMode.SAME_THREAD)
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
class CarritoMySqlIT {
    static final JsonMapper JSON = JsonMapper.builder().build();
    static ConfigurableApplicationContext context; static JdbcTemplate jdbc; static CarritoFixtures fixtures; static String origin;
    @BeforeAll static void start() {
        assertTrue(Objects.requireNonNull(System.getenv("TEST_DB_URL")).matches("jdbc:mysql://127\\.0\\.0\\.1:[0-9]+/huerto_hogar_test(?:\\?.*)?"));
        assertEquals("huerto_test", System.getenv("TEST_DB_USER"));
        startApp(); fixtures = new CarritoFixtures(context);
    }
    static void startApp() {
        context = new SpringApplication(HuertoHogarApplication.class).run("--spring.profiles.active=test,demo", "--server.address=127.0.0.1", "--server.port=0", "--hh.security.cookie-secure=false", "--spring.main.banner-mode=off");
        jdbc = context.getBean(JdbcTemplate.class); origin = "http://127.0.0.1:" + context.getEnvironment().getProperty("local.server.port");
    }
    @AfterAll static void stop() { try { if (fixtures != null) fixtures.close(); } finally { if (context != null) context.close(); } }
    @BeforeEach void clearFixturesOnly() { for (String key : List.of("ADMIN", "CLIENTE", "CLIENTE2", "VENDEDOR")) fixtures.clearOwnCart(key); }
    Browser login(String key) throws Exception { var browser = new Browser(); browser.login(key); return browser; }
    static void error(HttpResponse<String> response, int status, String code) {
        assertEquals(status, response.statusCode(), response.body()); assertEquals(code, JSON.readTree(response.body()).get("codigo").asString());
    }
    static int headers(String key) { return jdbc.queryForObject("SELECT COUNT(*) FROM carritos WHERE usuario_id=?", Integer.class, fixtures.account(key).id()); }

    @Test void getVacioNoCreaFilasNiAceptaOtroPropietarioEnQuery() throws Exception {
        var b = login("CLIENTE"); var response = b.call("GET", "/carrito?usuarioId=" + fixtures.account("ADMIN").id(), null, null);
        assertEquals(200, response.statusCode()); var body = JSON.readTree(response.body());
        assertEquals(0, body.get("lineas").size()); assertEquals(0, body.get("total").asInt()); assertEquals(0, headers("CLIENTE"));
        assertTrue(response.headers().firstValue("cache-control").orElse("").contains("no-store"));
        assertFalse(response.body().contains("usuarioId")); assertFalse(response.body().contains("password"));
    }
    @Test void postDuplicaCantidadNoLineaYUsaOfertaDelServidor() throws Exception {
        var b = login("CLIENTE"); String csrf = b.csrf();
        assertEquals(200, b.call("POST", "/carrito/lineas", csrf, add("FR001", 1)).statusCode());
        var response = b.call("POST", "/carrito/lineas", csrf, add("FR001", 2)); assertEquals(200, response.statusCode());
        var body = JSON.readTree(response.body()); assertEquals(1, body.get("lineas").size()); assertEquals(3, body.get("totalUnidades").asInt()); assertEquals(2970, body.get("total").asInt());
        assertEquals(990, body.get("lineas").get(0).get("precioUnitario").asInt()); assertEquals(1, headers("CLIENTE"));
    }
    @Test void putEsAbsolutoYDelete204Idempotente() throws Exception {
        var b = login("ADMIN"); String csrf = b.csrf();
        error(b.call("PUT", "/carrito/lineas/FR001", csrf, "{\"cantidad\":2}"), 404, "RECURSO_NO_ENCONTRADO");
        assertEquals(204, b.call("DELETE", "/carrito/lineas/FR001", csrf, null).statusCode()); assertEquals(0, headers("ADMIN"));
        b.call("POST", "/carrito/lineas", csrf, add("FR001", 3));
        var changed = b.call("PUT", "/carrito/lineas/FR001", csrf, "{\"cantidad\":2}"); assertEquals(200, changed.statusCode()); assertEquals(2, JSON.readTree(changed.body()).get("totalUnidades").asInt());
        for (int i = 0; i < 2; i++) { var deleted = b.call("DELETE", "/carrito/lineas/FR001", csrf, null); assertEquals(204, deleted.statusCode()); assertEquals("", deleted.body()); }
        assertEquals(0, JSON.readTree(b.call("GET", "/carrito", null, null).body()).get("lineas").size());
    }
    @Test void cuerposFraccionTextoBooleanNullCeroYOverflowSon400SinCrear() throws Exception {
        var b = login("CLIENTE"); String csrf = b.csrf();
        for (String qty : List.of("1.5", "1.0", "\"1\"", "true", "null", "0", "-1", "2147483648"))
            error(b.call("POST", "/carrito/lineas", csrf, "{\"productoId\":\"FR001\",\"cantidad\":" + qty + "}"), 400, "ENTRADA_INVALIDA");
        for (String body : List.of("{", "{}", "{\"productoId\":1,\"cantidad\":1}")) error(b.call("POST", "/carrito/lineas", csrf, body), 400, "ENTRADA_INVALIDA");
        assertEquals(0, headers("CLIENTE"));
    }
    @Test void propietarioImportesYRolesDelBodySeRechazanSinMutacion() throws Exception {
        var b = login("CLIENTE"); String csrf = b.csrf();
        for (String field : List.of("usuarioId", "carritoId", "rol", "precio", "subtotal"))
            error(b.call("POST", "/carrito/lineas", csrf, "{\"productoId\":\"FR001\",\"cantidad\":1,\"" + field + "\":1}"), 400, "ENTRADA_INVALIDA");
        assertEquals(0, headers("CLIENTE")); assertEquals(0, headers("ADMIN"));
    }
    @Test void inexistente404YStockInsuficiente409SinEstadoParcial() throws Exception {
        var b = login("CLIENTE"); String csrf = b.csrf();
        error(b.call("POST", "/carrito/lineas", csrf, add("NO-EXISTE", 1)), 404, "RECURSO_NO_ENCONTRADO");
        error(b.call("POST", "/carrito/lineas", csrf, add("FR001", 151)), 409, "STOCK_INSUFICIENTE"); assertEquals(0, headers("CLIENTE"));
        b.call("POST", "/carrito/lineas", csrf, add("FR001", 2));
        error(b.call("PUT", "/carrito/lineas/FR001", csrf, "{\"cantidad\":151}"), 409, "STOCK_INSUFICIENTE");
        assertEquals(2, JSON.readTree(b.call("GET", "/carrito", null, null).body()).get("totalUnidades").asInt());
    }
    @Test void dosClientesYAdminNuncaLeenNiModificanFilasAjenas() throws Exception {
        var a = login("CLIENTE"); var b = login("CLIENTE2"); var admin = login("ADMIN");
        a.call("POST", "/carrito/lineas", a.csrf(), add("FR001", 2));
        for (Browser other : List.of(b, admin)) {
            assertEquals(0, JSON.readTree(other.call("GET", "/carrito", null, null).body()).get("lineas").size());
            error(other.call("PUT", "/carrito/lineas/FR001", other.csrf(), "{\"cantidad\":9}"), 404, "RECURSO_NO_ENCONTRADO");
            assertEquals(204, other.call("DELETE", "/carrito/lineas/FR001", other.csrf(), null).statusCode());
        }
        assertEquals(2, JSON.readTree(a.call("GET", "/carrito", null, null).body()).get("totalUnidades").asInt());
    }
    @Test void anonimoYVendedorNoUsanNingunaOperacion() throws Exception {
        var guest = new Browser(); var seller = login("VENDEDOR");
        error(guest.call("GET", "/carrito", null, null), 401, "NO_AUTENTICADO");
        for (String method : List.of("POST", "PUT", "DELETE")) {
            String path = method.equals("POST") ? "/carrito/lineas" : "/carrito/lineas/FR001";
            String body = method.equals("POST") ? add("FR001", 1) : method.equals("PUT") ? "{\"cantidad\":1}" : null;
            error(guest.call(method, path, guest.csrf(), body), 401, "NO_AUTENTICADO");
            error(seller.call(method, path, seller.csrf(), body), 403, "ACCESO_DENEGADO");
        }
        error(seller.call("GET", "/carrito", null, null), 403, "ACCESO_DENEGADO"); assertEquals(0, headers("VENDEDOR"));
    }
    @Test void jwtValidoSinCsrfOConIncorrectoNoMuta() throws Exception {
        var b = login("CLIENTE"); b.csrf();
        for (String method : List.of("POST", "PUT", "DELETE")) {
            String path = method.equals("POST") ? "/carrito/lineas" : "/carrito/lineas/FR001";
            for (String token : Arrays.asList(null, "incorrecto")) error(b.call(method, path, token, method.equals("POST") ? add("FR001", 1) : null), 403, "CSRF_INVALIDO");
        }
        assertEquals(0, headers("CLIENTE"));
    }
    @Test void postConcurrentePrimerCarritoNoPierdeSumasNiDuplicaFilas() throws Exception {
        var b = login("CLIENTE"); String csrf = b.csrf();
        var requests = new ArrayList<CompletableFuture<HttpResponse<String>>>();
        for (int i = 0; i < 8; i++) requests.add(b.client.sendAsync(b.request("POST", "/carrito/lineas", csrf, add("FR001", 1)), HttpResponse.BodyHandlers.ofString()));
        for (var request : requests) assertEquals(200, request.join().statusCode());
        var body = JSON.readTree(b.call("GET", "/carrito", null, null).body()); assertEquals(8, body.get("totalUnidades").asInt()); assertEquals(1, body.get("lineas").size()); assertEquals(1, headers("CLIENTE"));
        assertEquals(1, jdbc.queryForObject("SELECT COUNT(*) FROM carrito_lineas l JOIN carritos c ON c.id=l.carrito_id WHERE c.usuario_id=?", Integer.class, fixtures.account("CLIENTE").id()));
    }
    @Test void concurrenciaConProductosDistintosConservaUnCarritoYAmbasLineas() throws Exception {
        var b = login("CLIENTE2"); String csrf = b.csrf(); var calls = new ArrayList<CompletableFuture<HttpResponse<String>>>();
        for (int i = 0; i < 6; i++) calls.add(b.client.sendAsync(b.request("POST", "/carrito/lineas", csrf, add(i % 2 == 0 ? "FR001" : "FR002", 1)), HttpResponse.BodyHandlers.ofString()));
        for (var call : calls) assertEquals(200, call.join().statusCode());
        var body = JSON.readTree(b.call("GET", "/carrito", null, null).body()); assertEquals(6, body.get("totalUnidades").asInt()); assertEquals(2, body.get("lineas").size()); assertEquals(1, headers("CLIENTE2"));
    }
    @Test void getConStockReducidoAdvierteSinClampearYUsaPrecioActual() throws Exception {
        String product = fixtures.product(); var b = login("CLIENTE"); String csrf = b.csrf();
        assertEquals(200, b.call("POST", "/carrito/lineas", csrf, add(product, 3)).statusCode());
        jdbc.update("UPDATE productos SET stock=0, precio=600, precio_oferta=NULL WHERE id=?", product);
        var dto = JSON.readTree(b.call("GET", "/carrito", null, null).body());
        assertEquals(3, dto.get("totalUnidades").asInt()); assertEquals(1800, dto.get("total").asInt()); assertFalse(dto.get("lineas").get(0).get("disponible").asBoolean()); assertEquals(1, dto.get("advertencias").size());
        error(b.call("POST", "/carrito/lineas", csrf, add(product, 1)), 409, "STOCK_INSUFICIENTE");
        assertEquals(3, jdbc.queryForObject("SELECT l.cantidad FROM carrito_lineas l JOIN carritos c ON c.id=l.carrito_id WHERE c.usuario_id=?", Integer.class, fixtures.account("CLIENTE").id()));
    }
    @Test void logoutYClienteNuevoConservanCarritoPropioEnBD() throws Exception {
        var b = login("CLIENTE"); b.call("POST", "/carrito/lineas", b.csrf(), add("FR001", 2));
        assertEquals(204, b.call("POST", "/auth/logout", b.csrf(), null).statusCode());
        error(b.call("GET", "/carrito", null, null), 401, "NO_AUTENTICADO");
        var reloaded = login("CLIENTE"); assertEquals(2, JSON.readTree(reloaded.call("GET", "/carrito", null, null).body()).get("totalUnidades").asInt());
    }
    @Test void esquemaV5TieneUnicidadFKYCantidadPositiva() {
        assertTrue(jdbc.queryForList("SELECT CONSTRAINT_NAME FROM information_schema.TABLE_CONSTRAINTS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='carrito_lineas'", String.class)
                .containsAll(List.of("uk_carrito_linea_producto", "fk_carrito_linea_carrito", "fk_carrito_linea_producto", "ck_carrito_linea_cantidad")));
        assertTrue(jdbc.queryForList("SELECT CONSTRAINT_NAME FROM information_schema.TABLE_CONSTRAINTS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='carritos'", String.class)
                .containsAll(List.of("uk_carritos_usuario", "fk_carritos_usuario")));
        assertEquals(List.of("1","2","3","4","5"), jdbc.queryForList("SELECT version FROM flyway_schema_history WHERE version IS NOT NULL ORDER BY installed_rank", String.class));
    }
    @Test @Order(999) void reinicioRealConservaCarritoCantidadesYChecksumsSinReseed() throws Exception {
        var b = login("CLIENTE"); assertEquals(200, b.call("POST", "/carrito/lineas", b.csrf(), add("FR001", 2)).statusCode());
        String previous = b.call("GET", "/carrito", null, null).body();
        var history = jdbc.queryForList("SELECT version,checksum,success FROM flyway_schema_history WHERE version IS NOT NULL ORDER BY installed_rank");
        context.close(); startApp(); fixtures.rebind(context);
        assertEquals(history, jdbc.queryForList("SELECT version,checksum,success FROM flyway_schema_history WHERE version IS NOT NULL ORDER BY installed_rank"));
        var after = login("CLIENTE"); assertEquals(previous, after.call("GET", "/carrito", null, null).body());
        assertEquals(1, headers("CLIENTE"));
    }
    static String add(String id, int qty) { return JSON.writeValueAsString(Map.of("productoId", id, "cantidad", qty)); }
    static final class Browser {
        final CookieManager cookies = new CookieManager(null, CookiePolicy.ACCEPT_ALL);
        final HttpClient client = HttpClient.newBuilder().cookieHandler(cookies).connectTimeout(Duration.ofSeconds(5)).build();
        HttpRequest request(String method, String path, String csrf, String body) {
            var b = HttpRequest.newBuilder(URI.create(origin + "/api/v1" + path)).timeout(Duration.ofSeconds(30));
            if (csrf != null) b.header("X-XSRF-TOKEN", csrf);
            if (body != null) b.header("Content-Type", "application/json");
            return b.method(method, body == null ? HttpRequest.BodyPublishers.noBody() : HttpRequest.BodyPublishers.ofString(body)).build();
        }
        HttpResponse<String> call(String method, String path, String csrf, String body) throws Exception { return client.send(request(method,path,csrf,body), HttpResponse.BodyHandlers.ofString()); }
        String csrf() throws Exception { return JSON.readTree(call("GET","/auth/csrf",null,null).body()).get("token").asString(); }
        void login(String key) throws Exception {
            var account = fixtures.account(key);
            var response = call("POST", "/auth/login", csrf(), JSON.writeValueAsString(Map.of("username", account.username(), "password", CarritoFixtures.password(account.role()))));
            assertEquals(200, response.statusCode(), "Login de fixture no confirmado.");
        }
    }
}
