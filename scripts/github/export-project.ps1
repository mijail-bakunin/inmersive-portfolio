#Requires -Version 7.0
param([string]$Path=(Join-Path ([IO.Path]::GetTempPath()) 'strata-project.json'))
$ErrorActionPreference='Stop'
. "$PSScriptRoot/common.ps1"
$c=Get-Context
$c.Items | ConvertTo-Json -Depth 30 -AsArray | Set-Content -LiteralPath $Path -Encoding utf8
Write-Host $Path
