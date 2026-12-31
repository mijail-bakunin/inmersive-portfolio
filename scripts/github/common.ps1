# Funciones compartidas. No se guardan credenciales ni se imprimen tokens.
function Invoke-Gh([string[]]$Arguments, $Payload=$null) {
 if ($null -ne $Payload) { $out = $Payload | ConvertTo-Json -Depth 20 -Compress | & gh @Arguments }
 else { $out = & gh @Arguments }
 if ($LASTEXITCODE -ne 0) { throw "GitHub CLI failed: $($Arguments -join ' ')" }
 return ($out -join "`n")
}
function Invoke-Json([string[]]$Arguments, $Payload=$null) {
 $raw = Invoke-Gh $Arguments $Payload
 if ($raw) { return ($raw | ConvertFrom-Json) }
}
function Get-Context {
 $config = Get-Content "$PSScriptRoot/data/project.json" -Raw | ConvertFrom-Json
 $repo=$config.repo; $owner=$config.owner; $number=$config.number
 $tasks = @(Get-Content "$PSScriptRoot/data/backlog.json" -Raw | ConvertFrom-Json)
 $project = Invoke-Json @('project','view',"$number",'--owner',$owner,'--format','json')
 if ($project.closed -or $project.id -ne $config.projectId) { throw 'Unexpected or closed project' }
 $fields = (Invoke-Json @('project','field-list',"$number",'--owner',$owner,'--limit','100','--format','json')).fields
 $milestones = @(Invoke-Json @('api',"repos/$repo/milestones?state=all&per_page=100",'--paginate','--slurp') | ForEach-Object { $_ })
 # La API paginada devuelve un array por página; lo aplanamos.
 $milestones = @($milestones | ForEach-Object { $_ | ForEach-Object { $_ } })
 $labels = @(Invoke-Json @('label','list','--repo',$repo,'--limit','1000','--json','name'))
 $issues = @(Invoke-Json @('api',"repos/$repo/issues?state=all&per_page=100",'--paginate','--slurp') | ForEach-Object { $_ } | ForEach-Object { $_ } | Where-Object { -not $_.pull_request })
 $result = Invoke-Json @('project','item-list',"$number",'--owner',$owner,'--limit','1000','--format','json')
 if ($result.totalCount -gt @($result.items).Count) { throw 'Project listing incomplete' }
 if (@($tasks.id | Sort-Object -Unique).Count -ne $tasks.Count) { throw 'Duplicate task IDs' }
 foreach ($t in $tasks) {
  if (-not ($milestones | Where-Object { $_.number -eq $t.milestone -and $_.title.StartsWith(('{0:00}' -f $t.milestone)) })) { throw "Missing milestone $($t.milestone)" }
  foreach ($label in $t.labels) { if ($label -notin $labels.name) { throw "Missing label $label" } }
  foreach ($name in @('Status','Priority')) {
   $f = @($fields | Where-Object name -eq $name)
   if ($f.Count -ne 1 -or $t.($name.ToLowerInvariant()) -cnotin $f[0].options.name) { throw "Missing option for $name on $($t.id)" }
  }
 }
 return @{Repo=$repo;Owner=$owner;Number=$number;ProjectId=$project.id;Fields=$fields;Tasks=$tasks;Issues=$issues;Items=@($result.items)}
}

