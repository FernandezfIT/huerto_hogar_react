package cl.huertohogar.backend.carrito;

import java.util.List;
import org.junit.jupiter.api.Test;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.json.JsonMapper;
import static org.junit.jupiter.api.Assertions.*;

class CarritoRequestsTest {
    private final JsonMapper json = JsonMapper.builder().disable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES).build();
    @Test void aceptaEnteroJsonYProductoTexto() {
        var dto = json.readValue("{\"productoId\":\"FR001\",\"cantidad\":2}", CarritoRequests.Agregar.class);
        assertEquals("FR001", dto.productoId()); assertEquals(2, dto.cantidad());
    }
    @Test void noTruncaDecimalNiConvierteTextoBooleanOEnteroFueraDeRango() {
        for (String value : List.of("1.5", "1.0", "\"2\"", "true", "2147483648"))
            assertThrows(JacksonException.class, () -> json.readValue("{\"cantidad\":" + value + "}", CarritoRequests.Fijar.class));
    }
    @Test void camposAjenosPreciosORolesNoSeAceptanAunqueMapperGlobalIgnoreUnknown() {
        for (String field : List.of("usuarioId", "rol", "precio", "carritoId"))
            assertThrows(JacksonException.class, () -> json.readValue("{\"productoId\":\"FR001\",\"cantidad\":1,\"" + field + "\":1}", CarritoRequests.Agregar.class));
    }
    @Test void productoNoSeCoaccionaDesdeNumero() {
        assertThrows(JacksonException.class, () -> json.readValue("{\"productoId\":1,\"cantidad\":1}", CarritoRequests.Agregar.class));
    }
}
