CREATE TABLE roles (
    nombre VARCHAR(16) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    PRIMARY KEY (nombre)
) ENGINE=InnoDB;

INSERT INTO roles (nombre) VALUES ('ADMIN'), ('VENDEDOR'), ('CLIENTE'), ('INVITADO');

CREATE TABLE usuarios (
    id BIGINT NOT NULL AUTO_INCREMENT,
    username VARCHAR(50) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    password_hash VARCHAR(100) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    rol VARCHAR(16) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    PRIMARY KEY (id),
    CONSTRAINT uk_usuarios_username UNIQUE (username),
    CONSTRAINT fk_usuarios_rol FOREIGN KEY (rol) REFERENCES roles (nombre),
    CONSTRAINT ck_usuarios_rol_autenticado CHECK (rol IN ('ADMIN', 'VENDEDOR', 'CLIENTE'))
) ENGINE=InnoDB;

-- Sin passwords ni cuentas en SQL. El inicializador del perfil demo sólo crea ausentes.
