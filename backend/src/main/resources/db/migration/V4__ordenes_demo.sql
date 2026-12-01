-- Adaptación de BOLETA/DETALLE_BOLETA del Anexo1: sólo muestras, sin comprador ni comprobante fiscal.
-- No toca precios/stock/productos, no representa compras ni reserva existencias.
SET time_zone = '+00:00';

CREATE TABLE ordenes_demo (
    id VARCHAR(20) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    fecha TIMESTAMP(6) NOT NULL,
    estado VARCHAR(16) NOT NULL,
    origen VARCHAR(8) NOT NULL,
    total DECIMAL(19,0) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT ck_ordenes_demo_id CHECK (id LIKE 'DEMO-%'),
    CONSTRAINT ck_ordenes_demo_estado CHECK (estado = 'DEMO'),
    CONSTRAINT ck_ordenes_demo_origen CHECK (origen = 'DEMO'),
    CONSTRAINT ck_ordenes_demo_total CHECK (total > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE orden_demo_lineas (
    id BIGINT NOT NULL AUTO_INCREMENT,
    orden_id VARCHAR(20) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    numero INT NOT NULL,
    producto_id VARCHAR(20) NOT NULL,
    nombre_producto VARCHAR(120) NOT NULL,
    cantidad INT NOT NULL,
    precio_unitario DECIMAL(19,0) NOT NULL,
    subtotal DECIMAL(19,0) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_orden_demo_linea UNIQUE (orden_id, numero),
    CONSTRAINT fk_orden_demo_linea_orden FOREIGN KEY (orden_id) REFERENCES ordenes_demo (id),
    CONSTRAINT fk_orden_demo_linea_producto FOREIGN KEY (producto_id) REFERENCES productos (id),
    CONSTRAINT ck_orden_demo_linea_numero CHECK (numero > 0),
    CONSTRAINT ck_orden_demo_linea_cantidad CHECK (cantidad > 0),
    CONSTRAINT ck_orden_demo_linea_precio CHECK (precio_unitario > 0),
    CONSTRAINT ck_orden_demo_linea_subtotal CHECK (subtotal = precio_unitario * cantidad)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Instantáneas ficticias fijas. El precio950 de FR001 NO es la oferta actual990: no recalcularla en GET.
INSERT INTO ordenes_demo (id, fecha, estado, origen, total) VALUES
    ('DEMO-001', '2026-11-01 10:00:00', 'DEMO', 'DEMO', 2900),
    ('DEMO-002', '2026-11-02 11:00:00', 'DEMO', 'DEMO', 2400);

INSERT INTO orden_demo_lineas (orden_id, numero, producto_id, nombre_producto, cantidad, precio_unitario, subtotal) VALUES
    ('DEMO-001', 1, 'FR001', 'Manzanas Fuji', 2, 950, 1900),
    ('DEMO-001', 2, 'FR002', 'Naranjas Valencia', 1, 1000, 1000),
    ('DEMO-002', 1, 'FR003', 'Plátanos Cavendish', 3, 800, 2400);
