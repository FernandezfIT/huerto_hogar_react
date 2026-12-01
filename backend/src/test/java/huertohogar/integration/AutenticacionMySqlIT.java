package huertohogar.integration;

import cl.huertohogar.backend.HuertoHogarApplication;
import cl.huertohogar.backend.security.cookie.JwtCookieTokens;
import java.net.*;
import java.net.http.*;
import java.time.*;
import java.util.*;
import java.util.concurrent.CompletableFuture;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.parallel.Execution;
import org.junit.jupiter.api.parallel.ExecutionMode;
import org.springframework.boot.SpringApplication;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.context.annotation.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import tools.jackson.databind.json.JsonMapper;
import static org.junit.jupiter.api.Assertions.*;

/** App real + MySQLtest persistente. Sólo el reloj es sustituido; sin decoder/repositorios/providers simulados. */
@Execution(ExecutionMode.SAME_THREAD)
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
class AutenticacionMySqlIT {
    private static final Instant BASE = Instant.now().truncatedTo(java.time.temporal.ChronoUnit.SECONDS);
    private static final JsonMapper JSON = JsonMapper.builder().build();
    private static ConfigurableApplicationContext context;
    private static JdbcTemplate jdbc;
    private static MutableClock clock;
    private static JwtCookieTokens tokens;
    private static String origin;

    @BeforeAll static void initialize() {
        String url = Objects.requireNonNull(System.getenv("TEST_DB_URL"), "Falta TEST_DB_URL dedicada.");
        assertTrue(url.matches("jdbc:mysql://127\\.0\\.0\\.1:[0-9]+/huerto_hogar_test(?:\\?.*)?"));
        assertEquals("huerto_test", System.getenv("TEST_DB_USER"));
        start();
    }
    static void start() {
        context = new SpringApplication(HuertoHogarApplication.class, TestClockConfiguration.class).run(
                "--spring.profiles.active=test,demo", "--server.address=127.0.0.1", "--server.port=0",
                "--hh.security.cookie-secure=false", "--spring.main.banner-mode=off");
        jdbc = context.getBean(JdbcTemplate.class);
        clock = context.getBean(MutableClock.class);
        tokens = context.getBean(JwtCookieTokens.class);
        origin = "http://127.0.0.1:" + Objects.requireNonNull(context.getEnvironment().getProperty("local.server.port"));
    }
    @AfterAll static void stop() { if (context != null) context.close(); }
    @BeforeEach void resetClock() { clock.set(BASE); }

    @Test void esquemaRolesYHashesRealesSinCuentasInvitado() {
        assertEquals(List.of("ADMIN", "CLIENTE", "INVITADO", "VENDEDOR"), jdbc.queryForList("SELECT nombre FROM roles ORDER BY nombre", String.class));
        assertEquals(3, jdbc.queryForObject("SELECT COUNT(*) FROM usuarios", Integer.class));
        assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM usuarios WHERE rol = 'INVITADO'", Integer.class));
        PasswordEncoder encoder = context.getBean(PasswordEncoder.class);
        for (String role : List.of("ADMIN", "VENDEDOR", "CLIENTE")) {
            String hash = jdbc.queryForObject("SELECT password_hash FROM usuarios WHERE username = ?", String.class, username(role));
            assertNotNull(hash); assertTrue(hash.startsWith("$2a$12$") || hash.startsWith("$2b$12$"));
            assertTrue(encoder.matches(password(role), hash));
            assertFalse(hash.equals(password(role)));
        }
        assertTrue(jdbc.queryForList("SELECT CONSTRAINT_NAME FROM information_schema.TABLE_CONSTRAINTS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'usuarios'", String.class)
                .containsAll(List.of("PRIMARY", "uk_usuarios_username", "fk_usuarios_rol", "ck_usuarios_rol_autenticado")));
        assertEquals(1, context.getBeansOfType(SecurityFilterChain.class).size());
    }

