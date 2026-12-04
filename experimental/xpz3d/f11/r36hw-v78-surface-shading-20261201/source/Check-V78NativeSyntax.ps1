[CmdletBinding()]
param(
 [Parameter(Mandatory=$true)][string]$EngineSource,
 [Parameter(Mandatory=$true)][string]$Vcvars32,
 [Parameter(Mandatory=$true)][string]$Scratch
)
$ErrorActionPreference='Stop'
$engine=(Resolve-Path -LiteralPath $EngineSource).Path
$vc=(Resolve-Path -LiteralPath $Vcvars32).Path
$source=$PSScriptRoot
if(Test-Path -LiteralPath $Scratch){throw 'Scratch must not exist'}
$root=[IO.Path]::GetFullPath($Scratch)
if($root.StartsWith($engine.TrimEnd('\')+'\',[StringComparison]::OrdinalIgnoreCase) -or
   $root.Equals($engine,[StringComparison]::OrdinalIgnoreCase)){throw 'Scratch must be outside engine source'}
New-Item -ItemType Directory -Path $root | Out-Null
$headers=@('XPZV78GeometryInput.h','XPZV78BindInput.h','XPZV78S2BindBridge.h','XPZV78ResourcePlan.h',
 'XPZV78S2ResourceBridge.h','XPZV78PackagePlan.h','XPZV78S2PackageBridge.h','XPZV78OverlayPlan.h',
 'XPZV78S2OverlayWriter.h','XPZV78S2OverlayWriter.inl','XPZV78S2ModelBridge.h')
foreach($name in $headers){Copy-Item -LiteralPath (Join-Path $source $name) -Destination $root}
$lines=& cmd.exe /d /q /c ('call "'+$vc+'" >nul && set') 2>&1
if($LASTEXITCODE -ne 0){throw 'vcvars failed'}
foreach($line in $lines){
 $ix=$line.IndexOf('=')
 if($ix -gt 0 -and -not $line.StartsWith('=')){
  [Environment]::SetEnvironmentVariable($line.Substring(0,$ix),$line.Substring($ix+1),'Process')
 }
}
if($env:VSCMD_ARG_TGT_ARCH -ne 'x86'){throw 'Win32 compiler required'}
$src=Join-Path $root 'NativeMainCheck.cpp'
@'
#include <cstdio>
#include <cstdint>
#include <cstring>
#include <cmath>
#include <vector>
#include <utility>
#include <string>
#include "StdAfx.h"
#include "XPZV78S2ModelBridge.h"
'@ | Set-Content -LiteralPath $src -Encoding ASCII
$dbOriginal=Join-Path $engine 'ADOImport\BasicDB.cpp'
$before=(Get-FileHash -LiteralPath $dbOriginal -Algorithm SHA256).Hash
$db=Join-Path $root 'NativeDBCheck.cpp'
[IO.File]::WriteAllBytes($db,[IO.File]::ReadAllBytes($dbOriginal)+[Text.Encoding]::ASCII.GetBytes("`r`n#include `"XPZV78S2OverlayWriter.inl`"`r`n"))
$common=@('/nologo','/Zs','/Gr','/MD','/EHsc','/std:c++14','/DWIN32','/D_WINDOWS','/DNDEBUG','/DexternA5=extern',('/I'+$root))
$mainFlags=$common+@('/I'+(Join-Path $engine 'Main'),'/I'+(Join-Path $engine 'third_party\fmod\include'),
 '/I'+(Join-Path $engine 'third_party\lifestudio\include'),'/I'+(Join-Path $engine 'third_party\bink\include'))
$dbFlags=$common+@('/DADOIMPORT_EXPORTS','/I'+(Join-Path $engine 'ADOImport'))
Push-Location $root
try {
 & cl.exe @mainFlags $src
 $mainExit=$LASTEXITCODE
 & cl.exe @dbFlags $db
 $dbExit=$LASTEXITCODE
} finally {Pop-Location}
$unchanged=$before -eq (Get-FileHash -LiteralPath $dbOriginal -Algorithm SHA256).Hash
[pscustomobject]@{mainSyntaxExit=$mainExit;dbSyntaxExit=$dbExit;originalDbUnchanged=$unchanged;
 objectCompiled=$false;linked=$false;rendered=$false}|ConvertTo-Json -Compress
if($mainExit -ne 0 -or $dbExit -ne 0 -or -not $unchanged){throw 'Native syntax gate failed'}
