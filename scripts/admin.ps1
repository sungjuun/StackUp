param([Parameter(Mandatory=$true)][string]$Email)
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
# psql quotes the variable as an SQL literal. No public role assignment endpoint.
@'
WITH promoted AS (
  UPDATE users SET role='ADMIN', updated_at=now()
  WHERE email=lower(:'email') AND role='USER' RETURNING id
)
INSERT INTO audit_log(actor,action,target)
SELECT NULL,'LOCAL_ADMIN_GRANT',id FROM promoted RETURNING target;
'@ | docker compose exec -T db psql -U stackup -d stackup -v ON_ERROR_STOP=1 -v "email=$Email"
if ($LASTEXITCODE) { throw 'Role update failed' }
