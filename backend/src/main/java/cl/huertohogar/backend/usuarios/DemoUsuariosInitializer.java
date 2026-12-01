package cl.huertohogar.backend.usuarios;

import java.nio.charset.StandardCharsets;
import java.util.List;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.env.Environment;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@Profile("demo")
public class DemoUsuariosInitializer implements ApplicationRunner {
    private final UsuarioRepository usuarios;
    private final PasswordEncoder encoder;
    private final Environment environment;
    public DemoUsuariosInitializer(UsuarioRepository usuarios, PasswordEncoder encoder, Environment environment) {
        this.usuarios = usuarios; this.encoder = encoder; this.environment = environment;
    }

    @Override @Transactional
    public void run(ApplicationArguments args) {
        for (String rol : List.of("ADMIN", "VENDEDOR", "CLIENTE")) {
            String username = switch (rol) { case "ADMIN" -> "admin.demo"; case "VENDEDOR" -> "vendedor.demo"; default -> "cliente.demo"; };
            var existing = usuarios.findByUsername(username);
            if (existing.isPresent()) {
                if (!existing.get().getRol().equals(rol)) throw new IllegalStateException("Cuenta demo existente con rol incompatible; no se modificó.");
                continue; // Ni rehash, reset de clave ni reactivación al reiniciar.
            }
            String password = environment.getProperty("HH_DEMO_" + rol + "_PASSWORD");
            if (password == null || password.isBlank() || password.getBytes(StandardCharsets.UTF_8).length < 16
                    || password.getBytes(StandardCharsets.UTF_8).length > 72) {
                throw new IllegalStateException("Falta credencial demo externa válida para " + rol + "; requiere16–72 bytes UTF-8.");
            }
            usuarios.save(new Usuario(username, encoder.encode(password), rol));
        }
    }
}
