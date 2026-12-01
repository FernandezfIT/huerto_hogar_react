package huertohogar.gate;

import cl.huertohogar.backend.security.cookie.*;
import java.net.*;
import java.net.http.*;
import java.time.*;
import java.util.*;
import java.util.concurrent.CompletableFuture;
import java.util.function.Consumer;
import java.util.stream.Stream;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.parallel.Execution;
import org.junit.jupiter.api.parallel.ExecutionMode;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.boot.SpringApplication;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.security.oauth2.server.resource.web.authentication.BearerTokenAuthenticationFilter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.csrf.CsrfFilter;
import org.springframework.security.web.session.SessionManagementFilter;
import tools.jackson.databind.json.JsonMapper;
import static org.junit.jupiter.api.Assertions.*;

/** Gate HTTP/criptográfico real sin MySQL, sin @WithMockUser y sin decoder simulado. */
@Execution(ExecutionMode.SAME_THREAD)
class C0SecurityGateTest {
    private static final Instant BASE = Instant.now().truncatedTo(java.time.temporal.ChronoUnit.SECONDS);
    private static final JsonMapper JSON = JsonMapper.builder().build();
    private static ConfigurableApplicationContext context;
    private static CookieGateApplication.MutableClock clock;
    private static CookieGateApplication.GateKeys keys;
    private static CookieGateApplication.GateState state;
    private static JwtCookieTokens tokens;
    private static String origin;

    @BeforeAll static void start() {
        context = new SpringApplication(CookieGateApplication.class).run("--spring.config.name=c0-gate", "--server.address=127.0.0.1",
                "--server.port=0", "--server.compression.enabled=false", "--spring.main.banner-mode=off");
        clock = context.getBean(CookieGateApplication.MutableClock.class);
        keys = context.getBean(CookieGateApplication.GateKeys.class);
        state = context.getBean(CookieGateApplication.GateState.class);
        tokens = context.getBean(JwtCookieTokens.class);
        origin = "http://127.0.0.1:" + Objects.requireNonNull(context.getEnvironment().getProperty("local.server.port"));
    }
    @AfterAll static void stop() { if (context != null) context.close(); }
    @BeforeEach void reset() { clock.set(BASE); state.reset(); }

    @Test void claveBase64InvalidaOCortaSeRechaza() {
        assertThrows(IllegalArgumentException.class, () -> new JwtCookieTokens("!", clock));
        assertThrows(IllegalArgumentException.class, () -> new JwtCookieTokens(Base64.getEncoder().encodeToString(new byte[16]), clock));
    }

    @Test void emisionExigeIdentidadYRolConocido() {
        assertThrows(IllegalArgumentException.class, () -> tokens.issue("demo", null));
        assertThrows(IllegalArgumentException.class, () -> tokens.issue("demo", "INVITADO"));
        assertThrows(IllegalArgumentException.class, () -> tokens.issue(" ", "ADMIN"));
    }

    @Test void cookiesSecureSeActivanAlSeleccionarTransporteHttps() {
        var transport = new CookieAuthTransport(true, clock);
        var response = new org.springframework.mock.web.MockHttpServletResponse();
        var request = new org.springframework.mock.web.MockHttpServletRequest();
        transport.writeAuth(response, tokens.issue("demo", "CLIENTE"));
        transport.rotateCsrf(request, response);
        assertTrue(response.getHeaders("Set-Cookie").stream().anyMatch(x -> x.startsWith("HH_AUTH=") && x.contains("Secure") && x.contains("HttpOnly") && x.contains("SameSite=Strict") && !x.contains("Domain=")));
        // El mock no serializa atributos arbitrarios de jakarta Cookie como Tomcat11.
        // Inspeccionar su API aquí; el test de bootstrap comprueba SameSite en HTTPreal.
        var csrf = response.getCookie("XSRF-TOKEN");
        assertNotNull(csrf);
        assertTrue(csrf.getSecure());
        assertFalse(csrf.isHttpOnly());
        assertEquals("Strict", csrf.getAttribute("SameSite"));
        assertEquals("/", csrf.getPath());
        assertNull(csrf.getDomain());
    }

