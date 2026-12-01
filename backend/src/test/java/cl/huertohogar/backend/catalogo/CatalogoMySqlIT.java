package cl.huertohogar.backend.catalogo;

import cl.huertohogar.backend.HuertoHogarApplication;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import org.junit.jupiter.api.Test;
import org.springframework.boot.SpringApplication;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.jdbc.core.JdbcTemplate;
import tools.jackson.databind.json.JsonMapper;
import static org.junit.jupiter.api.Assertions.*;

/** T01: MySQL real + servidor HTTP real; no H2, mocks ni limpiezas de tablas. */
class CatalogoMySqlIT {
    private final HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
    private final JsonMapper mapper = JsonMapper.builder().build();

    @Test
    void t01CatalogoHttpMySqlYSegundoArranqueConservanDatos() throws Exception {
        String url = Objects.requireNonNull(System.getenv("TEST_DB_URL"), "Falta TEST_DB_URL dedicada.");
        assertTrue(url.matches("jdbc:mysql://127\\.0\\.0\\.1:[0-9]+/huerto_hogar_test(?:\\?.*)?"), "No ejecutar integración sobre una BD ajena o de desarrollo.");
        assertEquals("huerto_test", System.getenv("TEST_DB_USER"));
        List<Map<String, Object>> antes;
        List<Map<String, Object>> migraciones;
        try (ConfigurableApplicationContext context = start()) {
            String base = base(context);
            JdbcTemplate jdbc = context.getBean(JdbcTemplate.class);
            antes = snapshot(jdbc);
            migraciones = jdbc.queryForList("SELECT version, checksum, success FROM flyway_schema_history WHERE version IS NOT NULL ORDER BY installed_rank");
            assertTrue(migraciones.stream().map(row -> row.get("version")).toList().containsAll(List.of("1", "2", "3")));
            var respuesta = call(base, "/productos", "GET");
            assertEquals(200, respuesta.statusCode());
            var productos = mapper.readTree(respuesta.body());
            assertEquals(7, productos.size());
            assertEquals("FR001", productos.get(0).get("id").asString());
            assertEquals(1200, productos.get(0).get("precio").asInt());
            assertEquals(990, productos.get(0).get("precioOferta").asInt());
            assertEquals("frescas", productos.get(0).get("categoriaId").asString());
            var detalle = call(base, "/productos/FR002", "GET");
            assertEquals(200, detalle.statusCode());
            assertTrue(mapper.readTree(detalle.body()).get("precioOferta").isNull());
            assertEquals(4, mapper.readTree(call(base, "/categorias", "GET").body()).size());
            var noExiste = call(base, "/productos/NO-EXISTE", "GET");
            assertEquals(404, noExiste.statusCode());
            assertEquals("RECURSO_NO_ENCONTRADO", mapper.readTree(noExiste.body()).get("codigo").asString());
            assertEquals(401, call(base, "/usuarios/me", "GET").statusCode());
            assertEquals(403, call(base, "/productos", "POST").statusCode());
            assertEquals(antes, snapshot(jdbc));
            assertEquals(migraciones, jdbc.queryForList("SELECT version, checksum, success FROM flyway_schema_history WHERE version IS NOT NULL ORDER BY installed_rank"));
        }
        // Segundo servidor/contexto sobre la MISMA BD: Flyway no vuelve a sembrar ni resetea.
        try (ConfigurableApplicationContext context = start()) {
            JdbcTemplate jdbc = context.getBean(JdbcTemplate.class);
            assertEquals(antes, snapshot(jdbc));
            assertEquals(200, call(base(context), "/productos", "GET").statusCode());
            assertEquals(migraciones, jdbc.queryForList("SELECT version, checksum, success FROM flyway_schema_history WHERE version IS NOT NULL ORDER BY installed_rank"));
        }
    }

    private ConfigurableApplicationContext start() {
        return new SpringApplication(HuertoHogarApplication.class).run("--spring.profiles.active=test", "--server.port=0", "--spring.main.banner-mode=off");
    }

    private String base(ConfigurableApplicationContext context) {
        return "http://127.0.0.1:" + Objects.requireNonNull(context.getEnvironment().getProperty("local.server.port")) + "/api/v1";
    }

    private List<Map<String, Object>> snapshot(JdbcTemplate jdbc) {
        return jdbc.queryForList("SELECT id, categoria_id, nombre, descripcion, precio, precio_oferta, stock, unidad, origen, imagen FROM productos ORDER BY id");
    }

    private HttpResponse<String> call(String base, String path, String method) throws Exception {
        var request = HttpRequest.newBuilder(URI.create(base + path)).timeout(Duration.ofSeconds(10))
                .method(method, HttpRequest.BodyPublishers.noBody()).header("Accept", "application/json").build();
        return client.send(request, HttpResponse.BodyHandlers.ofString());
    }
}