    @Test void tresRolesLoginIdentidadCookieYDtoSinSecretos() throws Exception {
        for (String role : List.of("ADMIN", "VENDEDOR", "CLIENTE")) {
            var b = new Browser();
            var response = b.login(role);
            var identity = JSON.readTree(response.body());
            assertEquals(username(role), identity.get("username").asString());
            assertEquals(role, identity.get("rol").asString());
            long id = identity.get("id").asLong();
            assertEquals(userId(role), id);
            assertEquals(String.valueOf(id), tokens.decoder().decode(b.authToken()).getSubject());
            assertTrue(Instant.parse(identity.get("expiraEn").asString()).isAfter(BASE));
            assertFalse(response.body().contains(b.authToken()));
            assertFalse(response.body().contains(password(role)));
            assertFalse(response.body().contains("password"));
            String header = response.headers().allValues("set-cookie").stream().filter(x -> x.startsWith("HH_AUTH=")).findFirst().orElseThrow();
            assertTrue(header.contains("HttpOnly") && header.contains("SameSite=Strict") && header.contains("Path=/") && !header.contains("Domain="));
            b.reload();
            assertEquals(response.body(), b.call("GET", "/usuarios/me", null, null).body());
            assertFalse(b.cookies.getCookieStore().getCookies().stream().anyMatch(c -> c.getName().equals("JSESSIONID")));
        }
    }

    @Test void passwordIncorrectaYUsernameAusenteSon401GenericoSinCookieNueva() throws Exception {
        var b = new Browser(); String csrf = b.csrf();
        String invalid = JSON.writeValueAsString(Map.of("username", "cliente.demo", "password", "clave-incorrecta"));
        var wrong = b.call("POST", "/auth/login", csrf, invalid);
        error(wrong, 401, "NO_AUTENTICADO");
        var missing = b.call("POST", "/auth/login", csrf, JSON.writeValueAsString(Map.of("username", "ausente.demo", "password", "clave-incorrecta")));
        error(missing, 401, "NO_AUTENTICADO");
        assertEquals(wrong.body(), missing.body());
        assertFalse(wrong.headers().allValues("set-cookie").stream().anyMatch(x -> x.startsWith("HH_AUTH=")));
        assertNull(b.authToken());
    }

    @Test void entradaInvalidaYPasswordUtf8ExcesivaSon400() throws Exception {
        var b = new Browser(); String csrf = b.csrf();
        for (String input : List.of("{", "{\"username\":\"\",\"password\":\"\"}",
                JSON.writeValueAsString(Map.of("username", "cliente.demo", "password", "ñ".repeat(40))))) {
            error(b.call("POST", "/auth/login", csrf, input), 400, "ENTRADA_INVALIDA");
        }
        assertNull(b.authToken());
    }

    @Test void rolEIdDelBodyNoElevanCredencialesCliente() throws Exception {
        var b = new Browser();
        var response = b.call("POST", "/auth/login", b.csrf(), JSON.writeValueAsString(Map.of(
                "username", "CLIENTE.DEMO", "password", password("CLIENTE"), "rol", "ADMIN", "id", userId("ADMIN"))));
        assertEquals(200, response.statusCode());
        assertEquals("CLIENTE", JSON.readTree(response.body()).get("rol").asString());
        assertEquals(userId("CLIENTE"), JSON.readTree(response.body()).get("id").asLong());
    }

    @Test void jwtValidoSinCsrfNoRenuevaNiCierraNiPermiteLogin() throws Exception {
        var b = new Browser(); b.login("CLIENTE"); String auth = b.authToken(); b.csrf();
        for (String path : List.of("/auth/renovar", "/auth/logout", "/auth/login")) {
            var response = b.call("POST", path, null, null);
            error(response, 403, "CSRF_INVALIDO");
            assertFalse(response.headers().allValues("set-cookie").stream().anyMatch(x -> x.startsWith("HH_AUTH=")));
            assertEquals(auth, b.authToken());
        }
        error(b.call("POST", "/auth/renovar", "incorrecto", null), 403, "CSRF_INVALIDO");
        assertEquals(200, b.call("GET", "/usuarios/me", null, null).statusCode());
    }

