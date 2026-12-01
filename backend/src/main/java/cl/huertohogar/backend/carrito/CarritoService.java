package cl.huertohogar.backend.carrito;

import cl.huertohogar.backend.catalogo.Producto;
import cl.huertohogar.backend.catalogo.ProductoDto;
import cl.huertohogar.backend.shared.ApiProblem;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Set;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CarritoService {
    private final CarritoStore store;
    public CarritoService(CarritoStore store) { this.store = store; }

    @Transactional(readOnly = true)
    public CarritoDto consultar(long uid, String rol) {
        cuenta(uid, rol, false);
        return dto(store.propio(uid)); // GET nunca crea cabecera/líneas.
    }
    @Transactional
    public CarritoDto agregar(long uid, String rol, String productoId, int cantidad) {
        validarId(productoId); validarCantidad(cantidad);
        cuenta(uid, rol, true); // Serializa TODAS las escrituras del mismo dueño, incluso primer carrito.
        Producto product = producto(productoId);
        Carrito cart = store.propio(uid);
        CarritoLinea line = cart == null ? null : store.linea(cart, product.getId());
        long result = (long) cantidad + (line == null ? 0 : line.getCantidad());
        stock(product, result);
        if (cart == null) cart = store.crear(uid);
        if (line == null) store.insertar(new CarritoLinea(cart, product, (int) result));
        else line.setCantidad((int) result);
        store.flush();
        return dto(cart);
    }
    @Transactional
    public CarritoDto fijar(long uid, String rol, String productoId, int cantidad) {
        validarId(productoId); validarCantidad(cantidad); cuenta(uid, rol, true);
        Carrito cart = store.propio(uid);
        CarritoLinea line = cart == null ? null : store.linea(cart, productoId);
        if (line == null) throw noExiste();
        Producto product = producto(line.getProducto().getId());
        stock(product, cantidad); line.setCantidad(cantidad); store.flush();
        return dto(cart);
    }
    @Transactional
    public void eliminar(long uid, String rol, String productoId) {
        validarId(productoId); cuenta(uid, rol, true);
        Carrito cart = store.propio(uid);
        CarritoLinea line = cart == null ? null : store.linea(cart, productoId);
        if (line != null) { store.eliminar(line); store.flush(); }
    }
    private void cuenta(long uid, String rol, boolean lock) {
        var account = store.cuenta(uid, lock);
        if (account == null || !account.isActivo() || !account.getRol().equals(rol))
            throw new ApiProblem(401, "NO_AUTENTICADO", "La identidad ya no está vigente.");
        if (!Set.of("ADMIN", "CLIENTE").contains(rol)) throw new ApiProblem(403, "ACCESO_DENEGADO", "Este rol no puede usar el carrito.");
    }
    private Producto producto(String id) {
        Producto product = store.productoBloqueado(id);
        if (product == null) throw noExiste();
        return product;
    }
    private void stock(Producto product, long quantity) {
        if (quantity > Integer.MAX_VALUE || product.getStock() < quantity)
            throw new ApiProblem(409, "STOCK_INSUFICIENTE", "La cantidad solicitada supera el stock visible. Actualiza el carrito.");
    }
    private CarritoDto dto(Carrito cart) {
        if (cart == null) return CarritoDto.vacio();
        var lines = new ArrayList<CarritoDto.Linea>(); var warnings = new ArrayList<String>();
        BigDecimal total = BigDecimal.ZERO; long units = 0;
        for (var line : store.lineas(cart)) {
            Producto product = line.getProducto();
            BigDecimal unit = product.getPrecioOferta() == null ? product.getPrecio() : product.getPrecioOferta();
            BigDecimal subtotal = unit.multiply(BigDecimal.valueOf(line.getCantidad()));
            boolean available = product.getStock() >= line.getCantidad();
            if (!available) warnings.add(product.getId() + ": cantidad guardada superior al stock visible; no se ha reservado stock.");
            lines.add(new CarritoDto.Linea(ProductoDto.desde(product), line.getCantidad(), unit, subtotal, available));
            total = total.add(subtotal); units = Math.addExact(units, line.getCantidad());
        }
        return new CarritoDto(lines, units, total, warnings);
    }
    static void validarId(String value) {
        if (value == null || !value.matches("[A-Za-z0-9._-]{1,20}")) throw new ApiProblem(400, "ENTRADA_INVALIDA", "Identificador de producto inválido.");
    }
    static void validarCantidad(int value) {
        if (value <= 0) throw new ApiProblem(400, "ENTRADA_INVALIDA", "La cantidad debe ser un entero positivo.");
    }
    private ApiProblem noExiste() { return new ApiProblem(404, "RECURSO_NO_ENCONTRADO", "El producto o la línea propia no existe."); }
}
