package cl.huertohogar.backend.ordenes;

import java.math.BigDecimal;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional(readOnly = true)
public class OrdenDemoService {
    public static final String ADVERTENCIA = "Órdenes de demostración; no generadas por compras en esta entrega.";
    private final OrdenDemoRepository ordenes;
    private final OrdenDemoLineaRepository lineas;
    public OrdenDemoService(OrdenDemoRepository ordenes, OrdenDemoLineaRepository lineas) {
        this.ordenes = ordenes; this.lineas = lineas;
    }
    public List<OrdenResumenDto> lista() {
        return ordenes.findAllByOrderByFechaDescIdAsc().stream().map(orden -> new OrdenResumenDto(orden.getId(),
                orden.getFecha().toString(), orden.getEstado(), orden.getOrigen(), orden.getTotal(), ADVERTENCIA)).toList();
    }
    public OrdenDetalleDto detalle(String id) {
        if (!id.matches("DEMO-[A-Za-z0-9_-]{1,15}")) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        OrdenDemo orden = ordenes.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        var detalle = lineas.findByOrden_IdOrderByNumeroAsc(id).stream().map(linea -> new OrdenDetalleDto.Linea(
                linea.getProductoId(), linea.getNombreProducto(), linea.getCantidad(), linea.getPrecioUnitario(), linea.getSubtotal())).toList();
        BigDecimal total = detalle.stream().map(OrdenDetalleDto.Linea::subtotal).reduce(BigDecimal.ZERO, BigDecimal::add);
        if (detalle.isEmpty() || total.compareTo(orden.getTotal()) != 0) throw new IllegalStateException("Instantánea DEMO inconsistente.");
        return new OrdenDetalleDto(orden.getId(), orden.getFecha().toString(), orden.getEstado(), orden.getOrigen(), orden.getTotal(), ADVERTENCIA, detalle);
    }
}