    @Test void loginRotaCsrfYCookieSolaNoSustituyeCabecera() throws Exception {
        var b = new Browser(); String old = b.csrf();
        assertEquals(200, b.call("POST", "/auth/login", old, credentials("CLIENTE")).statusCode());
        error(b.call("POST", "/auth/renovar", old, null), 403, "CSRF_INVALIDO");
        String current = b.csrf(); assertNotEquals(old, current);
        assertEquals(200, b.call("POST", "/auth/renovar", current, null).statusCode());
    }

    @Test void renovarConservaCuentaOrigenYLimiteAbsoluto() throws Exception {
        var b = new Browser(); b.login("CLIENTE"); String csrf = b.csrf();
        for (int minutes : List.of(25, 50, 75, 100)) {
            clock.set(BASE.plusSeconds(minutes * 60L));
            var response = b.call("POST", "/auth/renovar", csrf, null);
            assertEquals(200, response.statusCode());
            assertEquals(userId("CLIENTE"), JSON.readTree(response.body()).get("id").asLong());
            var jwt = tokens.decoder().decode(b.authToken());
            assertEquals(BASE.getEpochSecond(), ((Number) jwt.getClaim("auth_time")).longValue());
            assertEquals(BASE.plusSeconds(7200).getEpochSecond(), ((Number) jwt.getClaim("session_exp")).longValue());
        }
        assertEquals(BASE.plusSeconds(7200), tokens.decoder().decode(b.authToken()).getExpiresAt());
        clock.set(BASE.plusSeconds(7200));
        error(b.call("GET", "/usuarios/me", null, null), 401, "NO_AUTENTICADO");
        error(b.call("POST", "/auth/renovar", csrf, null), 401, "NO_AUTENTICADO");
    }

    @Test void peticionesConcurrentesNoRotanCsrfPorAutenticacion() throws Exception {
        var b = new Browser(); b.login("CLIENTE"); String csrf = b.csrf();
        for (String method : List.of("GET", "POST")) {
            var requests = new ArrayList<CompletableFuture<HttpResponse<String>>>();
            for (int i = 0; i < 8; i++) requests.add(b.client.sendAsync(b.request(method, method.equals("GET") ? "/usuarios/me" : "/auth/renovar", csrf, null), HttpResponse.BodyHandlers.ofString()));
            for (var request : requests) {
                var response = request.join(); assertEquals(200, response.statusCode());
                assertTrue(response.headers().allValues("set-cookie").stream().noneMatch(x -> x.startsWith("XSRF-TOKEN=")));
                assertEquals("CLIENTE", JSON.readTree(response.body()).get("rol").asString());
            }
        }
        assertEquals(csrf, b.csrf());
        assertFalse(b.cookies.getCookieStore().getCookies().stream().anyMatch(c -> c.getName().equals("JSESSIONID")));
    }

    @Test void jwtFirmadoNoBastaSiCuentaNoExisteORolNoCoincide() throws Exception {
        for (String value : List.of(tokens.issue("999999999999", "ADMIN").value(),
                tokens.issue(String.valueOf(userId("CLIENTE")), "ADMIN").value(), tokens.issue("admin.demo", "ADMIN").value())) {
            var b = new Browser(); b.auth(value);
            error(b.call("GET", "/usuarios/me", null, null), 401, "NO_AUTENTICADO");
        }
    }

    @Test void cuentaInactivaOCambioDeRolInvalidanJwtAnterior() throws Exception {
        var b = new Browser(); b.login("CLIENTE"); long id = userId("CLIENTE"); String csrf = b.csrf();
        try {
            jdbc.update("UPDATE usuarios SET activo = FALSE WHERE id = ?", id);
            error(b.call("GET", "/usuarios/me", null, null), 401, "NO_AUTENTICADO");
            error(b.call("POST", "/auth/renovar", csrf, null), 401, "NO_AUTENTICADO");
            error(b.call("POST", "/auth/login", csrf, credentials("CLIENTE")), 401, "NO_AUTENTICADO");
            jdbc.update("UPDATE usuarios SET activo = TRUE, rol = 'VENDEDOR' WHERE id = ?", id);
            error(b.call("GET", "/usuarios/me", null, null), 401, "NO_AUTENTICADO");
            var response = b.call("POST", "/auth/login", csrf, credentials("CLIENTE"));
            assertEquals(200, response.statusCode());
            assertEquals("VENDEDOR", JSON.readTree(response.body()).get("rol").asString());
        } finally { jdbc.update("UPDATE usuarios SET activo = TRUE, rol = 'CLIENTE' WHERE id = ?", id); }
    }

