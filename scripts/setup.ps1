$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
if (!(Test-Path -LiteralPath '.env')) {
  $bytes = New-Object byte[] 32
  $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
  try { $rng.GetBytes($bytes) } finally { $rng.Dispose() }
  $pw = [BitConverter]::ToString($bytes).Replace('-', '')
  $template = Get-Content .env.example -Raw
  [IO.File]::WriteAllText((Join-Path $PWD '.env'), $template.Replace('POSTGRES_PASSWORD=', "POSTGRES_PASSWORD=$pw"))
}
docker compose up -d --wait
if ($LASTEXITCODE) { throw 'PostgreSQL startup failed' }
Push-Location frontend
try { npm.cmd ci; if ($LASTEXITCODE) { throw 'npm ci failed' } } finally { Pop-Location }
