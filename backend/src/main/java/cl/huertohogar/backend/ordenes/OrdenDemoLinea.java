package cl.huertohogar.backend.ordenes;

import cl.huertohogar.backend.catalogo.Producto;
import jakarta.persistence.*;
import java.math.BigDecimal;
import org.hibernate.annotations.Immutable;

@Entity @Immutable
@Table(name = "orden_demo_lineas")
public class OrdenDemoLinea {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "orden_id", nullable = false) private OrdenDemo orden;
    @Column(nullable = false) private int numero;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "producto_id", nullable = false) private Producto producto;
    @Column(name = "nombre_producto", nullable = false, length = 120) private String nombreProducto;
    @Column(nullable = false) private int cantidad;
    @Column(name = "precio_unitario", nullable = false, precision = 19, scale = 0) private BigDecimal precioUnitario;
    @Column(nullable = false, precision = 19, scale = 0) private BigDecimal subtotal;
    protected OrdenDemoLinea() { }
    public String getProductoId() { return producto.getId(); }
    public String getNombreProducto() { return nombreProducto; }
    public int getCantidad() { return cantidad; }
    public BigDecimal getPrecioUnitario() { return precioUnitario; }
    public BigDecimal getSubtotal() { return subtotal; }
}
