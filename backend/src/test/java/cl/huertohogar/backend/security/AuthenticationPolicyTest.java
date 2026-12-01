package cl.huertohogar.backend.security;

import cl.huertohogar.backend.security.cookie.JwtCookieTokens;
import cl.huertohogar.backend.shared.ApiExceptionHandler;
import cl.huertohogar.backend.usuarios.CuentaJwtValidator;
import cl.huertohogar.backend.usuarios.UsuarioRepository;
import jakarta.validation.Validation;
import java.lang.reflect.Proxy;
import java.security.SecureRandom;
import java.time.Clock;
import java.util.Base64;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.security.authentication.AuthenticationServiceException;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.server.resource.authentication.BearerTokenAuthenticationToken;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationProvider;
import static org.junit.jupiter.api.Assertions.*;

/** Unitarias de entrada/configuración/falloBD. El proxyDAO NO acredita integración MySQL. */
class AuthenticationPolicyTest {
    @Test void entradaAcotaUtf8YNoImprimeLaPassword() {
        try (var factory = Validation.buildDefaultValidatorFactory()) {
            var validator = factory.getValidator();
            String secret = "contraseña-prueba-oculta";
            var valid = new AuthController.LoginRequest("cliente.demo", secret);
            assertTrue(validator.validate(valid).isEmpty());
            assertFalse(valid.toString().contains(secret));
            assertFalse(validator.validate(new AuthController.LoginRequest(" ", secret)).isEmpty());
            assertFalse(validator.validate(new AuthController.LoginRequest("cliente.demo", "ñ".repeat(40))).isEmpty());
        }
    }
    @Test void cookieInseguraFueraDeDemoSeRechaza() {
        var env = new MockEnvironment().withProperty("hh.security.cookie-secure", "false").withProperty("server.address", "127.0.0.1");
        assertThrows(IllegalStateException.class, () -> new SecurityConfiguration().cookieAuthTransport(env, Clock.systemUTC()));
    }
    @Test void cookieInseguraDemoFueraDeLoopbackSeRechaza() {
        var env = new MockEnvironment().withProperty("hh.security.cookie-secure", "false").withProperty("server.address", "0.0.0.0");
        env.setActiveProfiles("demo");
        assertThrows(IllegalStateException.class, () -> new SecurityConfiguration().cookieAuthTransport(env, Clock.systemUTC()));
    }
    @Test void securePredeterminadoYExcepcionDemoLoopbackSonConfiguracionesValidas() {
        assertNotNull(new SecurityConfiguration().cookieAuthTransport(new MockEnvironment(), Clock.systemUTC()));
        var env = new MockEnvironment().withProperty("hh.security.cookie-secure", "false").withProperty("server.address", "127.0.0.1");
        env.setActiveProfiles("demo");
        assertNotNull(new SecurityConfiguration().cookieAuthTransport(env, Clock.systemUTC()));
    }
    @Test void falloRepositorioNoSeConvierteEnCredencialInvalidaNiExponeCausa() {
        UsuarioRepository unavailable = (UsuarioRepository) Proxy.newProxyInstance(getClass().getClassLoader(), new Class<?>[]{UsuarioRepository.class},
                (proxy, method, args) -> { throw new DataAccessResourceFailureException("DIAGNOSTICO_SQL_NO_PUBLICABLE"); });
        byte[] key = new byte[32]; new SecureRandom().nextBytes(key);
        var tokens = new JwtCookieTokens(Base64.getEncoder().encodeToString(key), Clock.systemUTC(), new CuentaJwtValidator(unavailable));
        String jwt = tokens.issue("1", "CLIENTE").value();
        var provider = new JwtAuthenticationProvider(tokens.decoder());
        var error = assertThrows(AuthenticationServiceException.class, () -> provider.authenticate(new BearerTokenAuthenticationToken(jwt)));
        assertFalse(error.getMessage().contains("DIAGNOSTICO_SQL_NO_PUBLICABLE"));
        var advice = new ApiExceptionHandler();
        assertEquals(503, advice.autenticacion(error).getStatusCode().value());
        assertEquals(503, advice.token(new JwtException("Servicio no disponible.")).getStatusCode().value());
    }
}
