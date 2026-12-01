package cl.huertohogar.backend.security.cookie;

import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.server.resource.BearerTokenErrors;
import org.springframework.security.oauth2.server.resource.web.BearerTokenResolver;

/** Un solo transporte. Sin fallback a Authorization, query o body. */
public final class CookieJwtResolver implements BearerTokenResolver {
    public static final String COOKIE = "HH_AUTH";

    @Override
    public String resolve(HttpServletRequest request) {
        String path = request.getServletPath();
        String method = request.getMethod();
        // Una cookie vieja no bloquea catálogo, bootstrap, nuevo login o limpieza del navegador.
        // Ignorar su extracción NO excluye estas rutas del filtro CSRF.
        if (method.equals("GET") && (path.equals("/api/v1/auth/csrf") || path.equals("/api/v1/productos")
                || path.matches("/api/v1/productos/[^/]+") || path.equals("/api/v1/categorias"))) return null;
        if (method.equals("POST") && (path.equals("/api/v1/auth/login") || path.equals("/api/v1/auth/logout"))) return null;
        Cookie[] cookies = request.getCookies();
        if (cookies == null) return null;
        String token = null;
        int count = 0;
        for (Cookie cookie : cookies) {
            if (COOKIE.equals(cookie.getName())) {
                count++;
                token = cookie.getValue();
            }
        }
        if (count == 0) return null;
        if (count != 1 || token == null || token.isBlank() || token.length() > 8192) {
            throw new OAuth2AuthenticationException(BearerTokenErrors.invalidToken("Credencial no válida."));
        }
        return token;
    }
}
