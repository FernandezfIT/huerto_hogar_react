# C1 — requisitos y ejecución local

**Corte histórico C1.** Requisitos/Compose y separaciónDB siguen vigentes; para el backend actual usar [ARRANQUE-C2.md](ARRANQUE-C2.md), que añade claveJWT externa/perfiles y cuentas. Las instruccionesC1 de integración por sí solas ya no aportan todos los secretos necesarios. [Resultados históricos](C1-RESULTADOS.md).

## Requisitos observados en Windows

- JDK/Javac21.0.6;MavenWrapper3.3.4 descarga Maven3.9.14 con checksum fijado.
- Node24.17.0/npm11.13.0 y dependencias frontend existentes. No se actualizó package-lock.
- Docker29.9.2/Compose5.6.1, motor de contenedores Linux.
- SpringBoot4.0.9 gestiona Security7.0.8,Flyway11.14.1,MySQLConnector9.7.0.
- MySQL de la prueba:8.4.9,imagenmysql:8.4. Digest observado: `sha256:c36050afdca850f23cef85703f84c7531a5ae155a11b5ee1c60acb09937c4084`.
- Windows sí probado;Linux no ejecutado en este bloque.

Flyway emitió una advertencia:su soporte declara verificación hastaMySQL8.1, aunque migración/validate y reinicio sobre8.4.9 pasaron aquí. No se cambió la versión para ocultarla;mantenerla registrada al revisar compatibilidad.

## Credenciales y separación dev/test

`infra/compose.env.example` es plantilla vacía. El archivo real debe quedar fuera deGit;si ya existe,no reemplazarlo por la plantilla ni regenerar contraseñas de un volumen existente.

En la prueba de esta máquina se creó, con ACL restringida al usuario:

```text
%LOCALAPPDATA%\HuertoHogar\c1\compose.env
```

Contiene secretos aleatorios propios;no imprimirlo,adjuntarlo aGit o copiar valores alREADME. En otra máquina,crear un archivo privado desde la plantilla y elegir sus propios secretos.

| Uso | Base /usuario | Puerto host predeterminado |
|---|---|---|
| Desarrollo |huerto_hogar_dev /huerto_dev|127.0.0.1:3310|
| Pruebas |huerto_hogar_test /huerto_test|127.0.0.1:3311|

MySQLdev no se arrancó durante C1. Test tiene servicio y volumen propios. No usar bases deEspaLearn/Dinobox ni limpiar datos ajenos.

## Validar Compose sin mostrar secretos

Desde la raíz,PowerShell:

```powershell
$cred = Join-Path $env:LOCALAPPDATA 'HuertoHogar\c1\compose.env'
docker compose --env-file $cred -f infra/compose.yaml --profile test config --quiet
```

No ejecutar `config` sin `--quiet` para capturas o logs públicos:puede expandir secretos.

## Unitarias backend — no requiere arrancar MySQL

```powershell
Push-Location backend
try { .\mvnw.cmd -B -ntp test } finally { Pop-Location }
```

EquivalenteLinux,pendiente de ejecución allí: `cd backend && ./mvnw -B -ntp test`. Si la copia no conservó permiso deejecución,aplicarlo a ese script antes de usarlo. La política de finales de línea está en `.gitattributes`.

## Integración T01 — sólo con autorización para servicios propios

Primero comprobar3311 libre. No detener un proceso desconocido para liberarlo.

```powershell
$cred = Join-Path $env:LOCALAPPDATA 'HuertoHogar\c1\compose.env'
docker compose --env-file $cred -f infra/compose.yaml --profile test up -d --wait mysql-test
```

Importar **sólo** la credencial necesaria del archivo privado al proceso de pruebas,sin mostrarla:

```powershell
$cfg = @{}
Get-Content -LiteralPath $cred | ForEach-Object {
    if ($_ -match '^[A-Z0-9_]+=') {
        $k, $v = $_ -split '=', 2
        $cfg[$k] = $v
    }
}
$env:TEST_DB_URL = 'jdbc:mysql://127.0.0.1:3311/huerto_hogar_test'
$env:TEST_DB_USER = 'huerto_test'
$env:TEST_DB_PASSWORD = $cfg['HH_TEST_DB_PASSWORD']
Push-Location backend
try { .\mvnw.cmd -B -ntp -Pintegration verify }
finally {
    Pop-Location
    Remove-Item Env:TEST_DB_PASSWORD -ErrorAction SilentlyContinue
    $cfg.Clear()
    docker compose --env-file $cred -f infra/compose.yaml --profile test stop mysql-test
}
```

La prueba inicia dos contextos Spring consecutivos,en puertosHTTPaleatorios de loopback,sobre la **misma BDtest**,y los cierra. Lee catálogo,ofertas/categorías,404 y barreras401/403;compara datos e historialFlyway sin borrar tablas. No tieneH2 ni repositoriosmock. T01 valida un catálogo de pruebas sembrado conocido;no apuntarlo a una BD de uso personal.

`mvnw test` no ejecuta las clases*IT;se requiere `-Pintegration verify`. El perfiltest lee TEST_DB_* y no hereda la URL de desarrollo. Al terminar se detiene sóloMySQLtest;su volumen permanece.

## Desarrollo posterior — no arrancado en este bloque

Cuando se autorice:

1. Arrancar únicamente `mysql`,con el archivo privado;no activar test por accidente.
2. Exportar a la terminal deSpring `DB_URL=jdbc:mysql://127.0.0.1:3310/huerto_hogar_dev`, `DB_USER=huerto_dev` y el password correspondiente,sin imprimirlo. `.env` deCompose no se carga automáticamente enJava.
3. Desdebackend: `mvnw.cmd spring-boot:run`. Escucha127.0.0.1:8085;otro puerto requiere coordinar también elproxy.
4. Vite: `npm run dev`,en127.0.0.1:5173. Elproxy conserva/api y prepara tambiénSwagger paraunbloqueposterior.

**No declarar demo lista:**App todavía no monta CatalogProvider. B debe integrarlo y ajustar sus tests. C1 no modificó App/navbar ni creóunaUIalternativa para esconder ese pendiente.

## Apagado y datos

`docker compose ... stop mysql-test` detiene sólopruebas; `stop mysql` sólodev. No usar`down -v`,eliminarvolúmenes,Flywayclean o reescribirmigracionesaplicadas poriniciativa. Git no transporta credenciales ni datosMySQL.
