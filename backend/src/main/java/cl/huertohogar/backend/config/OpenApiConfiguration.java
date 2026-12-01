package cl.huertohogar.backend.config;

import io.swagger.v3.oas.models.*;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.media.*;
import io.swagger.v3.oas.models.responses.*;
import io.swagger.v3.oas.models.security.*;
import io.swagger.v3.oas.models.servers.Server;
import java.util.List;
import org.springdoc.core.customizers.OpenApiCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration(proxyBeanMethods = false)
public class OpenApiConfiguration {
    @Bean OpenAPI huertoHogarApi() {
        return new OpenAPI().info(new Info().title("HuertoHogar EV3").version("v1")
                .description("API real implementada. Swagger sólo ADMIN. JWT en cookie HttpOnly automática: "
                        + "iniciar sesión desde la app; no copiar JWT ni usar Authorize para pegar tokens. "
                        + "Swagger añade X-XSRF-TOKEN desde la cookie CSRF en cada solicitud del mismo origen. "
                        + "Carrito propio ADMIN/CLIENTE persistido: importes del catálogo vigente, sin reserva de stock. Órdenes DEMO sólo lectura: no son compras ni boletas fiscales. No hay checkout o CRUDusuarios/productos."))
                .servers(List.of(new Server().url("/").description("Mismo origen que Swagger; compatible con proxy sin quitar prefijos.")))
                .components(new Components().addSecuritySchemes("cookieAuth", new SecurityScheme()
                        .type(SecurityScheme.Type.APIKEY).in(SecurityScheme.In.COOKIE).name("HH_AUTH")
                        .description("JWT HttpOnly enviado automáticamente por el navegador. No leerlo desde JS ni ingresarlo en Authorize."))
                        .addSchemas("ApiError", apiErrorSchema()));
    }

