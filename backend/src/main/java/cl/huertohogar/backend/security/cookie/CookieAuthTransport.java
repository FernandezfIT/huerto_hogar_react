package cl.huertohogar.backend.security.cookie;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.time.Clock;
import java.time.Duration;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.security.web.csrf.DeferredCsrfToken;

/** Transporte configurable; secure=false sólo se debe seleccionar en DEMO loopback explícita. */
public final class CookieAuthTransport {
    private final boolean secure;
    private final Clock clock;
    private final CookieCsrfTokenRepository csrf;

    public CookieAuthTransport(boolean secure, Clock clock) {
        this.secure = secure;
        this.clock = clock;
        this.csrf = CookieCsrfTokenRepository.withHttpOnlyFalse();
        csrf.setCookiePath("/");
        csrf.setCookieCustomizer(cookie -> cookie.path("/").sameSite("Strict").secure(secure));
    }

    public CookieCsrfTokenRepository csrfRepository() { return csrf; }

    /** El atributo CsrfToken habitual es XOR; SPA espera raw en la cabecera configurada. */
    public CsrfValue bootstrap(HttpServletRequest request, HttpServletResponse response) {
        response.setHeader(HttpHeaders.CACHE_CONTROL, "no-store");
        Object attribute = request.getAttribute(DeferredCsrfToken.class.getName());
        if (!(attribute instanceof DeferredCsrfToken deferred)) throw new IllegalStateException("La ruta debe atravesar CsrfFilter.");
        CsrfToken token = deferred.get();
        return new CsrfValue(token.getToken(), token.getHeaderName());
    }

    public void writeAuth(HttpServletResponse response, JwtCookieTokens.IssuedToken token) {
        long seconds = Math.max(0, Duration.between(clock.instant(), token.expiresAt()).getSeconds());
        response.addHeader(HttpHeaders.SET_COOKIE, authCookie(token.value()).maxAge(seconds).build().toString());
        response.setHeader(HttpHeaders.CACHE_CONTROL, "no-store");
    }

    public void rotateCsrf(HttpServletRequest request, HttpServletResponse response) {
        csrf.saveToken(csrf.generateToken(request), request, response);
        response.setHeader(HttpHeaders.CACHE_CONTROL, "no-store");
    }

    public void clear(HttpServletRequest request, HttpServletResponse response) {
        response.addHeader(HttpHeaders.SET_COOKIE, authCookie("").maxAge(0).build().toString());
        csrf.saveToken(null, request, response);
        response.setHeader(HttpHeaders.CACHE_CONTROL, "no-store");
    }

    private ResponseCookie.ResponseCookieBuilder authCookie(String value) {
        return ResponseCookie.from(CookieJwtResolver.COOKIE, value).httpOnly(true).secure(secure).sameSite("Strict").path("/");
    }

    public record CsrfValue(String token, String headerName) { }
}
