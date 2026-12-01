package cl.huertohogar.backend.security.cookie;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.List;
import java.util.Set;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;

/** Primitivas sin endpoint ni cuenta demo. C2 debe autenticar contra BD ANTES de emitir. */
public final class JwtCookieTokens {
    public static final String ISSUER = "huerto-hogar-local";
    public static final String AUDIENCE = "huerto-hogar-web";
    public static final Duration TTL = Duration.ofMinutes(30);
    public static final Duration MAX_SESSION = Duration.ofHours(2);
    public static final Set<String> ROLES = Set.of("ADMIN", "VENDEDOR", "CLIENTE");
    private final Clock clock;
    private final JwtEncoder encoder;
    private final NimbusJwtDecoder decoder;

    public JwtCookieTokens(String secretBase64, Clock clock) {
        this(secretBase64, clock, jwt -> OAuth2TokenValidatorResult.success());
    }

    public JwtCookieTokens(String secretBase64, Clock clock, OAuth2TokenValidator<Jwt> accountValidator) {
        this.clock = java.util.Objects.requireNonNull(clock);
        java.util.Objects.requireNonNull(accountValidator);
        byte[] secret;
        try { secret = Base64.getDecoder().decode(secretBase64); }
        catch (RuntimeException error) { throw new IllegalArgumentException("Clave JWT Base64 inválida."); }
        if (secret.length < 32) throw new IllegalArgumentException("La clave JWT requiere al menos 32 bytes aleatorios.");
        var key = new SecretKeySpec(secret, "HmacSHA256");
        this.encoder = NimbusJwtEncoder.withSecretKey(key).algorithm(MacAlgorithm.HS256).build();
        this.decoder = NimbusJwtDecoder.withSecretKey(key).macAlgorithm(MacAlgorithm.HS256).build();
        var timestamps = new JwtTimestampValidator(Duration.ofSeconds(30));
        timestamps.setAllowEmptyExpiryClaim(false);
        timestamps.setClock(clock);
        var baseline = new DelegatingOAuth2TokenValidator<>(timestamps,
                new JwtIssuerValidator(ISSUER), new JwtAudienceValidator(AUDIENCE), this::validatePolicy);
        decoder.setJwtValidator(jwt -> {
            var result = baseline.validate(jwt);
            return result.hasErrors() ? result : accountValidator.validate(jwt);
        });
    }

    public JwtDecoder decoder() { return decoder; }

    public IssuedToken issue(String subject, String role) {
        if (subject == null || subject.isBlank() || role == null || !ROLES.contains(role)) throw new IllegalArgumentException("Identidad o rol no permitido.");
        Instant now = clock.instant().truncatedTo(ChronoUnit.SECONDS);
        return encode(subject, role, now, now, now.plus(MAX_SESSION));
    }

    /** Revalida criptografía/política; no basta recibir un objeto Jwt construido por un llamador. */
    public IssuedToken renew(String token) {
        Jwt verified = decoder.decode(token);
        return encode(verified.getSubject(), verified.getClaimAsStringList("roles").getFirst(),
                clock.instant().truncatedTo(ChronoUnit.SECONDS),
                Instant.ofEpochSecond(integerClaim(verified, "auth_time")),
                Instant.ofEpochSecond(integerClaim(verified, "session_exp")));
    }

    private IssuedToken encode(String subject, String role, Instant now, Instant origin, Instant deadline) {
        Instant expires = now.plus(TTL).isBefore(deadline) ? now.plus(TTL) : deadline;
        var claims = JwtClaimsSet.builder().issuer(ISSUER).audience(List.of(AUDIENCE))
                .subject(subject).issuedAt(now).expiresAt(expires).claim("roles", List.of(role))
                .claim("auth_time", origin.getEpochSecond()).claim("session_exp", deadline.getEpochSecond()).build();
        String value = encoder.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims)).getTokenValue();
        return new IssuedToken(value, expires);
    }

    private OAuth2TokenValidatorResult validatePolicy(Jwt jwt) {
        try {
            Instant now = clock.instant();
            Instant issued = jwt.getIssuedAt();
            Instant expires = jwt.getExpiresAt();
            Instant origin = Instant.ofEpochSecond(integerClaim(jwt, "auth_time"));
            Instant deadline = Instant.ofEpochSecond(integerClaim(jwt, "session_exp"));
            Object roles = jwt.getClaims().get("roles");
            boolean roleOK = roles instanceof List<?> list && list.size() == 1
                    && list.getFirst() instanceof String role && ROLES.contains(role);
            if (jwt.getSubject() == null || jwt.getSubject().isBlank() || !roleOK || issued == null || expires == null
                    || issued.isAfter(now.plusSeconds(30)) || origin.isAfter(issued) || !expires.isAfter(issued)
                    || Duration.between(issued, expires).compareTo(TTL) > 0
                    || !deadline.isAfter(origin) || deadline.isAfter(origin.plus(MAX_SESSION))
                    || expires.isAfter(deadline) || !now.isBefore(expires) || !now.isBefore(deadline)) return invalid();
            return OAuth2TokenValidatorResult.success();
        } catch (RuntimeException malformed) { return invalid(); }
    }

    private static long integerClaim(Jwt jwt, String name) {
        Object value = jwt.getClaims().get(name);
        if (!(value instanceof Number number)) throw new IllegalArgumentException("Claim temporal requerido.");
        return new BigDecimal(number.toString()).longValueExact();
    }

    private static OAuth2TokenValidatorResult invalid() {
        return OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_token", "Credencial no válida.", null));
    }

    public record IssuedToken(String value, Instant expiresAt) {
        @Override public String toString() { return "IssuedToken[redacted,expiresAt=" + expiresAt + "]"; }
    }
}
