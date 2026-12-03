param([string]$CompileOnly='')
$ErrorActionPreference='Stop'
$stage=$PSScriptRoot
$root='D:\daphne_auto'
$parent=Join-Path $root 'XPZ_R270_R269_MANUFACTURE_HMSF_20261202\build'
$out=Join-Path $stage 'build'
$prior=Join-Path $parent 'objects_r270_r269_manufacture_hmsf.a'
$parentExe=Join-Path $parent 'openxcom_R270_COMPLETE_RUNTIME_ALLPATCH.exe'
$archive=Join-Path $out 'objects_r271_r270_trade_browser.a'
$exe=Join-Path $out 'openxcom_R271_COMPLETE_RUNTIME_ALLPATCH.exe'
$parentExeHash='AF49A462AD75DEE7EC8322BC96340AB317CD8455CB5B90F48975F6A72CD1B7F8'
$parentArchiveHash='3EAA45FE509A60467F096A1E52503C2397EE83A9273C02A6B095FF449D3C2778'
if((Get-FileHash $parentExe).Hash -ne $parentExeHash){throw 'PARENT_EXE_CHANGED'}
if((Get-FileHash $prior).Hash -ne $parentArchiveHash){throw 'PARENT_ARCHIVE_CHANGED'}
if(Test-Path $exe){throw 'R271_EXE_ALREADY_EXISTS'}
New-Item -ItemType Directory -Force $out | Out-Null
$base=Join-Path $root 'XPZ_R43_RC87_RELEASE_20261102'
$src=Join-Path $base 'source\src'
$bin=Join-Path $root 'tools\winlibs64\mingw64\bin'
$env:PATH=$bin+';'+$env:PATH
$resp=Join-Path $base 'stage-autoall-r99-integrated-20261114\build\src\CMakeFiles\openxcom.dir'
$r144=Join-Path $root 'XPZ_R144_R143_GEOSCAPE_MATRIX_RESTORE_20261119\src'
$r137=Join-Path $root 'oxce-r137-globe-assault-20261118\src'
$r11t=Join-Path $root 'oxce-r136-r11t-transfer-categories-20261118\src'
$parentSource=Join-Path $root 'oxce-r135-r3-20261117\src'
$r137root=Join-Path $root 'XPZ_R137_R136_CUMULATIVE_RESET_20261118\oxce\src'
$incs=@(
(Join-Path $stage 'src'),(Join-Path $stage 'src\Basescape'),(Join-Path $stage 'src\Battlescape'),(Join-Path $stage 'src\Geoscape'),(Join-Path $stage 'src\Shared'),(Join-Path $stage 'src\Ufopaedia'),
$stage,$r144,(Join-Path $r144 'Geoscape'),(Join-Path $r144 'Basescape'),
$r137root,(Join-Path $r137root 'Battlescape'),(Join-Path $r137root 'Basescape'),
$r137,(Join-Path $r137 'Geoscape'),(Join-Path $r137 'Savegame'),
$r11t,(Join-Path $r11t 'Basescape'),
$parentSource,(Join-Path $parentSource 'Battlescape'),(Join-Path $parentSource 'Basescape'),
(Join-Path $base 'stage-r117-integrated-f-t-cap-heal-20261116\src'),
(Join-Path $base 'stage-r117-integrated-f-t-cap-heal-20261116\src\Basescape'),
(Join-Path $base 'stage-r134-integrated-r133-gear-med-20261117\src'),
(Join-Path $base 'stage-r134-integrated-r133-gear-med-20261117\src\Battlescape'),
(Join-Path $base 'stage-r134-integrated-r133-gear-med-20261117\src\Ufopaedia'),
$src,(Join-Path $src 'Battlescape'),(Join-Path $src 'Basescape'),(Join-Path $src 'Geoscape'),
(Join-Path $src 'Savegame'),(Join-Path $src 'Interface'),(Join-Path $src 'Engine'),(Join-Path $src 'Ufopaedia'),(Join-Path $src 'Mod'))
$common=@($incs | ForEach-Object {'-I'+$_})
$common+=('@'+(Join-Path $resp 'includes_CXX.rsp'))
$units=@('PurchaseState','SellState','TransferItemsState','main')
$objects=@()
# Per-unit receipt binds successful compiler output to the source tree and parent.
# Safe continuation after a connector timeout; never reuse a partial object.
if($CompileOnly -and $CompileOnly -notin $units){throw 'UNKNOWN_UNIT'}
$sourceManifest=@(Get-ChildItem -LiteralPath (Join-Path $stage 'src') -Recurse -File | Sort-Object FullName | ForEach-Object { $_.FullName.Substring($stage.Length)+':'+(Get-FileHash -LiteralPath $_.FullName).Hash })
$recipe=((Get-FileHash -LiteralPath $PSCommandPath).Hash)+':'+$parentArchiveHash+':'+((Get-FileHash -LiteralPath (Join-Path $resp 'includes_CXX.rsp')).Hash)+':'+($sourceManifest -join '|')
$sha=[Security.Cryptography.SHA256]::Create()
$sourceFingerprint=[BitConverter]::ToString($sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($recipe))).Replace('-','')
$sha.Dispose()
foreach($unit in $units){
  $cpp=if($unit -eq 'main'){Join-Path $stage 'src\main.cpp'}elseif($unit -in @('PurchaseState','SellState','TransferItemsState')){Join-Path $stage ('src\Basescape\'+$unit+'.cpp')}elseif($unit -eq 'GeoscapeState'){Join-Path $stage 'src\Geoscape\GeoscapeState.cpp'}else{Join-Path $stage ('src\Battlescape\'+$unit+'.cpp')}
  $obj=Join-Path $out ($unit+'.cpp.obj')
  if($CompileOnly -and $unit -ne $CompileOnly){continue}
  $unitReceipt=Join-Path $out ($unit+'.compile-receipt.json')
  if((Test-Path -LiteralPath $unitReceipt) -and (Test-Path -LiteralPath $obj)){
    $saved=Get-Content -LiteralPath $unitReceipt -Raw|ConvertFrom-Json
    if($saved.sourceFingerprint -ceq $sourceFingerprint -and $saved.objectSHA256 -ceq (Get-FileHash -LiteralPath $obj).Hash){
      $objects+=$obj;Write-Output ('REUSED_VERIFIED='+$unit);continue
    }
  }
  $argsList=$common+@('-std=c++17','-O1','-DNDEBUG','-std=gnu++17','-femit-struct-debug-reduced','-Wall','-Wextra','-Wno-unused-parameter','-c',$cpp,'-o',$obj)
  $ErrorActionPreference='Continue'
  & (Join-Path $bin 'g++.exe') @argsList *> (Join-Path $out ($unit+'.compile.log'))
  $rc=$LASTEXITCODE
  $ErrorActionPreference='Stop'
  if($rc -ne 0){Get-Content (Join-Path $out ($unit+'.compile.log')) -Tail 100; throw ('COMPILE_FAILED '+$unit)}
  [pscustomobject]@{unit=$unit;sourceFingerprint=$sourceFingerprint;objectSHA256=(Get-FileHash -LiteralPath $obj).Hash} | ConvertTo-Json | Set-Content -LiteralPath $unitReceipt -Encoding UTF8
  $objects+=$obj
  Write-Output ('COMPILED='+$unit)
}
if($CompileOnly){return}
$ar=Join-Path $bin 'ar.exe'
$before=@(& $ar t $prior)
if($LASTEXITCODE -ne 0 -or $before.Count -ne 413){throw 'PARENT_ARCHIVE_INVALID'}
foreach($unit in $units){if(@($before | Where-Object{$_ -eq ($unit+'.cpp.obj')}).Count -ne 1){throw ('MISSING_MEMBER '+$unit)}}
Copy-Item -LiteralPath $prior -Destination $archive -Force
& $ar r $archive @objects
if($LASTEXITCODE){throw 'ARCHIVE_REPLACE_FAILED'}
$after=@(& $ar t $archive)
if($LASTEXITCODE -ne 0 -or $after.Count -ne $before.Count -or ($before -join '\n') -cne ($after -join '\n')){throw 'ARCHIVE_ORDER_CHANGED'}
# Compare all members, not just member names. Preserve the evidence for future releases.
# GNU ar contains duplicate Language.cpp.obj and Node.cpp.obj names.
# Hash payloads by ordinal, never extract by name (which overwrites duplicates).
function Get-ArPayloadHashes([string]$path){
  $data=[IO.File]::ReadAllBytes($path)
  $ascii=[Text.Encoding]::ASCII
  if($ascii.GetString($data,0,8) -cne "!<arch>`n"){throw 'BAD_AR_MAGIC'}
  $sha=[Security.Cryptography.SHA256]::Create()
  try{
    $offset=8
    while($offset -lt $data.Length){
      if($offset+60 -gt $data.Length -or $ascii.GetString($data,$offset+58,2) -cne "```n"){throw 'BAD_AR_HEADER'}
      $name=$ascii.GetString($data,$offset,16).Trim()
      $size=[int]$ascii.GetString($data,$offset+48,10).Trim()
      $start=$offset+60
      if($size -lt 0 -or $start+$size -gt $data.Length){throw 'BAD_AR_SIZE'}
      if($name -notin @('/','//','/SYM64/')){
        if($name.StartsWith('#1/')){throw 'UNSUPPORTED_BSD_AR'}
        [BitConverter]::ToString($sha.ComputeHash($data,$start,$size)).Replace('-','')
      }
      $offset=$start+$size+($size%2)
    }
    if($offset -ne $data.Length){throw 'BAD_AR_PADDING'}
  }finally{$sha.Dispose()}
}
$hBefore=@(Get-ArPayloadHashes $prior)
$hAfter=@(Get-ArPayloadHashes $archive)
if($hBefore.Count -ne $before.Count -or $hAfter.Count -ne $after.Count){throw 'AR_PAYLOAD_COUNT_MISMATCH'}
$changed=@()
$records=@(for($i=0;$i -lt $before.Count;$i++){
  $member=$before[$i]; $h1=$hBefore[$i]; $h2=$hAfter[$i]
  if($h1 -cne $h2){$changed+=$member}
  [pscustomobject]@{ordinal=$i;member=$member;parentSHA256=$h1;childSHA256=$h2}
})
$expected=@($units | ForEach-Object {$_+'.cpp.obj'} | Sort-Object)
if((($changed | Sort-Object) -join '|') -cne ($expected -join '|')){throw ('UNEXPECTED_OBJECT_CHANGE '+($changed -join ','))}
$records | ConvertTo-Json -Depth 4 | Set-Content (Join-Path $out 'archive-member-sha256.json') -Encoding UTF8
Write-Output ('PRESERVED_MEMBERS='+($before.Count-$changed.Count))
$flags=@('-std=c++17','-O3','-DNDEBUG','-Wl,--export-all-symbols','-mwindows','-Wl,--whole-archive',$archive,'-Wl,--no-whole-archive','-o',$exe)
$flags+=('-Wl,--out-implib,'+(Join-Path $out 'libopenxcom_r271.dll.a'))
$flags+='-Wl,--major-image-version,0,--minor-image-version,0'
$flags+=('@'+(Join-Path $resp 'linkLibs.rsp'))
$ErrorActionPreference='Continue'
& (Join-Path $bin 'g++.exe') @flags *> (Join-Path $out 'link.log')
$rc=$LASTEXITCODE
$ErrorActionPreference='Stop'
if($rc){Get-Content (Join-Path $out 'link.log') -Tail 100; throw 'LINK_FAILED'}
if((Get-FileHash $prior).Hash -ne $parentArchiveHash){throw 'PARENT_ARCHIVE_MODIFIED'}
$receipt=[pscustomobject]@{version='R271';parentExeSHA256=$parentExeHash;parentArchiveSHA256=$parentArchiveHash;archiveSHA256=(Get-FileHash $archive).Hash;exeSHA256=(Get-FileHash $exe).Hash;exeBytes=(Get-Item $exe).Length;members=$before.Count;unchangedMembers=$before.Count-$changed.Count;changedMembers=$changed;build='PASS';runtimeUI='NOT_TESTED'}
$receipt | ConvertTo-Json -Depth 4 | Set-Content (Join-Path $out 'r271-build-receipt.json') -Encoding UTF8
$receipt | ConvertTo-Json -Depth 4
