package cl.huertohogar.backend.carrito;

import cl.huertohogar.backend.catalogo.Producto;
import jakarta.persistence.*;

@Entity
@Table(name = "carrito_lineas", uniqueConstraints = @UniqueConstraint(name = "uk_carrito_linea_producto", columnNames = {"carrito_id", "producto_id"}))
public class CarritoLinea {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "carrito_id", nullable = false)
    private Carrito carrito;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "producto_id", nullable = false)
    private Producto producto;
    @Column(nullable = false)
    private int cantidad;
    protected CarritoLinea() { }
    public CarritoLinea(Carrito carrito, Producto producto, int cantidad) {
        this.carrito = carrito; this.producto = producto; setCantidad(cantidad);
    }
    public Producto getProducto() { return producto; }
    public int getCantidad() { return cantidad; }
    public void setCantidad(int value) {
        if (value <= 0) throw new IllegalArgumentException("Cantidad no positiva.");
        cantidad = value;
    }
}
