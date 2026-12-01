package huertohogar.integration;

import cl.huertohogar.backend.HuertoHogarApplication;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.util.Objects;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.Test;
import org.springframework.boot.SpringApplication;
import org.springframework.context.ConfigurableApplicationContext;
import static org.junit.jupiter.api.Assertions.*;

/** App React real por Vite/proxy/Edge y MySQL, con autenticación y carrito API reales. */
class AppConsumidoresProxyIT {
    @Test void appRealConservaIdentidadRolesYResultadosNoConfirmados() throws Exception {
        assertTrue(Objects.requireNonNull(System.getenv("TEST_DB_URL")).matches("jdbc:mysql://127\\.0\\.0\\.1:[0-9]+/huerto_hogar_test(?:\\?.*)?"));
        assertEquals("huerto_test", System.getenv("TEST_DB_USER"));
        try (ConfigurableApplicationContext context = new SpringApplication(HuertoHogarApplication.class).run(
                "--spring.profiles.active=test,demo", "--server.address=127.0.0.1", "--server.port=0",
                "--hh.security.cookie-secure=false", "--spring.main.banner-mode=off");
             CarritoFixtures fixtures = new CarritoFixtures(context)) {
            String origin = "http://127.0.0.1:" + Objects.requireNonNull(context.getEnvironment().getProperty("local.server.port"));
            Path script = Path.of("src/test/browser/app-ui.mjs").toAbsolutePath();
            ProcessBuilder builder = new ProcessBuilder(Objects.requireNonNullElse(System.getenv("HH_NODE_EXECUTABLE"), "node"), script.toString(), origin).redirectErrorStream(true);
            fixtures.browserEnvironment(builder);
            Process process = builder.start();
            try {
                if (!process.waitFor(180, TimeUnit.SECONDS)) fail("Timeout App real: no omitir o declarar integración aprobada.");
                String output = new String(process.getInputStream().readAllBytes(), StandardCharsets.UTF_8);
                assertEquals(0, process.exitValue(), output);
                System.out.println(output.trim());
                assertTrue(output.contains("\"scope\":\"APP_REAL_PROXY\""));
                assertTrue(output.contains("\"passed\":true"));
            } finally {
                if (process.isAlive()) { process.descendants().forEach(ProcessHandle::destroyForcibly); process.destroyForcibly(); }
            }
        }
    }
}
