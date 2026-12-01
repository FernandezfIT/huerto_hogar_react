package cl.huertohogar.backend.ordenes;

import io.swagger.v3.oas.annotations.media.Schema;
import java.math.BigDecimal;

public record OrdenResumenDto(String id, @Schema(format = "date-time") String fecha,
        String estado, String origen, @Schema(description = "Importe ficticio CLP, escala0.") BigDecimal total,
        String advertencia) { }
