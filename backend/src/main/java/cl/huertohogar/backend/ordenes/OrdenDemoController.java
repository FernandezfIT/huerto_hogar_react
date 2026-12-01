package cl.huertohogar.backend.ordenes;

import java.util.List;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/ordenes")
public class OrdenDemoController {
    private final OrdenDemoService service;
    public OrdenDemoController(OrdenDemoService service) { this.service = service; }
    @GetMapping public List<OrdenResumenDto> lista() { return service.lista(); }
    @GetMapping("/{id}") public OrdenDetalleDto detalle(@PathVariable String id) { return service.detalle(id); }
}