    @Test void firmaAlteradaEs401YNoHayFallbackAuthorization() throws Exception {
        var b = new Browser(); b.login("ADMIN"); String value = b.authToken();
        String[] parts = value.split("\\.");
        b.auth(parts[0] + "." + parts[1] + "." + (parts[2].charAt(0) == 'A' ? 'B' : 'A') + parts[2].substring(1));
        error(b.call("GET", "/usuarios/me", null, null), 401, "NO_AUTENTICADO");
        assertEquals(200, b.call("GET", "/productos", null, null).statusCode());
        var header = HttpRequest.newBuilder(URI.create(origin + "/api/v1/usuarios/me")).header("Authorization", "Bearer " + value).build();
        error(HttpClient.newHttpClient().send(header, HttpResponse.BodyHandlers.ofString()), 401, "NO_AUTENTICADO");
    }

    @Test void expiradoPermiteBootstrapNuevoLoginYLogoutSinExclusionCsrf() throws Exception {
        var b = new Browser(); b.login("CLIENTE"); clock.set(BASE.plusSeconds(1800));
        error(b.call("GET", "/usuarios/me", null, null), 401, "NO_AUTENTICADO");
        error(b.call("POST", "/auth/renovar", b.csrf(), null), 401, "NO_AUTENTICADO");
        assertNotNull(b.authToken());
        b.login("CLIENTE");
        assertEquals(BASE.plusSeconds(1800).getEpochSecond(), ((Number) tokens.decoder().decode(b.authToken()).getClaim("auth_time")).longValue());
        clock.set(BASE.plusSeconds(3600));
        assertEquals(204, b.call("POST", "/auth/logout", b.csrf(), null).statusCode());
        assertNull(b.authToken());
        error(b.call("GET", "/usuarios/me", null, null), 401, "NO_AUTENTICADO");
    }

    @Test void logoutLimpiaClientePeroNoRevocaJwtCopiado() throws Exception {
        var b = new Browser(); b.login("ADMIN"); String copy = b.authToken();
        assertEquals(204, b.call("POST", "/auth/logout", b.csrf(), null).statusCode());
        assertNull(b.authToken());
        error(b.call("GET", "/usuarios/me", null, null), 401, "NO_AUTENTICADO");
        var external = new Browser(); external.auth(copy);
        assertEquals(200, external.call("GET", "/usuarios/me", null, null).statusCode());
    }

    @Test void noSeHabilitaCrudDeUsuariosProductosORutasDeCarritoNoAcordadas() throws Exception {
        var b = new Browser(); b.login("ADMIN"); String csrf = b.csrf();
        var before = jdbc.queryForList("SELECT id, precio, stock FROM productos ORDER BY id");
        for (String path : List.of("/productos", "/usuarios", "/carrito", "/carrito/vaciar", "/carrito/lineas/FR001"))
            error(b.call("POST", path, csrf, "{}"), 403, "ACCESO_DENEGADO");
        error(b.call("PATCH", "/carrito/lineas/FR001", csrf, "{}"), 403, "ACCESO_DENEGADO");
        error(b.call("POST", "/carrito/lineas", csrf, "{}"), 400, "ENTRADA_INVALIDA");
        error(b.call("GET", "/usuarios", null, null), 403, "ACCESO_DENEGADO");
        assertEquals(before, jdbc.queryForList("SELECT id, precio, stock FROM productos ORDER BY id"));
        assertEquals(3, jdbc.queryForObject("SELECT COUNT(*) FROM usuarios", Integer.class));
    }

    @Test @Order(999) void reinicioConservaIdsHashesMigracionesYJwtConMismaClave() throws Exception {
        var b = new Browser(); b.login("CLIENTE");
        var before = accountSnapshot();
        var migrations = jdbc.queryForList("SELECT version, checksum, success FROM flyway_schema_history WHERE version IS NOT NULL ORDER BY installed_rank");
        context.close(); start();
        assertTrue(before.equals(accountSnapshot()), "Reinicio alteró cuentas/hashes."); // No imprimir hashes si falla.
        assertEquals(migrations, jdbc.queryForList("SELECT version, checksum, success FROM flyway_schema_history WHERE version IS NOT NULL ORDER BY installed_rank"));
        assertEquals(200, b.call("GET", "/usuarios/me", null, null).statusCode());
    }

