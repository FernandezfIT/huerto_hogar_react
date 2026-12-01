package cl.huertohogar.backend.carrito;

import cl.huertohogar.backend.catalogo.Producto;
import cl.huertohogar.backend.usuarios.Usuario;
import jakarta.persistence.*;
import java.util.List;
import org.springframework.stereotype.Repository;

@Repository
public class CarritoStore {
    private final EntityManager em;
    public CarritoStore(EntityManager em) { this.em = em; }
    public Usuario cuenta(long id, boolean bloquear) {
        var mode = bloquear ? LockModeType.PESSIMISTIC_WRITE : LockModeType.NONE;
        Usuario account = em.find(Usuario.class, id, mode);
        // Releer incluso si un contexto previo de auth ya contenía la entidad.
        if (account != null) em.refresh(account, mode);
        return account;
    }
    public Carrito propio(long usuarioId) {
        return em.createQuery("select c from Carrito c where c.usuarioId = :uid", Carrito.class)
                .setParameter("uid", usuarioId).setMaxResults(1).getResultList().stream().findFirst().orElse(null);
    }
    public Producto productoBloqueado(String id) {
        // Lectura compartida durante validación: no se reserva ni descuenta stock.
        Producto product = em.find(Producto.class, id, LockModeType.PESSIMISTIC_READ);
        if (product != null) em.refresh(product, LockModeType.PESSIMISTIC_READ);
        return product;
    }
    public Carrito crear(long usuarioId) { var cart = new Carrito(usuarioId); em.persist(cart); return cart; }
    public CarritoLinea linea(Carrito cart, String productoId) {
        return em.createQuery("select l from CarritoLinea l join fetch l.producto p where l.carrito = :cart and p.id = :pid", CarritoLinea.class)
                .setParameter("cart", cart).setParameter("pid", productoId).setMaxResults(1).getResultList().stream().findFirst().orElse(null);
    }
    public List<CarritoLinea> lineas(Carrito cart) {
        return em.createQuery("select l from CarritoLinea l join fetch l.producto p join fetch p.categoria where l.carrito = :cart order by p.id", CarritoLinea.class)
                .setParameter("cart", cart).getResultList();
    }
    public void insertar(CarritoLinea line) { em.persist(line); }
    public void eliminar(CarritoLinea line) { em.remove(line); }
    public void flush() { em.flush(); }
}