    @Test void jwtInvalidoConCsrfValidoTampocoPuedeMutar() throws Exception {
        var b = new Browser(); String csrf = b.csrf(); b.auth("token-invalido");
        assertError(b.call("POST", "/c0/escritura", csrf, null), 401, "NO_AUTENTICADO");
        assertEquals(0, state.writes.get());
    }

    @Test void cookieJwtVencidaNoBloqueaNuevoLoginSinLogoutPrevio() throws Exception {
        var b = new Browser(); b.login("CLIENTE"); clock.set(BASE.plusSeconds(1800));
        assertError(b.call("GET", "/usuarios/me", null, null), 401, "NO_AUTENTICADO");
        assertNotNull(b.authToken()); // El cliente conserva la cookie; su JWT está vencido según servidor.
        b.login("ADMIN");
        var me = b.call("GET", "/usuarios/me", null, null);
        assertEquals(200, me.statusCode());
        assertEquals("ADMIN", JSON.readTree(me.body()).get("rol").asString());
    }

    @Test void cadenaTieneUnSoloBearerDespuesDeCsrfYSinSessionManagement() {
        assertEquals(1, context.getBeansOfType(SecurityFilterChain.class).size());
        var filters = context.getBean(SecurityFilterChain.class).getFilters();
        assertEquals(1, filters.stream().filter(BearerTokenAuthenticationFilter.class::isInstance).count());
        assertFalse(filters.stream().anyMatch(SessionManagementFilter.class::isInstance));
        int csrf = -1, bearer = -1;
        for (int i = 0; i < filters.size(); i++) {
            if (filters.get(i) instanceof CsrfFilter) csrf = i;
            if (filters.get(i) instanceof BearerTokenAuthenticationFilter) bearer = i;
        }
        assertTrue(csrf >= 0 && bearer > csrf);
        assertEquals(0, context.getBeansOfType(BearerTokenAuthenticationFilter.class).size(), "No registrar además como filtroServlet.");
    }

    @Test void cookieHttpOnlySinTokenEnJsonYRecargaSinHttpSession() throws Exception {
        var browser = new Browser();
        var response = browser.login("CLIENTE");
        String cookie = response.headers().allValues("set-cookie").stream().filter(x -> x.startsWith("HH_AUTH=")).findFirst().orElseThrow();
        assertTrue(cookie.contains("HttpOnly"));
        assertTrue(cookie.contains("Path=/"));
        assertTrue(cookie.contains("SameSite=Strict"));
        assertFalse(cookie.contains("Domain="));
        assertFalse(cookie.contains("Secure"), "Excepción sólo del gate HTTPloopback.");
        assertFalse(response.body().contains(browser.authToken()));
        assertFalse(response.body().contains("accessToken"));
        var stored = browser.cookies.getCookieStore().getCookies().stream().filter(c -> c.getName().equals("HH_AUTH")).findFirst().orElseThrow();
        assertTrue(stored.getMaxAge() > 0 && stored.getMaxAge() <= 1800);
        browser.reload(); // cliente nuevo, mismas cookies; no identidad o JWT almacenado por JavaScript.
        var me = browser.call("GET", "/usuarios/me", null, null);
        assertEquals(200, me.statusCode());
        assertEquals("CLIENTE", JSON.readTree(me.body()).get("rol").asString());
        assertFalse(JSON.readTree(me.body()).get("sesionHttp").asBoolean());
        assertFalse(browser.cookies.getCookieStore().getCookies().stream().anyMatch(c -> c.getName().equals("JSESSIONID")));
    }

