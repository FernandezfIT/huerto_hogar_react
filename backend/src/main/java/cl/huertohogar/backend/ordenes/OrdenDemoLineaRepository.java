package cl.huertohogar.backend.ordenes;

import java.util.List;
import org.springframework.data.repository.Repository;

public interface OrdenDemoLineaRepository extends Repository<OrdenDemoLinea, Long> {
    List<OrdenDemoLinea> findByOrden_IdOrderByNumeroAsc(String id);
}
