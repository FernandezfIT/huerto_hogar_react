package cl.huertohogar.backend.security;

import cl.huertohogar.backend.security.cookie.CookieAuthTransport;
import cl.huertohogar.backend.usuarios.AutenticacionService;
import cl.huertohogar.backend.usuarios.IdentidadDto;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Schema;
import com.fasterxml.jackson.annotation.JsonIgnore;
import java.nio.charset.StandardCharsets;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
public class AuthController {
    private final AutenticacionService authentication;
    private final CookieAuthTransport transport;
    public AuthController(AutenticacionService authentication, CookieAuthTransport transport) {
        this.authentication = authentication; this.transport = transport;
    }

    @GetMapping("/auth/csrf")
    CookieAuthTransport.CsrfValue csrf(HttpServletRequest request, HttpServletResponse response) {
        return transport.bootstrap(request, response);
    }
    @PostMapping("/auth/login")
    IdentidadDto login(@Valid @RequestBody LoginRequest body, HttpServletRequest request, HttpServletResponse response) {
        var session = authentication.login(body.username(), body.password());
        transport.writeAuth(response, session.token());
        transport.rotateCsrf(request, response);
        return session.identidad();
    }
    @GetMapping("/usuarios/me")
    IdentidadDto me(@Parameter(hidden = true) @AuthenticationPrincipal Jwt principal) { return authentication.me(principal); }
    @PostMapping("/auth/renovar")
    IdentidadDto renew(@Parameter(hidden = true) @AuthenticationPrincipal Jwt principal, HttpServletResponse response) {
        var session = authentication.renew(principal);
        transport.writeAuth(response, session.token());
        return session.identidad();
    }
    @PostMapping("/auth/logout")
    ResponseEntity<Void> logout(HttpServletRequest request, HttpServletResponse response) {
        transport.clear(request, response);
        return ResponseEntity.noContent().build();
    }

    public record LoginRequest(@NotBlank @Pattern(regexp = "[A-Za-z0-9][A-Za-z0-9._-]{2,49}") String username,
                               @Schema(format = "password", accessMode = Schema.AccessMode.WRITE_ONLY) @NotBlank @Size(max = 72) String password) {
        @JsonIgnore @Schema(hidden = true) @AssertTrue public boolean isPasswordUtf8Valid() {
            return password != null && password.getBytes(StandardCharsets.UTF_8).length <= 72;
        }
        @Override public String toString() { return "LoginRequest[redacted]"; }
    }
}