    @Test void csrfCookieEsLegibleDistintaYBootstrapNoReflejaEntrada() throws Exception {
        var b = new Browser();
        var response = b.call("GET", "/auth/csrf?token=VALOR-REFLEJADO", null, null);
        assertEquals(200, response.statusCode());
        var data = JSON.readTree(response.body());
        assertEquals("X-XSRF-TOKEN", data.get("headerName").asString());
        assertFalse(response.body().contains("VALOR-REFLEJADO"));
        assertTrue(response.headers().firstValue("cache-control").orElse("").contains("no-store"));
        assertTrue(response.headers().firstValue("content-encoding").isEmpty());
        var csrfCookie = b.cookies.getCookieStore().getCookies().stream().filter(c -> c.getName().equals("XSRF-TOKEN")).findFirst().orElseThrow();
        assertFalse(csrfCookie.isHttpOnly());
        assertEquals(csrfCookie.getValue(), data.get("token").asString());
        String cookieHeader = response.headers().allValues("set-cookie").stream().filter(x -> x.startsWith("XSRF-TOKEN=")).findFirst().orElseThrow().toLowerCase(Locale.ROOT);
        assertTrue(cookieHeader.contains("samesite=strict"));
        assertTrue(cookieHeader.contains("path=/"));
        assertFalse(cookieHeader.contains("domain="));
        assertFalse(cookieHeader.contains("httponly"));
    }

    @Test void jwtValidoSinCsrfOCabeceraIncorrectaNoMutaEnPostPutDelete() throws Exception {
        var b = new Browser(); b.login("CLIENTE"); b.csrf();
        assertEquals(200, b.call("GET", "/usuarios/me", null, null).statusCode());
        for (String method : List.of("POST", "PUT", "DELETE")) {
            var absent = b.call(method, "/c0/escritura", null, null);
            assertError(absent, 403, "CSRF_INVALIDO");
            assertError(b.call(method, "/c0/escritura", "incorrecto", null), 403, "CSRF_INVALIDO");
        }
        assertEquals(0, state.writes.get());
    }

    @Test void cookieCsrfEnviadaSolaNoSustituyeLaCabecera() throws Exception {
        var b = new Browser(); b.login("CLIENTE"); b.csrf();
        assertError(b.call("POST", "/c0/escritura", null, null), 403, "CSRF_INVALIDO");
        assertEquals(0, state.writes.get());
    }

    @Test void csrfValidoSinJwtEs401YPeticionSinAmbosPuedeSer403Primero() throws Exception {
        var b = new Browser(); String csrf = b.csrf();
        assertError(b.call("POST", "/c0/escritura", csrf, null), 401, "NO_AUTENTICADO");
        assertError(b.call("POST", "/c0/escritura", null, null), 403, "CSRF_INVALIDO");
        assertEquals(0, state.writes.get());
    }

    @Test void csrfEstableEntreGetsYMutacionesConcurrentesAutenticadas() throws Exception {
        var b = new Browser(); b.login("CLIENTE"); String csrf = b.csrf();
        for (int i = 0; i < 3; i++) {
            var read = b.call("GET", "/c0/lectura", null, null);
            assertEquals(200, read.statusCode());
            assertTrue(read.headers().allValues("set-cookie").isEmpty(), "No rotarCSRF por cada autenticaciónBearer.");
        }
        var futures = new ArrayList<CompletableFuture<HttpResponse<String>>>();
        for (int i = 0; i < 8; i++) futures.add(b.client.sendAsync(b.request("POST", "/c0/escritura", csrf, null), HttpResponse.BodyHandlers.ofString()));
        for (var future : futures) {
            var response = future.join(); assertEquals(200, response.statusCode());
            assertFalse(JSON.readTree(response.body()).get("sesionHttp").asBoolean());
            assertTrue(response.headers().allValues("set-cookie").isEmpty());
        }
        assertEquals(8, state.writes.get());
        assertEquals(csrf, b.csrf());
    }

    @Test void clienteNoGanaAdminPorQueryYRolesSeMapeanSinScope() throws Exception {
        var cliente = new Browser(); cliente.login("CLIENTE");
        assertError(cliente.call("GET", "/c0/admin?rol=ADMIN", null, null), 403, "ACCESO_DENEGADO");
        assertEquals(200, cliente.call("GET", "/usuarios/me", null, null).statusCode());
        var admin = new Browser(); admin.login("ADMIN");
        assertEquals(200, admin.call("GET", "/c0/admin", null, null).statusCode());
        var vendedor = new Browser(); vendedor.login("VENDEDOR");
        assertError(vendedor.call("POST", "/c0/escritura", vendedor.csrf(), null), 403, "ACCESO_DENEGADO");
        assertEquals(0, state.writes.get());
    }

