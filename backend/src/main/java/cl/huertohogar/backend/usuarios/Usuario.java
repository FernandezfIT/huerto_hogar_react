package cl.huertohogar.backend.usuarios;

import jakarta.persistence.*;
import com.fasterxml.jackson.annotation.JsonIgnore;

@Entity
@Table(name = "usuarios")
public class Usuario {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false, unique = true, length = 50)
    private String username;
    @JsonIgnore
    @Column(name = "password_hash", nullable = false, length = 100)
    private String passwordHash;
    @Column(nullable = false, length = 16)
    private String rol;
    @Column(nullable = false)
    private boolean activo = true;

    protected Usuario() { }
    Usuario(String username, String passwordHash, String rol) {
        this.username = username; this.passwordHash = passwordHash; this.rol = rol;
    }
    public Long getId() { return id; }
    public String getUsername() { return username; }
    @JsonIgnore String passwordHash() { return passwordHash; }
    public String getRol() { return rol; }
    public boolean isActivo() { return activo; }
}
