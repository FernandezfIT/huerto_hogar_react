package cl.huertohogar.backend.carrito;

import cl.huertohogar.backend.catalogo.*;
import cl.huertohogar.backend.shared.ApiProblem;
import cl.huertohogar.backend.usuarios.Usuario;
import java.math.BigDecimal;
import java.util.*;
import org.junit.jupiter.api.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

/** Reglas con store mock; no demuestra SQL, rollback o exclusión real entre requests. */
class CarritoServiceTest {
    CarritoStore store; CarritoService service; Usuario account; Producto product;
    Carrito cart; List<CarritoLinea> lines;
    @BeforeEach void prepare() {
        store = mock(CarritoStore.class); service = new CarritoService(store); lines = new ArrayList<>();
        account = mock(Usuario.class); when(account.isActivo()).thenReturn(true); when(account.getRol()).thenReturn("CLIENTE");
        when(store.cuenta(eq(3L), anyBoolean())).thenReturn(account);
        Categoria category = mock(Categoria.class); when(category.getId()).thenReturn("frescas"); when(category.getNombre()).thenReturn("Frutas Frescas");
        product = mock(Producto.class); when(product.getId()).thenReturn("FR001"); when(product.getNombre()).thenReturn("Manzanas Fuji");
        when(product.getCategoria()).thenReturn(category); when(product.getPrecio()).thenReturn(new BigDecimal("1200"));
        when(product.getPrecioOferta()).thenReturn(new BigDecimal("990")); when(product.getStock()).thenReturn(150);
        when(store.productoBloqueado("FR001")).thenReturn(product);
        when(store.propio(3L)).thenAnswer(i -> cart);
        when(store.crear(3L)).thenAnswer(i -> { cart = new Carrito(3); return cart; });
        when(store.linea(any(), anyString())).thenAnswer(i -> lines.stream().filter(l -> l.getProducto().getId().equals(i.getArgument(1))).findFirst().orElse(null));
        when(store.lineas(any())).thenAnswer(i -> List.copyOf(lines));
        doAnswer(i -> { lines.add(i.getArgument(0)); return null; }).when(store).insertar(any());
        doAnswer(i -> { lines.remove(i.getArgument(0)); return null; }).when(store).eliminar(any());
    }
    @Test void getVacioNoCreaFilasYTotalesSonCero() {
        var dto = service.consultar(3, "CLIENTE"); assertTrue(dto.lineas().isEmpty()); assertEquals(0, dto.totalUnidades()); assertEquals(BigDecimal.ZERO, dto.total());
        verify(store, never()).crear(anyLong()); verify(store, never()).insertar(any()); verify(store).cuenta(3, false);
    }
    @Test void postSumaSinDuplicarYPrecioEsDelCatalogo() {
        service.agregar(3, "CLIENTE", "FR001", 1); var dto = service.agregar(3, "CLIENTE", "FR001", 2);
        assertEquals(1, dto.lineas().size()); assertEquals(3, dto.totalUnidades()); assertEquals(new BigDecimal("2970"), dto.total());
        verify(store, times(2)).cuenta(3, true); verify(store, times(1)).crear(3); verify(store, times(1)).insertar(any());
    }
    @Test void cantidadInvalidaNiSiquieraTocaStore() {
        for (int value : List.of(0, -1)) assertEquals(400, assertThrows(ApiProblem.class, () -> service.agregar(3, "CLIENTE", "FR001", value)).status());
        verifyNoInteractions(store);
    }
    @Test void stockCeroOExcesoNoCreaCarrito() {
        when(product.getStock()).thenReturn(0);
        assertEquals("STOCK_INSUFICIENTE", assertThrows(ApiProblem.class, () -> service.agregar(3, "CLIENTE", "FR001", 1)).codigo());
        when(product.getStock()).thenReturn(2);
        assertEquals(409, assertThrows(ApiProblem.class, () -> service.agregar(3, "CLIENTE", "FR001", 3)).status());
        verify(store, never()).crear(anyLong()); verify(store, never()).insertar(any());
    }
    @Test void putFijaCantidadAbsolutaYRechazaAusente() {
        assertEquals(404, assertThrows(ApiProblem.class, () -> service.fijar(3, "CLIENTE", "FR001", 2)).status());
        service.agregar(3, "CLIENTE", "FR001", 3);
        assertEquals(1, service.fijar(3, "CLIENTE", "FR001", 1).totalUnidades());
    }
    @Test void deleteEsIdempotenteYNoCreaCabecera() {
        service.eliminar(3, "CLIENTE", "FR001"); verify(store, never()).crear(anyLong());
        service.agregar(3, "CLIENTE", "FR001", 1);
        service.eliminar(3, "CLIENTE", "FR001"); service.eliminar(3, "CLIENTE", "FR001");
        assertTrue(service.consultar(3, "CLIENTE").lineas().isEmpty()); verify(store, times(1)).eliminar(any());
    }
    @Test void getStockReducidoConservaCantidadYAdvierteConPreciosActuales() {
        service.agregar(3, "CLIENTE", "FR001", 3);
        when(product.getStock()).thenReturn(1); when(product.getPrecioOferta()).thenReturn(null);
        var dto = service.consultar(3, "CLIENTE"); assertEquals(3, dto.lineas().getFirst().cantidad()); assertFalse(dto.lineas().getFirst().disponible());
        assertEquals(new BigDecimal("3600"), dto.total()); assertEquals(1, dto.advertencias().size());
        assertThrows(UnsupportedOperationException.class, () -> dto.lineas().clear());
    }
    @Test void cuentaInactivaRolDesactualizadoOVendedorNoLeenCarrito() {
        when(account.isActivo()).thenReturn(false);
        assertEquals(401, assertThrows(ApiProblem.class, () -> service.consultar(3, "CLIENTE")).status());
        when(account.isActivo()).thenReturn(true);
        assertEquals(401, assertThrows(ApiProblem.class, () -> service.consultar(3, "ADMIN")).status());
        when(account.getRol()).thenReturn("VENDEDOR");
        assertEquals(403, assertThrows(ApiProblem.class, () -> service.consultar(3, "VENDEDOR")).status());
    }
    @Test void sumaNoDesbordaEnteroNiActualizaCantidad() {
        when(product.getStock()).thenReturn(Integer.MAX_VALUE);
        service.agregar(3, "CLIENTE", "FR001", Integer.MAX_VALUE);
        assertEquals(409, assertThrows(ApiProblem.class, () -> service.agregar(3, "CLIENTE", "FR001", 1)).status());
        assertEquals(Integer.MAX_VALUE, lines.getFirst().getCantidad());
    }
    @Test void productoOIdInvalidoNoCreaCarrito() {
        assertEquals(400, assertThrows(ApiProblem.class, () -> service.agregar(3, "CLIENTE", "../otra", 1)).status());
        assertEquals(404, assertThrows(ApiProblem.class, () -> service.agregar(3, "CLIENTE", "FR-NO", 1)).status());
        verify(store, never()).crear(anyLong());
    }
}
