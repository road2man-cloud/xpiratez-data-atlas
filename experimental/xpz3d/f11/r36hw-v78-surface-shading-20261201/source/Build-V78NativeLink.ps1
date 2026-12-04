[CmdletBinding()]
param(
 [Parameter(Mandatory=$true)][string]$EngineSource,
 [Parameter(Mandatory=$true)][string]$Vcvars32,
 [Parameter(Mandatory=$true)][string]$LinkMetadata,
 [Parameter(Mandatory=$true)][string]$MainLibrary,
 [Parameter(Mandatory=$true)][string[]]$SupportFiles,
 [Parameter(Mandatory=$true)][string]$Scratch
)
$ErrorActionPreference='Stop'
$engine=(Resolve-Path -LiteralPath $EngineSource).Path
$vc=(Resolve-Path -LiteralPath $Vcvars32).Path
$md=(Resolve-Path -LiteralPath $LinkMetadata).Path
$main=(Resolve-Path -LiteralPath $MainLibrary).Path
$support=@($SupportFiles|ForEach-Object{(Resolve-Path -LiteralPath $_).Path})
$root=[IO.Path]::GetFullPath($Scratch)
if(Test-Path -LiteralPath $root){throw 'Scratch must not exist'}
if($root.StartsWith($engine.TrimEnd('\')+'\',[StringComparison]::OrdinalIgnoreCase) -or
   $root.Equals($engine,[StringComparison]::OrdinalIgnoreCase)){throw 'Scratch must be outside engine source'}
New-Item -ItemType Directory -Path $root | Out-Null
foreach($name in @('XPZV78GeometryInput.h','XPZV78BindInput.h','XPZV78S2BindBridge.h','XPZV78ResourcePlan.h',
 'XPZV78S2ResourceBridge.h','XPZV78PackagePlan.h','XPZV78S2PackageBridge.h','XPZV78OverlayPlan.h',
 'XPZV78S2OverlayWriter.h','XPZV78S2OverlayWriter.inl','XPZV78S2ModelBridge.h','XPZV78S2NativeEntry.cpp')){
 Copy-Item -LiteralPath (Join-Path $PSScriptRoot $name) -Destination $root
}
$lines=& cmd.exe /d /q /c ('call "'+$vc+'" >nul && set') 2>&1
if($LASTEXITCODE -ne 0){throw 'vcvars failed'}
foreach($line in $lines){$ix=$line.IndexOf('=');if($ix -gt 0 -and -not $line.StartsWith('=')){
 [Environment]::SetEnvironmentVariable($line.Substring(0,$ix),$line.Substring($ix+1),'Process')}}
if($env:VSCMD_ARG_TGT_ARCH -ne 'x86'){throw 'Win32 compiler required'}
$dbOriginal=Join-Path $engine 'ADOImport\BasicDB.cpp'
$before=(Get-FileHash -LiteralPath $dbOriginal -Algorithm SHA256).Hash
$dbSrc=Join-Path $root 'NativeDBCheck.cpp'
[IO.File]::WriteAllBytes($dbSrc,[IO.File]::ReadAllBytes($dbOriginal)+[Text.Encoding]::ASCII.GetBytes("`r`n#include `"XPZV78S2OverlayWriter.inl`"`r`n"))
$entry=Join-Path $root 'XPZV78S2NativeEntry.obj'
$db=Join-Path $root 'NativeDBCheck.obj'
$common=@('/nologo','/c','/O2','/Gr','/MD','/EHsc','/std:c++14','/DWIN32','/D_WINDOWS','/DNDEBUG','/DexternA5=extern',('/I'+$root))
$mainFlags=$common+@(('/I'+(Join-Path $engine 'Main')),('/I'+(Join-Path $engine 'third_party\fmod\include')),('/I'+(Join-Path $engine 'third_party\lifestudio\include')),('/I'+(Join-Path $engine 'third_party\bink\include')))
$dbFlags=$common+@('/DADOIMPORT_EXPORTS',('/I'+(Join-Path $engine 'ADOImport')))
Push-Location $root
try{
 & cl.exe @mainFlags ('/Fo:'+$entry) (Join-Path $root 'XPZV78S2NativeEntry.cpp')
 if($LASTEXITCODE -ne 0){throw 'Main object compilation failed'}
 & cl.exe @dbFlags ('/Fo:'+$db) $dbSrc
 if($LASTEXITCODE -ne 0){throw 'DB object compilation failed'}
}finally{Pop-Location}
if($before -ne (Get-FileHash -LiteralPath $dbOriginal -Algorithm SHA256).Hash){throw 'Original DB source changed'}
$symbols=@(& dumpbin.exe /nologo /symbols $entry|ForEach-Object{if($_ -match 'SECT\S*\s+notype\s+\(\)\s+External\s+\|\s+(\?BuildV78(?:PreviewPackage|LoadedPreviewModel)@XPZV78@@[^ ]+)'){$Matches[1]}}|Sort-Object -Unique)
if($symbols.Count -ne 2){throw 'Expected two native entry symbols'}
[xml]$xml=Get-Content -LiteralPath (Join-Path $md 'Game.vcxproj') -Raw
$deps=@((($xml.Project.ItemDefinitionGroup|Where-Object{$_.Condition -replace ' ','' -like '*Release|Win32*'}|Select-Object -First 1).Link.AdditionalDependencies -split ';')|Where-Object{$_ -and $_.Trim()})
if(@($deps|Where-Object{($_ -replace '\\','/').ToLower() -eq '/wholearchive:release/main.lib'}).Count -ne 1){throw 'Main library slot ambiguous'}
$deps=@($deps|ForEach-Object{if(($_ -replace '\\','/').ToLower() -eq '/wholearchive:release/main.lib'){'/WHOLEARCHIVE:'+$main}else{$_}})
$exe=Join-Path $root 'Game-F11-V78-native-link-only.exe'
$map=Join-Path $root 'Game-F11-V78-native-link-only.map'
$argsLink=@('/NOLOGO','/INCREMENTAL:NO','/MACHINE:X86','/SUBSYSTEM:WINDOWS','/LARGEADDRESSAWARE','/DYNAMICBASE','/NXCOMPAT','/MANIFEST',('/MAP:'+$map),('/OUT:'+$exe),('/PDB:'+(Join-Path $root 'Game-F11-V78-native-link-only.pdb')),('/IMPLIB:'+(Join-Path $root 'Game-F11-V78-native-link-only.lib')),('/LIBPATH:'+(Join-Path $md '_implibs')),('/LIBPATH:'+(Join-Path $md '_implibs\Release')))+@($symbols|ForEach-Object{'/INCLUDE:'+$_})+@($entry,$db)+$deps+$support
Push-Location $md
try{& link.exe @argsLink;if($LASTEXITCODE -ne 0){throw 'Native link failed'}}finally{Pop-Location}
foreach($name in @('BuildV78PreviewPackage','BuildV78LoadedPreviewModel','BuildV78OverlayBytes')){
 if(-not(Select-String -LiteralPath $map -Pattern ('\?'+$name+'@XPZV78@@') -Quiet)){throw "Missing linked symbol $name"}
}
foreach($file in @($entry,$db,$exe)){ $f=Get-Item -LiteralPath $file;[pscustomobject]@{name=$f.Name;bytes=$f.Length;sha256=(Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash.ToLower()}|ConvertTo-Json -Compress }
Write-Output 'NATIVE_LINK_OK; executable not launched'
