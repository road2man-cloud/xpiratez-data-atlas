[CmdletBinding()]
param(
 [Parameter(Mandatory=$true)][string]$EngineSource,
 [Parameter(Mandatory=$true)][string]$Vcvars32,
 [Parameter(Mandatory=$true)][string]$LinkMetadata,
 [Parameter(Mandatory=$true)][string]$MainLibrary,
 [Parameter(Mandatory=$true)][string[]]$SupportFiles,
 [Parameter(Mandatory=$true)][string]$NativeObjects,
 [Parameter(Mandatory=$true)][string]$Scratch,
 [string[]]$RuntimeDllRoots=@(),
 [switch]$ValidateUsage
)
$ErrorActionPreference='Stop'
$engine=(Resolve-Path -LiteralPath $EngineSource).Path
$vc=(Resolve-Path -LiteralPath $Vcvars32).Path
$md=(Resolve-Path -LiteralPath $LinkMetadata).Path
$main=(Resolve-Path -LiteralPath $MainLibrary).Path
$support=@($SupportFiles|ForEach-Object{(Resolve-Path -LiteralPath $_).Path})
$objects=(Resolve-Path -LiteralPath $NativeObjects).Path
$entry=Join-Path $objects 'XPZV78S2NativeEntry.obj'
$db=Join-Path $objects 'NativeDBCheck.obj'
$receipt=Get-Content -LiteralPath (Join-Path (Join-Path (Split-Path -Parent $PSScriptRoot) 'reports') 'native-s2-link-20261204.json') -Raw | ConvertFrom-Json
# Reuse the two actual linked objects, not a new full engine build.
foreach($record in $receipt.objects){
 $file=Join-Path $objects $record.name
 if((Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash.ToLower() -ne $record.sha256){throw "Previous object mismatch: $($record.name)"}
}
$root=[IO.Path]::GetFullPath($Scratch)
if(Test-Path -LiteralPath $root){throw 'Scratch must not exist'}
if($root.StartsWith($engine.TrimEnd('\')+'\',[StringComparison]::OrdinalIgnoreCase) -or
 $root.Equals($engine,[StringComparison]::OrdinalIgnoreCase)){throw 'Scratch must be outside engine source'}
New-Item -ItemType Directory -Path $root | Out-Null
$lines=& cmd.exe /d /q /c ('call "'+$vc+'" >nul && set') 2>&1
if($LASTEXITCODE -ne 0){throw 'vcvars failed'}
foreach($line in $lines){$ix=$line.IndexOf('=');if($ix -gt 0 -and -not $line.StartsWith('=')){
 [Environment]::SetEnvironmentVariable($line.Substring(0,$ix),$line.Substring($ix+1),'Process')}}
if($env:VSCMD_ARG_TGT_ARCH -ne 'x86'){throw 'Win32 compiler required'}
$src=Join-Path $PSScriptRoot 'XPZV78S2HeadRemapRuntimeSmoke.cpp'
$obj=Join-Path $root 'XPZV78S2HeadRemapRuntimeSmoke.obj'
$remapSrc=Join-Path $PSScriptRoot 'XPZV78S2HeadRemapEntry.cpp'
$remapObj=Join-Path $root 'XPZV78S2HeadRemapEntry.obj'
$flags=@('/nologo','/c','/O2','/Gr','/MD','/EHsc','/std:c++14','/DWIN32','/D_WINDOWS','/DNDEBUG','/DexternA5=extern',
 ('/I'+$PSScriptRoot),('/I'+(Join-Path $engine 'Main')),('/I'+(Join-Path $engine 'third_party\fmod\include')),
 ('/I'+(Join-Path $engine 'third_party\lifestudio\include')),('/I'+(Join-Path $engine 'third_party\bink\include')))
Push-Location $root
try{& cl.exe @flags ('/Fo:'+$obj) $src;if($LASTEXITCODE -ne 0){throw 'Runtime smoke object failed'}
& cl.exe @flags ('/Fo:'+$remapObj) $remapSrc
if($LASTEXITCODE -ne 0){throw 'Head remap entry object failed'}}finally{Pop-Location}
[xml]$xml=Get-Content -LiteralPath (Join-Path $md 'Game.vcxproj') -Raw
$deps=@((($xml.Project.ItemDefinitionGroup|Where-Object{$_.Condition -replace ' ','' -like '*Release|Win32*'}|Select-Object -First 1).Link.AdditionalDependencies -split ';')|Where-Object{$_ -and $_.Trim()})
if(@($deps|Where-Object{($_ -replace '\\','/').ToLower() -eq '/wholearchive:release/main.lib'}).Count -ne 1){throw 'Main library slot ambiguous'}
$deps=@($deps|ForEach-Object{if(($_ -replace '\\','/').ToLower() -eq '/wholearchive:release/main.lib'){'/WHOLEARCHIVE:'+$main}else{$_}})
$exe=Join-Path $root 'F11-V78-head-remap-runtime-smoke.exe'
$map=Join-Path $root 'F11-V78-head-remap-runtime-smoke.map'
# /ENTRY selects the diagnostic main, never the existing Game WinMain.
# Keep support objects for symbols required by the engine archive.
$argsLink=@('/NOLOGO','/INCREMENTAL:NO','/MACHINE:X86','/SUBSYSTEM:CONSOLE','/ENTRY:mainCRTStartup','/LARGEADDRESSAWARE','/DYNAMICBASE','/NXCOMPAT',
 '/MANIFEST',('/MAP:'+$map),('/OUT:'+$exe),('/PDB:'+(Join-Path $root 'F11-V78-head-remap-runtime-smoke.pdb')),
 ('/IMPLIB:'+(Join-Path $root 'F11-V78-head-remap-runtime-smoke.lib')),('/LIBPATH:'+(Join-Path $md '_implibs')),('/LIBPATH:'+(Join-Path $md '_implibs\Release')))+@($obj,$remapObj,$entry,$db)+$deps+$support
Push-Location $md
try{& link.exe @argsLink;if($LASTEXITCODE -ne 0){throw 'Runtime smoke link failed'}}finally{Pop-Location}
foreach($name in @('BuildV78HeadRemapPreviewPackage','BuildV78LoadedPreviewModel','BuildV78OverlayBytes')){
 if(-not(Select-String -LiteralPath $map -Pattern ('\?'+$name+'@XPZV78@@') -Quiet)){throw "Missing linked symbol $name"}
}
$usageExit=$null
if($ValidateUsage){
 if($RuntimeDllRoots.Count -eq 0){throw 'Runtime DLL roots required for usage validation'}
 $runtimeRoots=@($RuntimeDllRoots|ForEach-Object{
  $path=(Resolve-Path -LiteralPath $_).Path
  if(-not(Test-Path -LiteralPath $path -PathType Container)){throw "Not a DLL directory: $path"}
  $path
 })
 # No original runtime files are copied; only this process's DLL lookup path changes.
 $previousPath=$env:PATH
 try{
  $env:PATH=($runtimeRoots -join ';')+';'+$previousPath
  $stdout=Join-Path $root 'usage.stdout.log'
  $stderr=Join-Path $root 'usage.stderr.log'
  $process=Start-Process -FilePath $exe -Wait -PassThru -NoNewWindow -RedirectStandardOutput $stdout -RedirectStandardError $stderr
  $usageExit=$process.ExitCode
  $diagnostic=Get-Content -LiteralPath $stderr -Raw
  if($usageExit -ne 2 -or -not $diagnostic.Contains('V78_RUNTIME_FAIL phase=usage: --isolated-v78-head-remap-smoke')){
   throw "Unexpected isolated usage gate: exit=$usageExit"
  }
 }finally{$env:PATH=$previousPath}
}
$f=Get-Item -LiteralPath $exe
[pscustomobject]@{name=$f.Name;bytes=$f.Length;sha256=(Get-FileHash -LiteralPath $f.FullName -Algorithm SHA256).Hash.ToLower();runtimeExecuted=$false;usageSmokeExit=$usageExit}|ConvertTo-Json -Compress
