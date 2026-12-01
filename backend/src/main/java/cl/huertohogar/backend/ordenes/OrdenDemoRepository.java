package cl.huertohogar.backend.ordenes;

import java.util.List;
import java.util.Optional;
import org.springframework.data.repository.Repository;

/** Sólo lectura: no hereda save/delete. */
public interface OrdenDemoRepository extends Repository<OrdenDemo, String> {
    List<OrdenDemo> findAllByOrderByFechaDescIdAsc();
    Optional<OrdenDemo> findById(String id);
}
