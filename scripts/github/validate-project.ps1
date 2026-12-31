#Requires -Version 7.0
$ErrorActionPreference='Stop'
. "$PSScriptRoot/common.ps1"
$c=Get-Context
foreach($t in $c.Tasks){
 $marker="<!-- strata-task:$($t.id) -->"
 $issues=@($c.Issues | Where-Object {$_.body -and $_.body.Contains($marker)})
 $items=@($c.Items | Where-Object {$_.content.url -in $issues.html_url})
 [pscustomobject]@{Task=$t.id;Issues=$issues.Count;Items=$items.Count;IssueState=($issues.state -join ',');Status=($items.status -join ',');Consistent=($issues.Count -eq 1 -and $items.Count -eq 1 -and (($issues[0].state -eq 'closed') -eq ($items[0].status -eq 'Done')))}
}
