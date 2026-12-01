package cl.huertohogar.backend.usuarios;

/** Identidad propia; id BIGINT de usuarios y expiración ISO-8601 UTC, nunca credenciales. */
public record IdentidadDto(Long id, String username, String rol, String expiraEn) { }
