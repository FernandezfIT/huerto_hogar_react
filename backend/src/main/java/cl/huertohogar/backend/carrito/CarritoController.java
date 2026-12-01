package cl.huertohogar.backend.carrito;

import io.swagger.v3.oas.annotations.Parameter;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/carrito")
public class CarritoController {
    private final CarritoService carts;
    public CarritoController(CarritoService carts) { this.carts = carts; }
    @GetMapping
    CarritoDto consultar(@Parameter(hidden = true) @AuthenticationPrincipal Jwt principal) {
        return carts.consultar(uid(principal), rol(principal));
    }
    @PostMapping("/lineas")
    CarritoDto agregar(@Parameter(hidden = true) @AuthenticationPrincipal Jwt principal, @Valid @RequestBody CarritoRequests.Agregar body) {
        return carts.agregar(uid(principal), rol(principal), body.productoId(), body.cantidad());
    }
    @PutMapping("/lineas/{productoId}")
    CarritoDto fijar(@Parameter(hidden = true) @AuthenticationPrincipal Jwt principal, @PathVariable String productoId, @Valid @RequestBody CarritoRequests.Fijar body) {
        return carts.fijar(uid(principal), rol(principal), productoId, body.cantidad());
    }
    @DeleteMapping("/lineas/{productoId}")
    ResponseEntity<Void> eliminar(@Parameter(hidden = true) @AuthenticationPrincipal Jwt principal, @PathVariable String productoId) {
        carts.eliminar(uid(principal), rol(principal), productoId);
        return ResponseEntity.noContent().build();
    }
    // El principal procede del validador JWT/cuenta C2. Nunca un id del body/URL/query.
    private long uid(Jwt principal) { return Long.parseLong(principal.getSubject()); }
    private String rol(Jwt principal) { return principal.getClaimAsStringList("roles").getFirst(); }
}
