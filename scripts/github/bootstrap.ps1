#Requires -Version 7.0
[CmdletBinding(DefaultParameterSetName='Preview')]
param(
 [Parameter(ParameterSetName='Preview')][switch]$DryRun,
 [Parameter(Mandatory,ParameterSetName='Apply')][switch]$Apply,
 [ValidateRange(0,1000)][int]$Limit=0
)
$ErrorActionPreference='Stop'
. "$PSScriptRoot/common.ps1"

# Prevent concurrent imports on this Windows machine.
$mutex = [System.Threading.Mutex]::new(
    $false, 'Global\StrataGitHubProjectImport'
)

$acquired = $false

try {
    try {
        $acquired = $mutex.WaitOne(0)
    } catch [System.Threading.AbandonedMutexException] {
        $acquired = $true
    }

    if (-not $acquired) {
        throw "Another Strata import is already running."
    }

$ctx = Get-Context
$tasks = @($ctx.Tasks)
if ($Limit) { $tasks = @($tasks | Select-Object -First $Limit) }
# Validate all tasks before performing remote writes.
foreach ($candidate in $ctx.Tasks) {
    $marker = "<!-- strata-task:$($candidate.id) -->"

    $found = @($ctx.Issues | Where-Object {
        $_.body -and $_.body.Contains($marker)
    })

    if ($found.Count -gt 1) {
        throw "Duplicate marker: $($candidate.id)"
    }

    if (-not $found.Count -and @(
        $ctx.Issues | Where-Object title -eq $candidate.title
    ).Count) {
        throw "Existing title without marker: $($candidate.title)"
    }
}

foreach ($t in $tasks) {
 $marker = "<!-- strata-task:$($t.id) -->"
 $matches = @($ctx.Issues | Where-Object { $_.body -and $_.body.Contains($marker) })
 if ($matches.Count -gt 1) { throw "Duplicate marker: $($t.id)" }
 $issue = $matches | Select-Object -First 1
 if (-not $issue -and @($ctx.Issues | Where-Object title -eq $t.title).Count) { throw "Existing title without marker: $($t.title)" }
 $item = if ($issue) { $ctx.Items | Where-Object { $_.content.url -eq $issue.html_url } | Select-Object -First 1 }
 Write-Host "$($t.id) | $($t.status) | $($t.title) | $(if($issue){'EXISTS'}else{'CREATE'})"
 if (-not $Apply) { continue }
 # El marcador permite retomar una importación interrumpida sin duplicar issues.
 if (-not $issue) {
  $links = @($t.commits | ForEach-Object { "- https://github.com/$($ctx.Repo)/commit/$_" })
  $body = "$marker`n## Objective`n$($t.title).`n`n## Acceptance criteria`n- $($t.acceptance)`n`n## Tracking`nImported from the engineering roadmap. Historical records were created retrospectively; GitHub dates are import dates.`n"
  if ($links.Count) { $body += "`n## Commit evidence`n$($links -join "`n")`n" }
  if ($t.milestone -eq 1 -and $t.commits -contains '6f4d750') { $body += "`nRelated pull request: #10`n" }
  if ($t.title -eq 'Synchronize development branch') { $body += "`nRelated pull request: #20`n" }
  $issue = Invoke-Json @('api',"repos/$($ctx.Repo)/issues",'--method','POST','--input','-') @{title=$t.title;body=$body;milestone=$t.milestone;labels=@($t.labels)}
 }
 if (-not $item) {
  try {
   $item = Invoke-Json @('project','item-add',"$($ctx.Number)",'--owner',$ctx.Owner,'--url',$issue.html_url,'--format','json')
  } catch {
   $originalError = $_

   $currentItems = Invoke-Json @(
    'project','item-list',"$($ctx.Number)",
    '--owner',$ctx.Owner,'--limit','1000','--format','json'
   )

   $existing = @($currentItems.items | Where-Object {
    $_.content.url -eq $issue.html_url
   })

   if ($existing.Count -ne 1) {
    throw $originalError
   }

   $item = $existing[0]
   Write-Host "Recovered existing project item #$($issue.number)"
  }
 }
 # Solo inicializamos campos vacíos: el tablero conserva cambios manuales.
 foreach ($name in @('Priority','Status')) {
  $prop = $name.ToLowerInvariant()
  if (-not $matches.Count -or -not $item.$prop) {
   $value = if ($name -eq 'Status' -and $issue.state -eq 'closed') {'Done'} else {$t.$prop}
   $field = $ctx.Fields | Where-Object name -eq $name
   $option = $field.options | Where-Object name -ceq $value
   Invoke-Gh @('project','item-edit','--id',$item.id,'--project-id',$ctx.ProjectId,'--field-id',$field.id,'--single-select-option-id',$option.id) | Out-Null
  }
 }
 # Cerrar solo registros históricos que aún no estaban en el inventario inicial.
 if ($t.status -eq 'Done' -and $issue.state -eq 'open' -and $issue.body.Contains($marker) -and -not $matches.Count) {
  Invoke-Json @(
   'api',"repos/$($ctx.Repo)/issues/$($issue.number)",
   '--method','PATCH','--input','-'
  ) @{state='closed';state_reason='completed'} | Out-Null
 } elseif ($t.status -eq 'Done' -and $issue.state -eq 'open') {
  Write-Warning "Historical issue #$($issue.number) is open; review manually (may have been reopened or interrupted)."
 }
 Start-Sleep -Milliseconds 1200
}
if (-not $Apply) { Write-Host 'Preview only. No remote changes.' }



} finally {
    if ($acquired) {
        $mutex.ReleaseMutex()
    }
    $mutex.Dispose()
}
