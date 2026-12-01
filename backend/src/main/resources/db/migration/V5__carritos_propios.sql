-- CRUD de carrito propio. No crea compras/órdenes, no altera stock ni V1-V4.
-- Sin semilla, carritos anónimos o migración de localStorage.
CREATE TABLE carritos (
    id BIGINT NOT NULL AUTO_INCREMENT,
    usuario_id BIGINT NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_carritos_usuario UNIQUE (usuario_id),
    CONSTRAINT fk_carritos_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE carrito_lineas (
    id BIGINT NOT NULL AUTO_INCREMENT,
    carrito_id BIGINT NOT NULL,
    producto_id VARCHAR(20) NOT NULL,
    cantidad INT NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_carrito_linea_producto UNIQUE (carrito_id, producto_id),
    CONSTRAINT fk_carrito_linea_carrito FOREIGN KEY (carrito_id) REFERENCES carritos (id),
    CONSTRAINT fk_carrito_linea_producto FOREIGN KEY (producto_id) REFERENCES productos (id),
    CONSTRAINT ck_carrito_linea_cantidad CHECK (cantidad > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
