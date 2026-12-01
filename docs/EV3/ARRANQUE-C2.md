# C2 — autenticación: secretos, perfiles y reproducción

**Windows/PowerShell5.1 probado.** Secretos/perfiles vigentes; [C3](C3-RESULTADOS.md) añadió un gate de navegador a la integración: requiere también Node24+Edge/Chrome según [SWAGGER-C3.md](SWAGGER-C3.md). Los conteos60 de esta guía son del corteC2, no del actual77. [Resultados C2 históricos](C2-RESULTADOS.md). Mantener los requisitos y el Compose propios de [C1](ARRANQUE-C1.md), pero el backend actual **requiere clave JWT externa**. Los comandos de C1 sin ese secreto ya no bastan.

## 1. Archivos privados

En esta máquina, ya creados y con ACL de usuario:

```text
%LOCALAPPDATA%\HuertoHogar\c1\compose.env
%LOCALAPPDATA%\HuertoHogar\c2\demo.env
%LOCALAPPDATA%\HuertoHogar\c2\test-auth.env
```

- `compose.env`: credenciales MySQL anteriores, conservadas, no regeneradas.
- `demo.env`: clave JWT y contraseñas independientes para futuro desarrollo/demo; Securefalse explícito. Todavía **no se arrancó MySQLdev ni se crearon allí las cuentas**.
- `test-auth.env`: otro conjunto de secretos, utilizado sólo con MySQLtest. Se conserva mientras exista ese volumen para repetir sin reset de cuentas. No usarlo en desarrollo o compartirlo como credencial del equipo.

Cuentas fijas: `admin.demo`, `vendedor.demo`, `cliente.demo`. No hay cuentaInvitado. El inicializador sólo corre con perfil `demo`, crea ausentes y conserva contraseña/ID/activo de las existentes. Si una cuenta ya existe con otro rol, falla en lugar de reasignarla. No hay passwords claras en SQL, defaults inseguros o variables VITE_ de secretos.

**No reemplazar archivos existentes ni editar V3 una vez aplicada.** Cambiar el secretoJWT invalida los tokens anteriores; cambiar una variable de password no cambia un hash ya persistido. No implementar un reset encubierto para solucionar credenciales perdidas.

### Otra máquina / archivo nuevo

Sólo para un archivo privado **que no exista**, desde la raíz:

```powershell
$destino = Join-Path $env:LOCALAPPDATA 'HuertoHogar\c2\demo.env'
.\infra\New-AuthEnv.ps1 -Path $destino -DemoHttpLoopback
# Para pruebas, otro archivo independiente (Securetrue predeterminado):
$destinoTest = Join-Path $env:LOCALAPPDATA 'HuertoHogar\c2\test-auth.env'
.\infra\New-AuthEnv.ps1 -Path $destinoTest
```

**No ejecutar ahora sobre los archivos ya creados.** El script rechaza sobreescritura y rutas dentro del repo. Genera64bytes aleatorios para HS256, tres passwords aleatorias y aplica ACL al archivo antes de escribir valores; no imprime secretos. No modifica ExecutionPolicy global. Si una política del equipo bloquea scripts, consultar antes de cambiarla.

`infra/auth.env.example` sólo enumera nombres, no es un archivo listo para autenticar. Fuera de Windows, generar secretos equivalentes con un generador criptográfico del sistema y permisos restringidos; Linux no se ejecutó en C2.

## 2. Importar sin imprimir ni evaluar el archivo

Esta función sólo interpreta asignaciones; no ejecuta su contenido. Usarla con archivos privados propios:

```powershell
function Read-PrivateEnv([string]$Path) {
    $values = @{}
    foreach ($line in [IO.File]::ReadAllLines($Path)) {
        if ($line -match '^[A-Z][A-Z0-9_]*=') {
            $key, $value = $line -split '=', 2
            $values[$key] = $value
        }
    }
    return ,$values
}
function Import-Auth([string]$Path) {
    $values = Read-PrivateEnv $Path
    foreach ($key in @('HH_JWT_SECRET_BASE64', 'HH_DEMO_ADMIN_PASSWORD',
                       'HH_DEMO_VENDEDOR_PASSWORD', 'HH_DEMO_CLIENTE_PASSWORD', 'HH_COOKIE_SECURE')) {
        if (-not $values.ContainsKey($key)) { throw "Falta variable $key" }
        [Environment]::SetEnvironmentVariable($key, $values[$key], 'Process')
    }
    $values.Clear()
}
```

No imprimir `$values`, contenido de archivos, entorno completo, cuerpos de login o `docker compose config` expandido. El archivo.env de Compose no se transmite automáticamente a Spring.

