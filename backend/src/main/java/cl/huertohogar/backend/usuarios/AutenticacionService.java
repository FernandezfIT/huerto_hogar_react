package cl.huertohogar.backend.usuarios;

import cl.huertohogar.backend.security.cookie.JwtCookieTokens;
import java.time.Instant;
import java.util.Locale;
import org.springframework.security.authentication.*;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AutenticacionService {
    private final AuthenticationManager authentication;
    private final UsuarioRepository usuarios;
    private final JwtCookieTokens tokens;
    public AutenticacionService(AuthenticationManager authentication, UsuarioRepository usuarios, JwtCookieTokens tokens) {
        this.authentication = authentication; this.usuarios = usuarios; this.tokens = tokens;
    }

    @Transactional(readOnly = true)
    public SesionEmitida login(String username, String password) {
        var verified = authentication.authenticate(UsernamePasswordAuthenticationToken.unauthenticated(username.toLowerCase(Locale.ROOT), password));
        Usuario usuario = usuarios.findByUsername(verified.getName()).filter(Usuario::isActivo)
                .orElseThrow(() -> new BadCredentialsException("Credenciales no válidas."));
        var token = tokens.issue(usuario.getId().toString(), usuario.getRol());
        return new SesionEmitida(identity(usuario, token.expiresAt()), token);
    }

    @Transactional(readOnly = true)
    public IdentidadDto me(Jwt principal) { return identity(current(principal), principal.getExpiresAt()); }

    @Transactional(readOnly = true)
    public SesionEmitida renew(Jwt principal) {
        var token = tokens.renew(principal.getTokenValue()); // Revalida también cuenta/rol BD.
        return new SesionEmitida(identity(current(principal), token.expiresAt()), token);
    }

    private Usuario current(Jwt principal) {
        return usuarios.findById(Long.valueOf(principal.getSubject())).filter(Usuario::isActivo)
                .filter(user -> java.util.List.of(user.getRol()).equals(principal.getClaimAsStringList("roles")))
                .orElseThrow(() -> new BadCredentialsException("Credencial no válida."));
    }
    private static IdentidadDto identity(Usuario user, Instant expires) {
        return new IdentidadDto(user.getId(), user.getUsername(), user.getRol(), expires.toString());
    }
    public record SesionEmitida(IdentidadDto identidad, JwtCookieTokens.IssuedToken token) { }
}
