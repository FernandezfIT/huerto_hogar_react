package huertohogar.integration;

import java.util.*;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

/** Sólo src/test: cuentas/productos nuevos identificados; nunca limpia datos demo ajenos. */
final class CarritoFixtures implements AutoCloseable {
    record Account(long id, String username, String role) { }
    private JdbcTemplate jdbc;
    private TransactionTemplate tx;
    private final Map<String, Account> accounts = new LinkedHashMap<>();
    private final List<String> products = new ArrayList<>();
    private final String suffix = UUID.randomUUID().toString().replace("-", "").substring(0, 12);
    CarritoFixtures(ConfigurableApplicationContext context) {
        rebind(context);
        var encoder = context.getBean(PasswordEncoder.class);
        try {
            for (String key : List.of("ADMIN", "CLIENTE", "CLIENTE2", "VENDEDOR")) {
                String role = key.equals("CLIENTE2") ? "CLIENTE" : key;
                String username = "carttest-" + key.toLowerCase(Locale.ROOT) + "-" + suffix;
                String hash = encoder.encode(password(role));
                jdbc.update("INSERT INTO usuarios(username,password_hash,rol,activo) VALUES (?,?,?,TRUE)", username, hash, role);
                Long id = Objects.requireNonNull(jdbc.queryForObject("SELECT id FROM usuarios WHERE username = ?", Long.class, username));
                accounts.put(key, new Account(id, username, role));
            }
        } catch (RuntimeException error) { close(); throw error; }
    }
    void rebind(ConfigurableApplicationContext context) {
        jdbc = context.getBean(JdbcTemplate.class);
        tx = new TransactionTemplate(context.getBean(PlatformTransactionManager.class));
    }
    Account account(String key) { return Objects.requireNonNull(accounts.get(key)); }
    static String password(String role) { return Objects.requireNonNull(System.getenv("HH_DEMO_" + role + "_PASSWORD")); }
    String product() {
        String id = "TC" + suffix + products.size();
        jdbc.update("INSERT INTO productos(id,categoria_id,nombre,descripcion,precio,precio_oferta,stock,unidad,origen,imagen) VALUES (?, 'frescas', 'Producto test carrito', 'Fixture propio no comercial', 500,300,5,'unidad','Test','/images/manzanas.jpeg')", id);
        products.add(id); return id;
    }
    void clearOwnCart(String key) {
        long uid = account(key).id();
        tx.executeWithoutResult(status -> {
            jdbc.update("DELETE l FROM carrito_lineas l JOIN carritos c ON c.id=l.carrito_id WHERE c.usuario_id=?", uid);
            jdbc.update("DELETE FROM carritos WHERE usuario_id=?", uid);
        });
    }
    void browserEnvironment(ProcessBuilder builder) {
        for (String key : accounts.keySet()) builder.environment().put("HH_UI_" + key + "_USERNAME", account(key).username());
    }
    @Override public void close() {
        tx.executeWithoutResult(status -> {
            for (var account : accounts.values()) {
                jdbc.update("DELETE l FROM carrito_lineas l JOIN carritos c ON c.id=l.carrito_id WHERE c.usuario_id=?", account.id());
                jdbc.update("DELETE FROM carritos WHERE usuario_id=?", account.id());
            }
            for (String product : products) jdbc.update("DELETE FROM productos WHERE id=?", product);
            for (var account : accounts.values()) jdbc.update("DELETE FROM usuarios WHERE id=? AND username=?", account.id(), account.username());
        });
    }
}