    @Test void loginRenovarLogoutNoSonExentosDeCsrf() throws Exception {
        var b = new Browser();
        assertError(b.call("POST", "/auth/login", null, "{\"role\":\"CLIENTE\"}"), 403, "CSRF_INVALIDO");
        assertEquals(0, state.logins.get());
        b.login("CLIENTE");
        assertError(b.call("POST", "/auth/renovar", null, null), 403, "CSRF_INVALIDO");
        assertError(b.call("POST", "/auth/logout", null, null), 403, "CSRF_INVALIDO");
        assertEquals(0, state.renewals.get()); assertEquals(0, state.logouts.get());
    }

    @Test void loginRotaCsrfYLaCabeceraAnteriorFallaConCookieNueva() throws Exception {
        var b = new Browser(); String old = b.csrf();
        assertEquals(200, b.call("POST", "/auth/login", old, "{\"role\":\"CLIENTE\"}").statusCode());
        assertError(b.call("POST", "/c0/escritura", old, null), 403, "CSRF_INVALIDO");
        String actual = b.csrf(); assertNotEquals(old, actual);
        assertEquals(200, b.call("POST", "/c0/escritura", actual, null).statusCode());
        assertEquals(1, state.writes.get());
    }

    @Test void renovarConservaOrigenYLimitaDuracionAbsolutaSinGraciaAlExpirar() throws Exception {
        var b = new Browser(); b.login("CLIENTE"); String csrf = b.csrf();
        for (int minutes : List.of(25, 50, 75, 100)) {
            clock.set(BASE.plusSeconds(minutes * 60L));
            assertEquals(200, b.call("POST", "/auth/renovar", csrf, null).statusCode());
            Jwt jwt = tokens.decoder().decode(b.authToken());
            assertEquals(BASE.getEpochSecond(), ((Number) jwt.getClaim("auth_time")).longValue());
            assertEquals(BASE.plusSeconds(7200).getEpochSecond(), ((Number) jwt.getClaim("session_exp")).longValue());
            assertFalse(jwt.getExpiresAt().isAfter(BASE.plusSeconds(7200)));
        }
        assertEquals(BASE.plusSeconds(7200), tokens.decoder().decode(b.authToken()).getExpiresAt());
        clock.set(BASE.plusSeconds(7200));
        assertError(b.call("GET", "/usuarios/me", null, null), 401, "NO_AUTENTICADO");
        assertError(b.call("POST", "/auth/renovar", csrf, null), 401, "NO_AUTENTICADO");
        assertEquals(4, state.renewals.get());
    }

    @Test void jwtVencidoNoSeRenuevaPeroPermiteBootstrapLogoutYNuevoLogin() throws Exception {
        var b = new Browser(); b.login("CLIENTE"); clock.set(BASE.plusSeconds(1800));
        assertError(b.call("GET", "/usuarios/me", null, null), 401, "NO_AUTENTICADO");
        String csrf = b.csrf();
        assertError(b.call("POST", "/auth/renovar", csrf, null), 401, "NO_AUTENTICADO");
        assertEquals(204, b.call("POST", "/auth/logout", csrf, null).statusCode());
        b.login("CLIENTE");
        assertEquals(200, b.call("GET", "/usuarios/me", null, null).statusCode());
    }

    @Test void logoutLimpiaNavegadorPeroNoRevocaUnaCopiaExterna() throws Exception {
        var b = new Browser(); b.login("CLIENTE"); String copied = b.authToken();
        var response = b.call("POST", "/auth/logout", b.csrf(), null);
        assertEquals(204, response.statusCode());
        assertTrue(response.headers().allValues("set-cookie").stream().anyMatch(x -> x.startsWith("HH_AUTH=") && x.contains("Max-Age=0") && x.contains("Path=/")));
        assertNull(b.authToken());
        assertError(b.call("GET", "/usuarios/me", null, null), 401, "NO_AUTENTICADO");
        var copy = new Browser(); copy.auth(copied);
        assertEquals(200, copy.call("GET", "/usuarios/me", null, null).statusCode());
    }