    /** Documenta sólo las rutas reales; no modifica fuentes/DTO de A ni inventa endpoints pendientes de B. */
    @Bean OpenApiCustomizer permisosYRespuestas() {
        return api -> {
            api.getPaths().forEach((path, item) -> item.readOperationsMap().forEach((method, operation) -> {
            boolean post = method == PathItem.HttpMethod.POST;
            boolean unsafe = post || method == PathItem.HttpMethod.PUT || method == PathItem.HttpMethod.DELETE;
            boolean cart = path.startsWith("/api/v1/carrito");
            boolean publico = path.startsWith("/api/v1/productos") || path.equals("/api/v1/categorias")
                    || path.equals("/api/v1/auth/csrf") || path.equals("/api/v1/auth/login") || path.equals("/api/v1/auth/logout");
            boolean orden = path.startsWith("/api/v1/ordenes");
            String tag = cart ? "CarritoPropio" : orden ? "OrdenesDemo" : path.startsWith("/api/v1/auth/") || path.equals("/api/v1/usuarios/me") ? "Autenticacion" : "Catalogo";
            operation.setTags(List.of(tag));
            operation.setSecurity(publico ? List.of() : List.of(new SecurityRequirement().addList("cookieAuth")));
            String id = operationId(path, method);
            operation.setOperationId(id);
            operation.setSummary(summary(id));
            String acceso = cart ? "Sólo ADMIN/CLIENTE y carrito del principal; no acepta usuarioId/precios. GET no crea filas. POST suma, PUT fija cantidad absoluta, DELETE es idempotente. Sin reintento automático de escrituras; ante resultado perdido consultar GET. Sin compra ni reserva/descuento de stock. "
                    : orden ? "Sólo ADMIN/VENDEDOR. Instantáneas ficticias; sin comprador, creación o descuento de stock. "
                    : publico ? "Público por autorización. " : "ADMIN/VENDEDOR/CLIENTE, cuenta activa y rol vigente en BD. ";
            operation.setDescription(acceso + (unsafe ? "CSRF obligatorio: X-XSRF-TOKEN, automático en Swagger. " : "")
                    + (path.endsWith("/logout") ? "Limpia cookies incluso con JWT vencido; no revoca copias externas antes deexp." : ""));
            if (path.endsWith("/logout") || (cart && method == PathItem.HttpMethod.DELETE))
                operation.setResponses(new ApiResponses().addApiResponse("204", new ApiResponse().description(cart ? "Línea propia eliminada o ya ausente; sin body." : "Cookies limpiadas; sin body.")));
            if (!publico || path.endsWith("/login")) error(operation, "401", "Credencial ausente/inválida/vencida o cuenta no vigente.");
            if (!publico || unsafe) error(operation, "403", "CSRF_INVALIDO o ACCESO_DENEGADO; no son equivalentes.");
            if (path.endsWith("/login")) error(operation, "400", "Entrada JSON inválida; password máxima72bytes UTF-8.");
            if (cart && unsafe) error(operation, "400", "ENTRADA_INVALIDA: ID textual y cantidad JSON entera positiva; sin campos adicionales.");
            if (cart && (post || method == PathItem.HttpMethod.PUT)) {
                error(operation, "404", "Producto inexistente o línea propia ausente al hacer PUT.");
                error(operation, "409", "STOCK_INSUFICIENTE: no se modificó el carrito. Actualizar explícitamente.");
            }
            if (path.endsWith("/{id}")) error(operation, "404", "Recurso inexistente.");
            if (!path.endsWith("/logout") && !path.endsWith("/csrf")) error(operation, "503", "No se pudo consultar el almacenamiento/autenticación.");
            }));
            // springdoc puede podar el esquema inicial antes del customizer; registrar junto a las refs añadidas aquí.
            if (api.getComponents() == null) api.setComponents(new Components());
            api.getComponents().addSchemas("ApiError", apiErrorSchema());
        };
    }
    private static Schema<?> apiErrorSchema() {
        return new ObjectSchema().addProperty("codigo", new StringSchema()).addProperty("mensaje", new StringSchema())
                .required(List.of("codigo", "mensaje"));
    }
    private static void error(Operation operation, String status, String description) {
        if (operation.getResponses() == null) operation.setResponses(new ApiResponses());
        operation.getResponses().putIfAbsent(status, new ApiResponse().description(description)
                .content(new Content().addMediaType("application/json", new MediaType().schema(new Schema<>().$ref("#/components/schemas/ApiError")))));
    }
    private static String operationId(String path, PathItem.HttpMethod method) {
        String cart = switch (path) {
            case "/api/v1/carrito" -> method == PathItem.HttpMethod.GET ? "carritoConsultar" : null;
            case "/api/v1/carrito/lineas" -> method == PathItem.HttpMethod.POST ? "carritoAgregar" : null;
            case "/api/v1/carrito/lineas/{productoId}" -> method == PathItem.HttpMethod.PUT ? "carritoFijar" : method == PathItem.HttpMethod.DELETE ? "carritoEliminar" : null;
            default -> null;
        };
        if (cart != null) return cart;
        return switch (path) {
            case "/api/v1/productos" -> "catalogoLista";
            case "/api/v1/productos/{id}" -> "catalogoDetalle";
            case "/api/v1/categorias" -> "categorias";
            case "/api/v1/auth/csrf" -> "csrf";
            case "/api/v1/auth/login" -> "login";
            case "/api/v1/usuarios/me" -> "me";
            case "/api/v1/auth/renovar" -> "renovar";
            case "/api/v1/auth/logout" -> "logout";
            case "/api/v1/ordenes" -> "ordenesLista";
            case "/api/v1/ordenes/{id}" -> "ordenesDetalle";
            default -> throw new IllegalStateException("Nueva API sin documentar: coordinar contrato y permisos antes de publicarla.");
        };
    }
    private static String summary(String id) {
        return switch (id) {
            case "carritoConsultar" -> "Consultar carrito propio sin crear filas";
            case "carritoAgregar" -> "Sumar cantidad de producto al carrito propio";
            case "carritoFijar" -> "Fijar cantidad absoluta de una línea propia";
            case "carritoEliminar" -> "Eliminar línea propia, incluso si ya estaba ausente";
            case "catalogoLista" -> "Lista de productos";
            case "catalogoDetalle" -> "Detalle de producto";
            case "categorias" -> "Categorías";
            case "csrf" -> "Bootstrap CSRF público";
            case "login" -> "Login contra BD";
            case "me" -> "Identidad propia";
            case "renovar" -> "Renovar JWT vigente sin reiniciar límite absoluto";
            case "logout" -> "Limpiar cookies del navegador";
            case "ordenesLista" -> "Lista de órdenes DEMO (ADMIN/VENDEDOR)";
            default -> "Detalle de orden DEMO (ADMIN/VENDEDOR)";
        };
    }
}
