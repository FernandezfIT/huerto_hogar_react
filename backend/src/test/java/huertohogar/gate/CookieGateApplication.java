package huertohogar.gate;

import cl.huertohogar.backend.security.cookie.*;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.security.SecureRandom;
import java.time.*;
import java.util.*;
import java.util.concurrent.atomic.AtomicInteger;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.boot.SpringBootConfiguration;
import org.springframework.boot.autoconfigure.EnableAutoConfiguration;
import org.springframework.boot.jdbc.autoconfigure.DataSourceAutoConfiguration;
import org.springframework.boot.hibernate.autoconfigure.HibernateJpaAutoConfiguration;
import org.springframework.boot.flyway.autoconfigure.FlywayAutoConfiguration;
import org.springframework.boot.data.jpa.autoconfigure.DataJpaRepositoriesAutoConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.bind.annotation.*;

/** Fuera del paquete cl.huertohogar.backend y sólo en src/test: no se escanea ni empaqueta en producción. */
@SpringBootConfiguration(proxyBeanMethods = false)
@EnableAutoConfiguration(exclude = {DataSourceAutoConfiguration.class, HibernateJpaAutoConfiguration.class,
        FlywayAutoConfiguration.class, DataJpaRepositoriesAutoConfiguration.class})
@EnableWebSecurity
@Import(CookieGateApplication.GateRoutes.class)
class CookieGateApplication {
    @Bean MutableClock clock() { return new MutableClock(); }
    @Bean GateKeys keys() { return new GateKeys(); }
    @Bean GateState state() { return new GateState(); }
    @Bean JwtCookieTokens tokens(GateKeys keys, MutableClock clock) { return new JwtCookieTokens(keys.base64(), clock); }
    @Bean CookieAuthTransport transport(MutableClock clock) { return new CookieAuthTransport(false, clock); }
    @Bean SecurityFilterChain gateSecurity(HttpSecurity http, JwtCookieTokens tokens, CookieAuthTransport transport) throws Exception {
        return new CookieJwtSecurityFactory(tokens, transport).build(http, rules -> rules
                .requestMatchers(HttpMethod.GET, "/api/v1/auth/csrf", "/api/v1/productos").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/v1/auth/login", "/api/v1/auth/logout").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/v1/c0/admin").hasRole("ADMIN")
                .requestMatchers("/api/v1/c0/escritura").hasAnyRole("ADMIN", "CLIENTE")
                .requestMatchers("/api/v1/c0/lectura", "/api/v1/usuarios/me", "/api/v1/auth/renovar").authenticated()
                .anyRequest().denyAll());
    }
    @Bean UserDetailsService sinPasswordsDePrueba() { return username -> { throw new UsernameNotFoundException("Sólo gate JWT."); }; }

    static final class MutableClock extends Clock {
        private volatile Instant now = Instant.now().truncatedTo(java.time.temporal.ChronoUnit.SECONDS);
        void set(Instant instant) { now = instant; }
        @Override public ZoneId getZone() { return ZoneOffset.UTC; }
        @Override public Clock withZone(ZoneId zone) { return this; }
        @Override public Instant instant() { return now; }
    }

    static final class GateKeys {
        private final byte[] secret = new byte[64];
        GateKeys() { new SecureRandom().nextBytes(secret); }
        String base64() { return Base64.getEncoder().encodeToString(secret); }
        String sign(Map<String, Object> claims, MacAlgorithm algorithm) {
            var key = new SecretKeySpec(secret, algorithm.equals(MacAlgorithm.HS256) ? "HmacSHA256" : "HmacSHA384");
            return NimbusJwtEncoder.withSecretKey(key).algorithm(algorithm).build().encode(JwtEncoderParameters.from(
                    JwsHeader.with(algorithm).build(), JwtClaimsSet.builder().claims(map -> map.putAll(claims)).build())).getTokenValue();
        }
    }
    static final class GateState {
        final AtomicInteger writes = new AtomicInteger();
        final AtomicInteger logins = new AtomicInteger();
        final AtomicInteger renewals = new AtomicInteger();
        final AtomicInteger logouts = new AtomicInteger();
        void reset() { writes.set(0); logins.set(0); renewals.set(0); logouts.set(0); }
    }

    /** Login deliberadamente ficticio: sólo obtiene un JWT para atravesar filtros reales del gate. NO cuentas/BD. */
    @RestController
    static class GateRoutes {
        private final JwtCookieTokens tokens;
        private final CookieAuthTransport transport;
        private final GateState state;
        GateRoutes(JwtCookieTokens tokens, CookieAuthTransport transport, GateState state) {
            this.tokens = tokens; this.transport = transport; this.state = state;
        }
        @GetMapping("/api/v1/auth/csrf")
        CookieAuthTransport.CsrfValue csrf(HttpServletRequest request, HttpServletResponse response) {
            return transport.bootstrap(request, response);
        }
        @PostMapping("/api/v1/auth/login")
        Map<String, Object> login(@RequestBody Map<String, String> fixture, HttpServletRequest request, HttpServletResponse response) {
            String role = fixture.getOrDefault("role", "CLIENTE");
            var token = tokens.issue("demo-" + role.toLowerCase(Locale.ROOT), role);
            transport.writeAuth(response, token);
            transport.rotateCsrf(request, response);
            state.logins.incrementAndGet();
            return Map.of("rol", role, "expiraEn", token.expiresAt().toString());
        }
        @GetMapping({"/api/v1/c0/lectura", "/api/v1/usuarios/me", "/api/v1/c0/admin"})
        Map<String, Object> read(@AuthenticationPrincipal Jwt principal, HttpServletRequest request) {
            return Map.of("usuario", principal.getSubject(), "rol", principal.getClaimAsStringList("roles").getFirst(),
                    "sesionHttp", request.getSession(false) != null);
        }
        @RequestMapping(value = "/api/v1/c0/escritura", method = {RequestMethod.POST, RequestMethod.PUT, RequestMethod.DELETE})
        Map<String, Object> write(HttpServletRequest request) {
            return Map.of("escrituras", state.writes.incrementAndGet(), "sesionHttp", request.getSession(false) != null);
        }
        @PostMapping("/api/v1/auth/renovar")
        Map<String, Object> renew(@AuthenticationPrincipal Jwt principal, HttpServletResponse response) {
            var token = tokens.renew(principal.getTokenValue());
            transport.writeAuth(response, token);
            state.renewals.incrementAndGet();
            return Map.of("expiraEn", token.expiresAt().toString());
        }
        @PostMapping("/api/v1/auth/logout")
        ResponseEntity<Void> logout(HttpServletRequest request, HttpServletResponse response) {
            transport.clear(request, response);
            state.logouts.incrementAndGet();
            return ResponseEntity.noContent().build();
        }
        @GetMapping("/api/v1/productos")
        ResponseEntity<Void> catalogRouteProbe() { return ResponseEntity.ok().build(); }
    }
}
