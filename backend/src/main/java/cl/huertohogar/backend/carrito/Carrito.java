package cl.huertohogar.backend.carrito;

import jakarta.persistence.*;

@Entity
@Table(name = "carritos", uniqueConstraints = @UniqueConstraint(name = "uk_carritos_usuario", columnNames = "usuario_id"))
public class Carrito {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(name = "usuario_id", nullable = false, unique = true)
    private Long usuarioId;
    protected Carrito() { }
    public Carrito(long usuarioId) { this.usuarioId = usuarioId; }
    public Long getId() { return id; }
    public Long getUsuarioId() { return usuarioId; }
}
