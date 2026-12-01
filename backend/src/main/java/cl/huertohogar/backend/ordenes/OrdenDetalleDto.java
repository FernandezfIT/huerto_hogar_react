package cl.huertohogar.backend.ordenes;

import io.swagger.v3.oas.annotations.media.Schema;
import java.math.BigDecimal;
import java.util.List;

public record OrdenDetalleDto(String id, @Schema(format = "date-time") String fecha,
        String estado, String origen, BigDecimal total, String advertencia, List<Linea> lineas) {
    public OrdenDetalleDto { lineas = List.copyOf(lineas); }
    public record Linea(String productoId, String nombreProducto, int cantidad,
                        BigDecimal precioUnitario, BigDecimal subtotal) { }
}
