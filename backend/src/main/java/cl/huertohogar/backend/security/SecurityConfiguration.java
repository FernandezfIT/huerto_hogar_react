package cl.huertohogar.backend.security;

import cl.huertohogar.backend.security.cookie.*;
import cl.huertohogar.backend.usuarios.CuentaJwtValidator;
import cl.huertohogar.backend.usuarios.UsuarioDetailsService;
import jakarta.servlet.DispatcherType;
import java.time.Clock;
import java.util.Set;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.*;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;

/** Única cadena C0/C2. Órdenes ADMIN/VENDEDOR, Swagger ADMIN, carrito propio ADMIN/CLIENTE. */
@Configuration(proxyBeanMethods = false)
public class SecurityConfiguration {
    @Bean Clock securityClock() { return Clock.systemUTC(); }
    @Bean PasswordEncoder passwordEncoder() { return new BCryptPasswordEncoder(12); }
    @Bean AuthenticationManager authenticationManager(UsuarioDetailsService users, PasswordEncoder encoder) {
        var dao = new DaoAuthenticationProvider(users);
        dao.setPasswordEncoder(encoder);
        return new ProviderManager(dao);
    }
    @Bean JwtCookieTokens jwtCookieTokens(Environment environment, Clock clock, CuentaJwtValidator accounts) {
        return new JwtCookieTokens(environment.getRequiredProperty("HH_JWT_SECRET_BASE64"), clock, accounts);
    }
    @Bean CookieAuthTransport cookieAuthTransport(Environment environment, Clock clock) {
        boolean secure = environment.getProperty("hh.security.cookie-secure", Boolean.class, true);
        if (!secure && (!environment.acceptsProfiles(Profiles.of("demo"))
                || !Set.of("127.0.0.1", "::1").contains(environment.getProperty("server.address", "")))) {
            throw new IllegalStateException("Secure=false requiere perfil demo y binding loopback explícito.");
        }
        return new CookieAuthTransport(secure, clock);
    }
    @Bean SecurityFilterChain security(HttpSecurity http, JwtCookieTokens tokens, CookieAuthTransport transport) throws Exception {
        http.headers(headers -> headers.addHeaderWriter((request, response) -> {
            String path = request.getServletPath();
            if (path.startsWith("/swagger-ui") || path.startsWith("/v3/api-docs") || path.startsWith("/api/v1/carrito")) response.setHeader("Cache-Control", "no-store");
        }));
        return new CookieJwtSecurityFactory(tokens, transport).build(http, rules -> rules
                .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                .requestMatchers(HttpMethod.GET, "/api/v1/productos", "/api/v1/productos/*", "/api/v1/categorias", "/api/v1/auth/csrf").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/v1/auth/login", "/api/v1/auth/logout").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/v1/usuarios/me").authenticated()
                .requestMatchers(HttpMethod.POST, "/api/v1/auth/renovar").authenticated()
                .requestMatchers(HttpMethod.GET, "/api/v1/ordenes", "/api/v1/ordenes/*").hasAnyRole("ADMIN", "VENDEDOR")
                .requestMatchers(HttpMethod.GET, "/api/v1/carrito").hasAnyRole("ADMIN", "CLIENTE")
                .requestMatchers(HttpMethod.POST, "/api/v1/carrito/lineas").hasAnyRole("ADMIN", "CLIENTE")
                .requestMatchers(HttpMethod.PUT, "/api/v1/carrito/lineas/*").hasAnyRole("ADMIN", "CLIENTE")
                .requestMatchers(HttpMethod.DELETE, "/api/v1/carrito/lineas/*").hasAnyRole("ADMIN", "CLIENTE")
                .requestMatchers(HttpMethod.GET, "/swagger-ui.html", "/swagger-ui/**", "/v3/api-docs", "/v3/api-docs/**", "/v3/api-docs.yaml").hasRole("ADMIN")
                .anyRequest().denyAll());
    }
}
