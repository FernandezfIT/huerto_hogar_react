package cl.huertohogar.backend.ordenes;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import org.hibernate.annotations.Immutable;

@Entity @Immutable
@Table(name = "ordenes_demo")
public class OrdenDemo {
    @Id @Column(length = 20) private String id;
    @Column(nullable = false) private Instant fecha;
    @Column(nullable = false, length = 16) private String estado;
    @Column(nullable = false, length = 8) private String origen;
    @Column(nullable = false, precision = 19, scale = 0) private BigDecimal total;
    protected OrdenDemo() { }
    public String getId() { return id; }
    public Instant getFecha() { return fecha; }
    public String getEstado() { return estado; }
    public String getOrigen() { return origen; }
    public BigDecimal getTotal() { return total; }
}
