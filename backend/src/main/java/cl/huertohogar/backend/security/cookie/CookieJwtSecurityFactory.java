package cl.huertohogar.backend.security.cookie;

import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.authentication.AuthenticationServiceException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.annotation.web.configurers.AuthorizeHttpRequestsConfigurer;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationProvider;
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;
import org.springframework.security.oauth2.server.resource.web.authentication.BearerTokenAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.web.authentication.BearerTokenAuthenticationFilter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.context.RequestAttributeSecurityContextRepository;
import org.springframework.security.web.csrf.CsrfException;
import org.springframework.security.web.savedrequest.NullRequestCache;

/** Fábrica real compartida C0/C2. NO @Configuration/@Bean: C1 no la activa por escaneo. */
public final class CookieJwtSecurityFactory {
    private final JwtCookieTokens tokens;
    private final CookieAuthTransport transport;

    public CookieJwtSecurityFactory(JwtCookieTokens tokens, CookieAuthTransport transport) {
        this.tokens = tokens;
        this.transport = transport;
    }

    public SecurityFilterChain build(HttpSecurity http,
            Customizer<AuthorizeHttpRequestsConfigurer<HttpSecurity>.AuthorizationManagerRequestMatcherRegistry> authorization) throws Exception {
        var contexts = new RequestAttributeSecurityContextRepository();
        var roles = new JwtGrantedAuthoritiesConverter();
        roles.setAuthoritiesClaimName("roles");
        roles.setAuthorityPrefix("ROLE_");
        var jwtConverter = new JwtAuthenticationConverter();
        jwtConverter.setJwtGrantedAuthoritiesConverter(roles);
        var provider = new JwtAuthenticationProvider(tokens.decoder());
        provider.setJwtAuthenticationConverter(jwtConverter);
        var converter = new BearerTokenAuthenticationConverter();
        converter.setBearerTokenResolver(new CookieJwtResolver());
        var bearer = new BearerTokenAuthenticationFilter(new ProviderManager(provider), converter);
        bearer.setSecurityContextRepository(contexts);
        bearer.setAuthenticationEntryPoint((request, response, error) -> authenticationError(response, error));
        bearer.setAuthenticationFailureHandler((request, response, error) -> authenticationError(response, error));

        // No resourceServer DSL: agrega un ignore CSRF a peticiones bearer.
        // No SessionManagementConfigurer: evita estrategia implícita que rota CSRF por petición.
        http.formLogin(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)
                .logout(AbstractHttpConfigurer::disable)
                .sessionManagement(AbstractHttpConfigurer::disable)
                .securityContext(context -> context.requireExplicitSave(true).securityContextRepository(contexts))
                .requestCache(cache -> cache.requestCache(new NullRequestCache()))
                .csrf(csrf -> csrf.spa().csrfTokenRepository(transport.csrfRepository()))
                .exceptionHandling(errors -> errors
                        .authenticationEntryPoint((request, response, error) -> json(response, 401, "NO_AUTENTICADO", "Debes iniciar sesión."))
                        .accessDeniedHandler((request, response, error) -> json(response, 403,
                                error instanceof CsrfException ? "CSRF_INVALIDO" : "ACCESO_DENEGADO",
                                error instanceof CsrfException ? "Actualiza la protección de la solicitud." : "No se permite esta operación.")))
                .authorizeHttpRequests(authorization)
                .addFilterAt(bearer, BearerTokenAuthenticationFilter.class);
        return http.build();
    }

    private static void authenticationError(HttpServletResponse response, AuthenticationException error) throws IOException {
        if (error instanceof AuthenticationServiceException) {
            json(response, 503, "SERVICIO_NO_DISPONIBLE", "No se pudo comprobar la autenticación. Intenta más tarde.");
        } else {
            json(response, 401, "NO_AUTENTICADO", "Debes iniciar sesión.");
        }
    }

    private static void json(HttpServletResponse response, int status, String code, String message) throws IOException {
        response.setStatus(status);
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.getWriter().write("{\"codigo\":\"" + code + "\",\"mensaje\":\"" + message + "\"}");
    }
}
