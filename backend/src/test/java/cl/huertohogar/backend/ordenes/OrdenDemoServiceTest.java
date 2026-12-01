package cl.huertohogar.backend.ordenes;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.*;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;
import static org.junit.jupiter.api.Assertions.*;

/** Unitarias con repositorios stub; no acreditar BD por estas pruebas. */
class OrdenDemoServiceTest {
    @Test void detalleUsaInstantaneaYTotalesPersistidos() {
        var dto = service(List.of(line("FR001", 2, 950)), new BigDecimal("1900")).detalle("DEMO-001");
        assertEquals("DEMO", dto.origen());
        assertEquals(new BigDecimal("950"), dto.lineas().getFirst().precioUnitario());
        assertEquals(new BigDecimal("1900"), dto.total());
        assertTrue(dto.advertencia().contains("no generadas por compras"));
        assertThrows(UnsupportedOperationException.class, () -> dto.lineas().clear());
    }
    @Test void detalleSinLineasOCorruptoNoFingeUnaOrdenValida() {
        assertThrows(IllegalStateException.class, () -> service(List.of(), BigDecimal.TEN).detalle("DEMO-001"));
        assertThrows(IllegalStateException.class, () -> service(List.of(line("FR001", 2, 950)), BigDecimal.TEN).detalle("DEMO-001"));
    }
    @Test void identificadorAjenoOAusenteEs404() {
        var service = service(List.of(line("FR001", 2, 950)), new BigDecimal("1900"));
        for (String id : List.of("compra-real", "DEMO-AUSENTE")) {
            assertEquals(404, assertThrows(ResponseStatusException.class, () -> service.detalle(id)).getStatusCode().value());
        }
    }
    @Test void repositoriosNoPublicanOperacionesDeEscritura() {
        for (Class<?> type : List.of(OrdenDemoRepository.class, OrdenDemoLineaRepository.class)) {
            assertTrue(Arrays.stream(type.getMethods()).noneMatch(m -> m.getName().startsWith("save") || m.getName().startsWith("delete")));
        }
    }
    private OrdenDemoService service(List<OrdenDemoLinea> details, BigDecimal total) {
        OrdenDemo header = new OrdenDemo() {
            @Override public String getId() { return "DEMO-001"; }
            @Override public Instant getFecha() { return Instant.parse("2026-11-01T10:00:00Z"); }
            @Override public String getEstado() { return "DEMO"; }
            @Override public String getOrigen() { return "DEMO"; }
            @Override public BigDecimal getTotal() { return total; }
        };
        OrdenDemoRepository headers = new OrdenDemoRepository() {
            public List<OrdenDemo> findAllByOrderByFechaDescIdAsc() { return List.of(header); }
            public Optional<OrdenDemo> findById(String id) { return id.equals(header.getId()) ? Optional.of(header) : Optional.empty(); }
        };
        return new OrdenDemoService(headers, id -> details);
    }
    private OrdenDemoLinea line(String id, int quantity, int price) {
        return new OrdenDemoLinea() {
            @Override public String getProductoId() { return id; }
            @Override public String getNombreProducto() { return "Nombre histórico DEMO"; }
            @Override public int getCantidad() { return quantity; }
            @Override public BigDecimal getPrecioUnitario() { return BigDecimal.valueOf(price); }
            @Override public BigDecimal getSubtotal() { return BigDecimal.valueOf((long) quantity * price); }
        };
    }
}
