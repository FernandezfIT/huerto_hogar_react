package cl.huertohogar.backend.usuarios;

import java.util.List;
import org.springframework.dao.DataAccessException;
import org.springframework.security.oauth2.core.*;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.stereotype.Component;
import org.springframework.transaction.TransactionException;

/** Corre después de firma/algoritmo/política temporal: cuenta vigente y rol coincidente en cada petición JWT. */
@Component
public class CuentaJwtValidator implements OAuth2TokenValidator<Jwt> {
    private final UsuarioRepository usuarios;
    public CuentaJwtValidator(UsuarioRepository usuarios) { this.usuarios = usuarios; }

    @Override public OAuth2TokenValidatorResult validate(Jwt jwt) {
        Long id;
        try {
            String subject = jwt.getSubject();
            if (subject == null || !subject.matches("[1-9][0-9]{0,18}")) return invalid();
            id = Long.valueOf(subject);
        } catch (NumberFormatException malformed) { return invalid(); }
        try {
            return usuarios.findById(id).filter(Usuario::isActivo)
                    .filter(user -> List.of(user.getRol()).equals(jwt.getClaims().get("roles")))
                    .map(user -> OAuth2TokenValidatorResult.success()).orElseGet(CuentaJwtValidator::invalid);
        } catch (DataAccessException | TransactionException unavailable) {
            // No convertir una caída BD en credencial inválida ni propagar SQL/cause al filtro.
            throw new JwtException("No se pudo comprobar la cuenta.");
        }
    }
    private static OAuth2TokenValidatorResult invalid() {
        return OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_token", "Credencial no válida.", null));
    }
}