    static List<Map<String, Object>> accountSnapshot() { return jdbc.queryForList("SELECT id, username, password_hash, rol, activo FROM usuarios ORDER BY id"); }
    static long userId(String role) { return Objects.requireNonNull(jdbc.queryForObject("SELECT id FROM usuarios WHERE username = ?", Long.class, username(role))); }
    static String username(String role) { return switch (role) { case "ADMIN" -> "admin.demo"; case "VENDEDOR" -> "vendedor.demo"; default -> "cliente.demo"; }; }
    static String password(String role) { return Objects.requireNonNull(System.getenv("HH_DEMO_" + role + "_PASSWORD"), "Falta secreto demo de test."); }
    static String credentials(String role) { return JSON.writeValueAsString(Map.of("username", username(role), "password", password(role))); }
    static void error(HttpResponse<String> response, int status, String code) {
        assertEquals(status, response.statusCode(), response.body());
        assertTrue(response.headers().firstValue("content-type").orElse("").contains("application/json"));
        assertEquals(code, JSON.readTree(response.body()).get("codigo").asString());
        assertFalse(response.body().contains("stackTrace"));
    }

    @Configuration(proxyBeanMethods = false)
    static class TestClockConfiguration { @Bean @Primary MutableClock integrationClock() { return new MutableClock(); } }
    static final class MutableClock extends Clock {
        private volatile Instant now = BASE;
        void set(Instant instant) { now = instant; }
        @Override public ZoneId getZone() { return ZoneOffset.UTC; }
        @Override public Clock withZone(ZoneId zone) { return this; }
        @Override public Instant instant() { return now; }
    }
    static final class Browser {
        final CookieManager cookies = new CookieManager(null, CookiePolicy.ACCEPT_ALL);
        HttpClient client;
        Browser() { reload(); }
        void reload() { client = HttpClient.newBuilder().cookieHandler(cookies).connectTimeout(Duration.ofSeconds(5)).build(); }
        HttpRequest request(String method, String path, String csrf, String body) {
            var builder = HttpRequest.newBuilder(URI.create(origin + "/api/v1" + path)).timeout(Duration.ofSeconds(15)).header("Accept", "application/json");
            if (csrf != null) builder.header("X-XSRF-TOKEN", csrf);
            if (body != null) builder.header("Content-Type", "application/json");
            return builder.method(method, body == null ? HttpRequest.BodyPublishers.noBody() : HttpRequest.BodyPublishers.ofString(body)).build();
        }
        HttpResponse<String> call(String method, String path, String csrf, String body) throws Exception { return client.send(request(method, path, csrf, body), HttpResponse.BodyHandlers.ofString()); }
        String csrf() throws Exception {
            var response = call("GET", "/auth/csrf", null, null); assertEquals(200, response.statusCode());
            assertEquals("X-XSRF-TOKEN", JSON.readTree(response.body()).get("headerName").asString());
            return JSON.readTree(response.body()).get("token").asString();
        }
        HttpResponse<String> login(String role) throws Exception {
            var response = call("POST", "/auth/login", csrf(), credentials(role)); assertEquals(200, response.statusCode(), response.body()); return response;
        }
        String authToken() { return cookies.getCookieStore().getCookies().stream().filter(c -> c.getName().equals("HH_AUTH")).map(HttpCookie::getValue).findFirst().orElse(null); }
        void auth(String value) {
            cookies.getCookieStore().getCookies().stream().filter(c -> c.getName().equals("HH_AUTH")).toList().forEach(c -> cookies.getCookieStore().remove(URI.create(origin), c));
            var cookie = new HttpCookie("HH_AUTH", value); cookie.setVersion(0); cookie.setPath("/"); cookies.getCookieStore().add(URI.create(origin), cookie);
        }
    }
}