## 3. Controles sin BD

```powershell
Push-Location backend
try { .\mvnw.cmd -B -ntp test } finally { Pop-Location }
```

Resultado C2: **43 controles**, incluidos36 C0,2 DTO y5 de entrada/configuración/error. No se inicia MySQL. Los casos HTTP de C0 usan su fixture aislado, no acreditan por sí solos las cuentas BD.

## 4. Integración MySQLtest — sólo con autorización

Comprobar que el contenedor/volumen pertenecen aHuertoHogar y3311 no es un proceso ajeno. No usar BDdev ni otra base para estos tests: esperan exactamente el catálogo y las tres cuentas demo de ese entorno.

Después de definir las funciones anteriores, desde la raíz:

```powershell
$compose = Join-Path $env:LOCALAPPDATA 'HuertoHogar\c1\compose.env'
$db = Read-PrivateEnv $compose
Import-Auth (Join-Path $env:LOCALAPPDATA 'HuertoHogar\c2\test-auth.env')
$env:TEST_DB_URL = 'jdbc:mysql://127.0.0.1:3311/huerto_hogar_test'
$env:TEST_DB_USER = 'huerto_test'
$env:TEST_DB_PASSWORD = $db['HH_TEST_DB_PASSWORD']
$db.Clear()
try {
    docker compose --env-file $compose -f infra/compose.yaml --profile test config --quiet
    if ($LASTEXITCODE -ne 0) { throw 'Compose inválido.' }
    docker compose --env-file $compose -f infra/compose.yaml --profile test up -d --wait mysql-test
    if ($LASTEXITCODE -ne 0) { throw 'MySQLtest no arrancó.' }
    Push-Location backend
    try { .\mvnw.cmd -B -ntp -Pintegration verify }
    finally { Pop-Location }
} finally {
    docker compose --env-file $compose -f infra/compose.yaml --profile test stop mysql-test
    foreach ($key in @('TEST_DB_PASSWORD', 'HH_JWT_SECRET_BASE64', 'HH_DEMO_ADMIN_PASSWORD',
                       'HH_DEMO_VENDEDOR_PASSWORD', 'HH_DEMO_CLIENTE_PASSWORD', 'HH_COOKIE_SECURE')) {
        [Environment]::SetEnvironmentVariable($key, $null, 'Process')
    }
}
```

`verify` ya incluye los43 controles sinBD: no volver a sumarlos como pruebas adicionales. Ejecuta17IT:1 T01 con dos arranques +16 de auth con dos arranques en total. El test de auth activa `test,demo` y Securefalse explícito sólo en loopback; sustituye únicamente el reloj para comprobar expiración sin esperar horas. Usa DAO/encoder/decoder/filtros/controladores/MySQL reales.

V3 se añade sin modificar V1/V2. El reinicio conserva hashes, cuentas y catálogo. Sin Flywayclean, DROP o reset de datos. Failsafe puede dejar informes de fallo y terminar empaquetado antes de fallar enverify: comprobar siempre el código final yXML, no sólo que exista unJAR.

## 5. Desarrollo/demo — no arrancado en C2

Cuando Felipe autorice ese entorno:

1. Usar sólo el servicio `mysql` y DB `huerto_hogar_dev`/`huerto_dev` en3310 con credencialesC1. No usar las de test.
2. `Import-Auth ...\c2\demo.env`; establecer `SPRING_PROFILES_ACTIVE=demo`, `DB_URL`, `DB_USER=huerto_dev` y `DB_PASSWORD` desde el archivo privado deCompose. Sin valores en comandos compartidos o capturas.
3. `cd backend; .\mvnw.cmd spring-boot:run`. Binding127.0.0.1:8085. Cuentas ausentes se crean entonces, no por haber generado demo.env.
4. Para HTTPS: Securetrue predeterminado. Securefalse falla si no hay perfildemo o si el binding no es127.0.0.1/::1. No abrir demoHTTP a0.0.0.0.
5. B debe integrar UI/AuthProvider/providers/guards; C2 no habilitó una pantalla de login alternativa. Vite/proxy/navegador quedan pendientes de ese recorrido.

El servidor acepta JSON `{username,password}`; bootstrapCSRF previo y cabecera `X-XSRF-TOKEN` en cada POST. Traslogin, refrescar la cachéCSRF. La renovación conserva CSRF; logout lo limpia. JWT sólo en Set-CookieHttpOnly; no se entrega a JavaScript. Error503 no equivale a401.

**Lo verificado es el backend con MySQLtest por HTTP en Windows**, no demo visual, HTTPS o despliegue de producción. No iniciar servicios por leer esta guía ni mantenerlos activos al cerrar pruebas.
