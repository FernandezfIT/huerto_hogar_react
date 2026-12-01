package cl.huertohogar.backend.shared;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.dao.DataAccessException;
import org.springframework.transaction.TransactionException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.authentication.AuthenticationServiceException;
import org.springframework.security.oauth2.jwt.BadJwtException;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.server.ResponseStatusException;

@RestControllerAdvice
public class ApiExceptionHandler {
    private static final Logger LOG = LoggerFactory.getLogger(ApiExceptionHandler.class);

    @ExceptionHandler(ApiProblem.class)
    public ResponseEntity<ApiErrorResponse> dominio(ApiProblem error) {
        return ResponseEntity.status(error.status()).body(new ApiErrorResponse(error.codigo(), error.getMessage()));
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<ApiErrorResponse> respuestaHttp(ResponseStatusException error) {
        int status = error.getStatusCode().value();
        String codigo = status == 404 ? "RECURSO_NO_ENCONTRADO" : "ERROR_HTTP";
        String mensaje = status == 404 ? "El recurso solicitado no existe." : "No se pudo completar la solicitud.";
        return ResponseEntity.status(status).body(new ApiErrorResponse(codigo, mensaje));
    }

    @ExceptionHandler({HttpMessageNotReadableException.class, MethodArgumentNotValidException.class})
    public ResponseEntity<ApiErrorResponse> entradaInvalida(Exception error) {
        return ResponseEntity.badRequest().body(new ApiErrorResponse("ENTRADA_INVALIDA", "Revisa los datos enviados."));
    }

    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<ApiErrorResponse> autenticacion(AuthenticationException error) {
        return error instanceof AuthenticationServiceException ? noDisponible() : noAutenticado();
    }

    @ExceptionHandler(JwtException.class)
    public ResponseEntity<ApiErrorResponse> token(JwtException error) {
        return error instanceof BadJwtException ? noAutenticado() : noDisponible();
    }

    @ExceptionHandler({DataAccessException.class, TransactionException.class})
    public ResponseEntity<ApiErrorResponse> almacenamiento(Exception error) { return noDisponible(); }

    private ResponseEntity<ApiErrorResponse> noAutenticado() {
        return ResponseEntity.status(401).body(new ApiErrorResponse("NO_AUTENTICADO", "Credenciales no válidas."));
    }
    private ResponseEntity<ApiErrorResponse> noDisponible() {
        return ResponseEntity.status(503).body(new ApiErrorResponse("SERVICIO_NO_DISPONIBLE", "No se pudo completar la operación. Intenta más tarde."));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiErrorResponse> falloInesperado(Exception error) {
        // No incluir el body, credenciales, SQL ni causas arbitrarias en la respuesta/log.
        LOG.error("Error no controlado de tipo {}", error.getClass().getName());
        return ResponseEntity.internalServerError().body(new ApiErrorResponse("ERROR_INTERNO", "No se pudo completar la operación."));
    }
}