    @Test void noAceptaTokenPorAuthorizationOQueryYSinCookieNoHayIdentidad() throws Exception {
        String token = tokens.issue("demo", "CLIENTE").value();
        var plain = HttpClient.newHttpClient();
        var header = HttpRequest.newBuilder(URI.create(origin + "/api/v1/usuarios/me")).header("Authorization", "Bearer " + token).build();
        assertError(plain.send(header, HttpResponse.BodyHandlers.ofString()), 401, "NO_AUTENTICADO");
        var query = HttpRequest.newBuilder(URI.create(origin + "/api/v1/usuarios/me?access_token=" + token)).build();
        assertError(plain.send(query, HttpResponse.BodyHandlers.ofString()), 401, "NO_AUTENTICADO");
    }

    @Test void cookieDuplicadaOVaciaEs401YCookieMalaNoBloqueaCatalogoPublico() throws Exception {
        String token = tokens.issue("demo", "CLIENTE").value();
        for (String cookie : List.of("HH_AUTH=", "HH_AUTH=" + token + "; HH_AUTH=" + token)) {
            var request = HttpRequest.newBuilder(URI.create(origin + "/api/v1/usuarios/me")).header("Cookie", cookie).build();
            assertError(HttpClient.newHttpClient().send(request, HttpResponse.BodyHandlers.ofString()), 401, "NO_AUTENTICADO");
        }
        var b = new Browser(); b.auth("inválida");
        assertEquals(200, b.call("GET", "/productos", null, null).statusCode());
        assertEquals(200, b.call("GET", "/auth/csrf", null, null).statusCode());
    }

    @Test void firmaAlteradaClaveDistintaYAlgoritmoDiferenteNoAutentican() throws Exception {
        String valid = tokens.issue("demo", "CLIENTE").value();
        String[] parts = valid.split("\\.");
        String altered = parts[0] + "." + parts[1] + "." + (parts[2].charAt(0) == 'A' ? 'B' : 'A') + parts[2].substring(1);
        var other = new CookieGateApplication.GateKeys();
        String none = Base64.getUrlEncoder().withoutPadding().encodeToString("{\"alg\":\"none\"}".getBytes(java.nio.charset.StandardCharsets.UTF_8)) + "." + parts[1] + ".";
        for (String invalid : List.of(altered, other.sign(baseClaims(), MacAlgorithm.HS256), keys.sign(baseClaims(), MacAlgorithm.HS384), none)) {
            var b = new Browser(); b.auth(invalid);
            var response = b.call("GET", "/usuarios/me", null, null);
            assertError(response, 401, "NO_AUTENTICADO");
            assertFalse(response.body().contains(invalid));
        }
    }

    @ParameterizedTest(name = "JWT firmado rechazado: {0}")
    @MethodSource("invalidClaims")
    void claimsIncompletosOMalformadosNoAutentican(String name, Consumer<Map<String, Object>> mutation) throws Exception {
        Map<String, Object> claims = baseClaims(); mutation.accept(claims);
        var b = new Browser(); b.auth(keys.sign(claims, MacAlgorithm.HS256));
        assertError(b.call("GET", "/usuarios/me", null, null), 401, "NO_AUTENTICADO");
    }

