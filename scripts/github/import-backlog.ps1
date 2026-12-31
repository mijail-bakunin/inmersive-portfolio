#Requires -Version 7.0
param([switch]$Apply,[switch]$DryRun,[int]$Limit=0)
if($Apply -and $DryRun){throw 'Choose one mode'}
if($Apply){& "$PSScriptRoot/bootstrap.ps1" -Apply -Limit $Limit}else{& "$PSScriptRoot/bootstrap.ps1" -DryRun -Limit $Limit}
