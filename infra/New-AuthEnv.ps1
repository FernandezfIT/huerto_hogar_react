[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)][string]$Path,
    [switch]$DemoHttpLoopback
)
$ErrorActionPreference = 'Stop'

# Windows/PowerShell5.1. Nunca sobreescribir una clave asociada a cuentas/volúmenes existentes.
$full = [System.IO.Path]::GetFullPath($Path)
$repo = [System.IO.Path]::GetFullPath((Split-Path -Parent $PSScriptRoot)).TrimEnd('\') + '\'
if ($full.StartsWith($repo, [System.StringComparison]::OrdinalIgnoreCase)) {
    throw 'El archivo de secretos debe quedar fuera del repositorio.'
}
if (Test-Path -LiteralPath $full) { throw 'El archivo ya existe: no se modificó. No regenerar credenciales para una BD existente.' }
$directory = Split-Path -Parent $full
[System.IO.Directory]::CreateDirectory($directory) | Out-Null
New-Item -ItemType File -Path $full -ErrorAction Stop | Out-Null

# Aplicar ACL antes de escribir secretos; no alterar la ACL de un directorio existente.
$identity = [System.Security.Principal.WindowsIdentity]::GetCurrent().User
$acl = New-Object System.Security.AccessControl.FileSecurity
$acl.SetOwner($identity)
$acl.SetAccessRuleProtection($true, $false)
$rule = New-Object System.Security.AccessControl.FileSystemAccessRule($identity, 'FullControl', 'Allow')
$acl.AddAccessRule($rule)
Set-Acl -LiteralPath $full -AclObject $acl

$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
try {
    $key = New-Object byte[] 64
    $rng.GetBytes($key)
    $lines = @('HH_JWT_SECRET_BASE64=' + [Convert]::ToBase64String($key))
    foreach ($role in @('ADMIN', 'VENDEDOR', 'CLIENTE')) {
        $bytes = New-Object byte[] 32
        $rng.GetBytes($bytes)
        $password = [Convert]::ToBase64String($bytes).Replace('+', '-').Replace('/', '_').TrimEnd('=')
        $lines += "HH_DEMO_${role}_PASSWORD=$password"
    }
    $secure = if ($DemoHttpLoopback) { 'false' } else { 'true' }
    $lines += "HH_COOKIE_SECURE=$secure"
    [System.IO.File]::WriteAllLines($full, [string[]]$lines, (New-Object System.Text.UTF8Encoding($false)))
} finally { $rng.Dispose() }
Write-Host "Generado: $full (valores no mostrados)."
