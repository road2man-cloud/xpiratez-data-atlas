[CmdletBinding()]
param(
 [Parameter(Mandatory=$true)][switch]$ExecuteIsolated,
 [Parameter(Mandatory=$true)][string]$Executable,
 [Parameter(Mandatory=$true)][string]$BaseDb,
 [Parameter(Mandatory=$true)][string]$BaseRes,
 [Parameter(Mandatory=$true)][string]$InputDir,
 [Parameter(Mandatory=$true)][string]$HandoffManifest,
 [Parameter(Mandatory=$true)][string]$BuildReceipt,
 [Parameter(Mandatory=$true)][string]$RunDirectory,
 [Parameter(Mandatory=$true)][string]$DependencyDirectory,
 [Parameter(Mandatory=$true)][ValidateRange(1,65535)][int]$GeometryId,
 [Parameter(Mandatory=$true)][ValidateRange(1,2147483647)][int]$SkeletonId,
 [Parameter(Mandatory=$true)][ValidateRange(1,2147483647)][int]$HeadMaterialId,
 [Parameter(Mandatory=$true)][ValidateRange(1,2147483647)][int]$BodyMaterialId,
 [ValidateRange(10,120)][int]$TimeoutSeconds=60
)
$ErrorActionPreference='Stop'
if(-not $ExecuteIsolated){throw 'Explicit isolated execution required'}
# No network, download, credential access or artifact transfer. Only
# approved, pre-existing local inputs and the already built executable.
function Assert-OrdinaryPath([string]$path){
 if($path -notmatch '^[A-Za-z]:\\'){throw "Not a local drive-rooted path: $path"}
 $p=[IO.Path]::GetFullPath($path)
 if($p.Length -ge 212){throw "Path too long for legacy engine: $p"}
 $current=$p
 while($current){
  if(Test-Path -LiteralPath $current){
   $item=Get-Item -LiteralPath $current -Force
   if(($item.Attributes -band [IO.FileAttributes]::ReparsePoint) -ne 0){throw "Reparse point refused: $current"}
  }
  $parent=[IO.Path]::GetDirectoryName($current)
  if(-not $parent -or $parent -eq $current){break}
  $current=$parent
 }
 return $p
}
function Existing([string]$path,[bool]$directory){
 $p=Assert-OrdinaryPath $path
 if($directory){if(-not(Test-Path -LiteralPath $p -PathType Container)){throw "Missing directory: $p"}}
 else{if(-not(Test-Path -LiteralPath $p -PathType Leaf)){throw "Missing file: $p"}}
 return (Resolve-Path -LiteralPath $p).Path
}
function IsUnder([string]$child,[string]$parent){
 return $child.Equals($parent,[StringComparison]::OrdinalIgnoreCase) -or
  $child.StartsWith($parent.TrimEnd('\')+'\',[StringComparison]::OrdinalIgnoreCase)
}
function Sha([string]$path){return (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash.ToLowerInvariant()}
# All arguments used here are either validated local paths or integers.
# Quote according to the Windows CRT rule, including trailing backslashes.
function QuoteArg([string]$arg){
 if($arg.IndexOf('"') -ge 0){throw 'Quote in argument refused'}
 return '"'+[regex]::Replace($arg,'\\+$',{param($m) $m.Value+$m.Value})+'"'
}
$exe=Existing $Executable $false
$db=Existing $BaseDb $false
$res=Existing $BaseRes $true
$inputs=Existing $InputDir $true
$deps=Existing $DependencyDirectory $true
$manifestFile=Existing $HandoffManifest $false
$receiptFile=Existing $BuildReceipt $false
$run=Assert-OrdinaryPath $RunDirectory
if(Test-Path -LiteralPath $run){throw 'Run directory must not exist'}
$parent=[IO.Path]::GetDirectoryName($run)
if(-not(Test-Path -LiteralPath $parent -PathType Container)){throw 'Run directory parent must already exist'}
foreach($protected in @($res,$inputs,$deps,[IO.Path]::GetDirectoryName($db),[IO.Path]::GetDirectoryName($exe))){
 if(IsUnder $run $protected){throw "Run directory must be outside protected input/runtime paths: $protected"}
}
$receipt=Get-Content -LiteralPath $receiptFile -Raw|ConvertFrom-Json
if(-not $receipt.runtime_compiled -or -not $receipt.runtime_linked -or
 $receipt.runtime_object_exit -ne 0 -or $receipt.runtime_link_exit -ne 0){throw 'No successful runtime build receipt'}
if((Get-Item -LiteralPath $exe).Length -ne $receipt.runtime_executable.bytes -or
 (Sha $exe) -ne $receipt.runtime_executable.sha256){throw 'Runtime executable differs from successful build'}
$manifest=Get-Content -LiteralPath $manifestFile -Raw|ConvertFrom-Json
if($manifest.previous_link_run -ne 47347633369 -or $manifest.geometry_run -ne 47261515220 -or
 $manifest.bind_run -ne 47261906822){throw 'Unexpected input checkpoint'}
foreach($rel in @('inputs/geometry/part-0.xsv','inputs/geometry/part-1.xsv','inputs/bind/F11_V78_BIND63.xsb')){
 $records=@($manifest.files|Where-Object{$_.path -ceq $rel})
 if($records.Count -ne 1){throw "Missing or ambiguous manifest entry: $rel"}
 $record=$records[0]
 $file=Existing (Join-Path $inputs ($rel.Substring(7).Replace('/','\'))) $false
 if((Get-Item -LiteralPath $file).Length -ne $record.bytes -or (Sha $file) -ne $record.sha256){throw "Input bytes mismatch: $rel"}
}
New-Item -ItemType Directory -Path $run|Out-Null
$out=Join-Path $run 'overlay'
$argv=@('--isolated-v78-native-smoke',$db,$res,$inputs,$out,
 [string]$GeometryId,[string]$SkeletonId,[string]$HeadMaterialId,[string]$BodyMaterialId)
$psi=New-Object System.Diagnostics.ProcessStartInfo
$psi.FileName=$exe
$psi.Arguments=($argv|ForEach-Object{QuoteArg $_}) -join ' '
$psi.WorkingDirectory=$run
$psi.UseShellExecute=$false
$psi.CreateNoWindow=$true
$psi.RedirectStandardOutput=$true
$psi.RedirectStandardError=$true
# Change only the child environment; never modify global PATH.
$psi.EnvironmentVariables['PATH']=$deps+';'+$psi.EnvironmentVariables['PATH']
$process=New-Object System.Diagnostics.Process
$process.StartInfo=$psi
$result=[ordered]@{runtime_executed=$false;timed_out=$false;exit_code=$null;passed=$false;
 failure=$null;last_stage=$null;package_files=@();native_rendered=$false}
$stdout='';$stderr='';$started=$false
try{
 if(-not $process.Start()){throw 'Process failed to start'}
 $started=$true
 $result.runtime_executed=$true
 $outTask=$process.StandardOutput.ReadToEndAsync()
 $errTask=$process.StandardError.ReadToEndAsync()
 if(-not $process.WaitForExit($TimeoutSeconds*1000)){
  $result.timed_out=$true
  $process.Kill()
  if(-not $process.WaitForExit(5000)){throw 'Timed-out child did not terminate'}
 }
 $result.exit_code=$process.ExitCode
 if(-not $outTask.Wait(5000) -or -not $errTask.Wait(5000)){throw 'Output capture timed out'}
 $stdout=$outTask.Result;$stderr=$errTask.Result
 $stages=@([regex]::Matches($stdout,'(?m)^V78_RUNTIME_STAGE_OK phase=([a-z_]+)\s*$')|ForEach-Object{$_.Groups[1].Value})
 if($stages.Count){$result.last_stage=$stages[-1]}
 $expected=@('base_db_and_materials','native_package_and_overlay_written','overlay_db_loaded',
  'native_geometry_skeleton_bind_loaded','native_preview_model_created')
 if(-not $result.timed_out -and $result.exit_code -eq 0 -and
   ($stages -join '|') -ceq ($expected -join '|') -and
   $stdout -match '(?m)^V78_RUNTIME_SMOKE_OK triangles=2100 bones=63 diagnostic_materials=1 create_skin=NOT_RUN render=NOT_RUN\s*$'){
  foreach($name in @('Geometries.res','Binds.res','Skeletons.res','game.db')){
   $file=Existing (Join-Path (Join-Path $out 'res') $name) $false
   $size=(Get-Item -LiteralPath $file).Length
   if($size -le 0){throw "Empty package output: $name"}
   $result.package_files+=@{name=$name;bytes=$size;sha256=(Sha $file)}
  }
  $result.passed=$true
 }else{$result.failure='Runtime phase sequence, process exit, or final marker did not pass'}
}catch{
 $result.failure=$_.Exception.Message
}finally{
 if($started -and -not $process.HasExited){
  try{$process.Kill();[void]$process.WaitForExit(5000)}catch{}
 }
 $process.Dispose()
 [IO.File]::WriteAllText((Join-Path $run 'stdout.log'),$stdout)
 [IO.File]::WriteAllText((Join-Path $run 'stderr.log'),$stderr)
 $result|ConvertTo-Json -Depth 6|Set-Content -LiteralPath (Join-Path $run 'runtime-result.json') -Encoding UTF8
}
$result|ConvertTo-Json -Depth 6
if(-not $result.passed){exit 1}