    static Stream<Arguments> invalidClaims() {
        return Stream.of(
                arg("sin exp", x -> x.remove("exp")),
                arg("issuer incorrecto", x -> x.put("iss", "otro-emisor")),
                arg("audience incorrecta", x -> x.put("aud", List.of("otra-app"))),
                arg("sin roles", x -> x.remove("roles")),
                arg("rol escalar", x -> x.put("roles", "ADMIN")),
                arg("rol no permitido", x -> x.put("roles", List.of("INVITADO"))),
                arg("roles ambiguos", x -> x.put("roles", List.of("CLIENTE", "ADMIN"))),
                arg("sub vacío", x -> x.put("sub", " ")),
                arg("iat futuro", x -> x.put("iat", BASE.plusSeconds(120))),
                arg("nbf futuro", x -> x.put("nbf", BASE.plusSeconds(120))),
                arg("TTL excesivo", x -> x.put("exp", BASE.plusSeconds(1900))),
                arg("sin origen", x -> x.remove("auth_time")),
                arg("límite excesivo", x -> x.put("session_exp", BASE.plusSeconds(7300).getEpochSecond())),
                arg("límite sin tipo entero", x -> x.put("session_exp", "9999999999")),
                arg("exp sobre límite", x -> x.put("session_exp", BASE.plusSeconds(1000).getEpochSecond())));
    }
    static Arguments arg(String label, Consumer<Map<String, Object>> mutate) { return Arguments.of(label, mutate); }
    static Map<String, Object> baseClaims() {
        return new LinkedHashMap<>(JwtClaimsSet.builder().issuer(JwtCookieTokens.ISSUER).audience(List.of(JwtCookieTokens.AUDIENCE))
                .subject("demo").issuedAt(BASE).expiresAt(BASE.plusSeconds(1800)).claim("roles", List.of("CLIENTE"))
                .claim("auth_time", BASE.getEpochSecond()).claim("session_exp", BASE.plusSeconds(7200).getEpochSecond()).build().getClaims());
    }

    static void assertError(HttpResponse<String> response, int status, String code) throws Exception {
        assertEquals(status, response.statusCode(), response.body());
        assertTrue(response.headers().firstValue("content-type").orElse("").contains("application/json"));
        assertEquals(code, JSON.readTree(response.body()).get("codigo").asString());
        assertFalse(response.body().contains("stackTrace"));
    }

    static final class Browser {
        final CookieManager cookies = new CookieManager(null, CookiePolicy.ACCEPT_ALL);
        HttpClient client;
        Browser() { reload(); }
        void reload() { client = HttpClient.newBuilder().cookieHandler(cookies).connectTimeout(Duration.ofSeconds(5)).build(); }
        void auth(String token) {
            cookies.getCookieStore().getCookies().stream().filter(c -> c.getName().equals("HH_AUTH")).toList()
                    .forEach(c -> cookies.getCookieStore().remove(URI.create(origin), c));
            var cookie = new HttpCookie("HH_AUTH", token); cookie.setPath("/"); cookie.setVersion(0);
            cookies.getCookieStore().add(URI.create(origin), cookie);
        }
        String authToken() {
            return cookies.getCookieStore().getCookies().stream().filter(c -> c.getName().equals("HH_AUTH")).map(HttpCookie::getValue).findFirst().orElse(null);
        }
        String csrf() throws Exception {
            var response = call("GET", "/auth/csrf", null, null); assertEquals(200, response.statusCode());
            return JSON.readTree(response.body()).get("token").asString();
        }
        HttpResponse<String> login(String role) throws Exception {
            var response = call("POST", "/auth/login", csrf(), "{\"role\":\"" + role + "\"}");
            assertEquals(200, response.statusCode(), response.body()); return response;
        }
        HttpRequest request(String method, String path, String csrf, String body) {
            var builder = HttpRequest.newBuilder(URI.create(origin + "/api/v1" + path)).timeout(Duration.ofSeconds(10)).header("Accept", "application/json");
            if (csrf != null) builder.header("X-XSRF-TOKEN", csrf);
            if (body != null) builder.header("Content-Type", "application/json");
            return builder.method(method, body == null ? HttpRequest.BodyPublishers.noBody() : HttpRequest.BodyPublishers.ofString(body)).build();
        }
        HttpResponse<String> call(String method, String path, String csrf, String body) throws Exception {
            return client.send(request(method, path, csrf, body), HttpResponse.BodyHandlers.ofString());
        }
    }
}
