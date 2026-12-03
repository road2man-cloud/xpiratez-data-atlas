$ErrorActionPreference='Stop'
$build=Join-Path $PSScriptRoot 'build'
$game='C:\Dioxine_XPiratez_o2.1\Dioxine_XPiratez'
$exe='openxcom_R271_COMPLETE_RUNTIME_ALLPATCH.exe'
$oldExe='openxcom_R270_COMPLETE_RUNTIME_ALLPATCH.exe'
$receipt=Get-Content (Join-Path $build 'r271-build-receipt.json') -Raw | ConvertFrom-Json
if($receipt.version -ne 'R271' -or $receipt.build -ne 'PASS' -or $receipt.unchangedMembers -ne 409){throw 'INVALID_BUILD_RECEIPT'}
if((Get-FileHash (Join-Path $build $exe)).Hash -ne $receipt.exeSHA256){throw 'BUILD_HASH_MISMATCH'}
if((Get-FileHash (Join-Path $game $oldExe)).Hash -ne $receipt.parentExeSHA256){throw 'PARENT_GAME_HASH_MISMATCH'}
$members=Get-Content (Join-Path $build 'archive-member-sha256.json') -Raw | ConvertFrom-Json
if($members.Count -ne 413 -or @($members|Where-Object {$_.parentSHA256 -ceq $_.childSHA256}).Count -ne 409){throw 'ARCHIVE_MEMBER_RECEIPT_INVALID'}
$actualChanges=@($members|Where-Object {$_.parentSHA256 -cne $_.childSHA256}|ForEach-Object {$_.member}|Sort-Object)
if(($actualChanges -join '|') -cne 'main.cpp.obj|PurchaseState.cpp.obj|SellState.cpp.obj|TransferItemsState.cpp.obj'){throw 'UNEXPECTED_MEMBER_CHANGES'}
$latest=Join-Path $game 'XPZ_LATEST_INTEGRATED_START.cmd'
$backup=Join-Path $game 'XPZ_LATEST_INTEGRATED_START.before_R271.cmd'
$normal=Join-Path $game 'XPZ_R271_COMPLETE_RUNTIME_START.cmd'
$trace=Join-Path $game 'XPZ_R271_AUTOALL_TRACE_START.cmd'
$old=[IO.File]::ReadAllText($latest)
if(!$old.Contains($oldExe) -and !$old.Contains($exe)){throw 'LATEST_LAUNCHER_UNEXPECTED_VERSION'}
$new=$old.Replace($oldExe,$exe)
$traced=$new.Replace('setlocal',('setlocal' + "`r`n" + 'set "XPZ_AUTOALL_TRACE=1"'))
if(!$traced.Contains('set "XPZ_AUTOALL_TRACE=1"')){throw 'TRACE_LAUNCHER_INVALID'}
function Save-NewOrIdentical([string]$path,[string]$content){
  if(Test-Path -LiteralPath $path){
    if([IO.File]::ReadAllText($path) -cne $content){throw ('EXISTING_FILE_CONFLICT '+$path)}
  }else{[IO.File]::WriteAllText($path,$content,[Text.Encoding]::ASCII)}
}
$dst=Join-Path $game $exe
if(!(Test-Path -LiteralPath $dst)){Copy-Item -LiteralPath (Join-Path $build $exe) -Destination $dst}
if((Get-FileHash $dst).Hash -ne $receipt.exeSHA256){throw 'DEPLOYED_HASH_MISMATCH'}
Save-NewOrIdentical $normal $new
Save-NewOrIdentical $trace $traced
if($old -ne $new){
  Save-NewOrIdentical $backup $old
  [IO.File]::WriteAllText($latest,$new,[Text.Encoding]::ASCII)
}
if(!(Test-Path $backup)){throw 'LAUNCHER_BACKUP_NOT_FOUND'}
if([IO.File]::ReadAllText($latest) -cne $new){throw 'LATEST_LAUNCHER_NOT_UPDATED'}
$result=[pscustomobject]@{
  version='R271'; deployedExecutable=$dst; exeSHA256=(Get-FileHash $dst).Hash
  latestLauncher=$latest; normalLauncher=$normal; diagnosticLauncher=$trace; previousLauncher=$backup
  previousExeSHA256=(Get-FileHash (Join-Path $game $oldExe)).Hash
  runtimeUI='NOT_TESTED'; runningGameStopped=$false; saveEdited=$false
}
$result|ConvertTo-Json -Depth 4 | Set-Content (Join-Path $build 'r271-deploy-receipt.json') -Encoding UTF8
$result|ConvertTo-Json -Depth 4
