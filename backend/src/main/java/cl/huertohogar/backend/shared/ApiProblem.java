package cl.huertohogar.backend.shared;

/** Error de dominio con código/mensaje controlados por el servidor, no por el body. */
public class ApiProblem extends RuntimeException {
    private final int status;
    private final String codigo;
    public ApiProblem(int status, String codigo, String mensaje) {
        super(mensaje); this.status = status; this.codigo = codigo;
    }
    public int status() { return status; }
    public String codigo() { return codigo; }
}
