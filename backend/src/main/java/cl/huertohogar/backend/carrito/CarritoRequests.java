package cl.huertohogar.backend.carrito;

import com.fasterxml.jackson.annotation.JsonAnySetter;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.*;
import tools.jackson.core.*;
import tools.jackson.databind.*;
import tools.jackson.databind.annotation.JsonDeserialize;

/** Tipos JSON estrictos sin cambiar la coerción de los DTO existentes de A/C. */
public final class CarritoRequests {
    private CarritoRequests() { }
    @Schema(additionalProperties = Schema.AdditionalPropertiesValue.FALSE)
    public record Agregar(
            @NotBlank @Schema(minLength = 1, maxLength = 20, pattern = "[A-Za-z0-9._-]{1,20}")
            @JsonDeserialize(using = IdJson.class) String productoId,
            @NotNull @Min(1) @Schema(type = "integer", format = "int32", minimum = "1", maximum = "2147483647")
            @JsonDeserialize(using = EnteroJson.class) Integer cantidad) {
        @JsonAnySetter public void campoAjeno(String name, Object value) { throw new IllegalArgumentException("Campo no permitido en el carrito."); }
    }
    @Schema(additionalProperties = Schema.AdditionalPropertiesValue.FALSE)
    public record Fijar(
            @NotNull @Min(1) @Schema(type = "integer", format = "int32", minimum = "1", maximum = "2147483647")
            @JsonDeserialize(using = EnteroJson.class) Integer cantidad) {
        @JsonAnySetter public void campoAjeno(String name, Object value) { throw new IllegalArgumentException("Campo no permitido en el carrito."); }
    }
    public static final class EnteroJson extends ValueDeserializer<Integer> {
        @Override public Integer deserialize(JsonParser p, DeserializationContext context) {
            if (p.currentToken() != JsonToken.VALUE_NUMBER_INT) return context.reportInputMismatch(Integer.class, "Se requiere un entero JSON.");
            return p.getIntValue();
        }
    }
    public static final class IdJson extends ValueDeserializer<String> {
        @Override public String deserialize(JsonParser p, DeserializationContext context) {
            if (p.currentToken() != JsonToken.VALUE_STRING) return context.reportInputMismatch(String.class, "Se requiere un identificador textual.");
            return p.getString();
        }
    }
}
