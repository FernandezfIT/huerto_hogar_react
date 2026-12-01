package cl.huertohogar.backend.usuarios;

import org.springframework.security.core.userdetails.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UsuarioDetailsService implements UserDetailsService {
    private final UsuarioRepository usuarios;
    public UsuarioDetailsService(UsuarioRepository usuarios) { this.usuarios = usuarios; }

    @Override @Transactional(readOnly = true)
    public UserDetails loadUserByUsername(String username) {
        Usuario usuario = usuarios.findByUsername(username).orElseThrow(() -> new UsernameNotFoundException("Credenciales no válidas."));
        return User.withUsername(usuario.getUsername()).password(usuario.passwordHash())
                .roles(usuario.getRol()).disabled(!usuario.isActivo()).build();
    }
}
