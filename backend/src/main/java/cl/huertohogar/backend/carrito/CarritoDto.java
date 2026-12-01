package cl.huertohogar.backend.carrito;

import cl.huertohogar.backend.catalogo.ProductoDto;
import io.swagger.v3.oas.annotations.media.Schema;
import java.math.BigDecimal;
import java.util.List;

/** Sólo cantidades, producto actual y totales confirmados. Sin usuarioId/hash/token. */
public record CarritoDto(List<Linea> lineas, long totalUnidades, BigDecimal total, List<String> advertencias) {
    public CarritoDto { lineas = List.copyOf(lineas); advertencias = List.copyOf(advertencias); }
    public static CarritoDto vacio() { return new CarritoDto(List.of(), 0, BigDecimal.ZERO, List.of()); }
    @Schema(name = "CarritoLineaDto")
    public record Linea(ProductoDto producto, int cantidad, BigDecimal precioUnitario, BigDecimal subtotal, boolean disponible) { }
}
