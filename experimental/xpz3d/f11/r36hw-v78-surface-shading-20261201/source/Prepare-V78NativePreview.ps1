# Stage a validated V78 static XPZC for the existing isolated R138G preview.
# No engine compilation, game launch, registry changes or save edits are performed.
[CmdletBinding()]
param(
    [Parameter(Mandatory=$true)][string]$PacketDirectory,
    [Parameter(Mandatory=$true)][string]$Destination,
    [string]$ExistingPreview = 'D:\daphne_auto\_xpz3d_launch_integration_20261117\r138g-s2-palette'
)
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$expectedPacket = '38705841da41bcfd32bf6ec69f72a166a83df25466b19542dbeda9b79ea698da'
$expectedExe = '36fa7edceb8b79182733b9c65ec01a51be66ff10fd4ca5f7ff02e66e1a792481'
$expectedLauncher = 'd53c01866d7ca21547656abac0541435e40d447a0ca1f8a92172abc9d50af2c7'
$packet = Join-Path $PacketDirectory 'F11_V27_V78_LOD2100.xpzc'
$report = Join-Path $PacketDirectory 'F11_V27_V78_LOD2100.json'
$exe = Join-Path $ExistingPreview 'Game-r138g-native-R36MK-palette.exe'
$template = Join-Path $ExistingPreview 'run_r138h_native_warm.py'
function Assert-Hash([string]$Path, [string]$Expected) {
    if (-not (Test-Path -LiteralPath $Path -PathType Leaf)) { throw "Missing input: $Path" }
    $actual = (Get-FileHash -LiteralPath $Path -Algorithm SHA256).Hash.ToLowerInvariant()
    if ($actual -ne $Expected) { throw "Input hash mismatch: $Path ($actual)" }
}
Assert-Hash $packet $expectedPacket
Assert-Hash $exe $expectedExe
Assert-Hash $template $expectedLauncher
if (-not (Test-Path -LiteralPath $report -PathType Leaf)) { throw 'Missing packet report' }
$proof = Get-Content -LiteralPath $report -Raw | ConvertFrom-Json
if ($proof.packetSHA256 -ne $expectedPacket -or $proof.triangles -ne 2100 -or $proof.groups -ne 48 -or
    $proof.inputGitBlob -ne 'ef3f5e3fc722ab4487754effd3579f7fd7d0ba72') { throw 'Unexpected packet report' }
$bytes = [IO.File]::ReadAllBytes((Resolve-Path -LiteralPath $packet).Path)
if ($bytes.Length -ne 76400 -or [Text.Encoding]::ASCII.GetString($bytes,0,4) -ne 'XPZC' -or
    [BitConverter]::ToUInt32($bytes,4) -ne 2 -or [BitConverter]::ToUInt32($bytes,8) -ne 48 -or
    [BitConverter]::ToUInt32($bytes,12) -ne 2100) { throw 'Unexpected packet ABI' }
$dest = [IO.Path]::GetFullPath($Destination)
if (Test-Path -LiteralPath $dest) { throw "Destination already exists; choose a new directory: $dest" }
$parent = [IO.Path]::GetDirectoryName($dest)
if (-not (Test-Path -LiteralPath $parent -PathType Container)) { throw 'Destination parent must already exist' }
$existing = [IO.Path]::GetFullPath((Resolve-Path -LiteralPath $ExistingPreview).Path).TrimEnd('\')
if ($dest.StartsWith($existing + '\',[StringComparison]::OrdinalIgnoreCase) -or $dest -eq $existing) {
    throw 'Destination must be outside the existing preview directory'
}
# Patch only exact, hash-pinned text anchors. All existing scene/fixture gates
# and passive input behavior are retained. The launcher itself is local-only.
$launch = [IO.File]::ReadAllText((Resolve-Path -LiteralPath $template).Path)
function Replace-Once([string]$Text,[string]$Old,[string]$New) {
    $i = $Text.IndexOf($Old,[StringComparison]::Ordinal)
    if ($i -lt 0 -or $Text.IndexOf($Old,$i+$Old.Length,[StringComparison]::Ordinal) -ge 0) {
        throw "Launcher anchor missing or ambiguous: $Old"
    }
    return $Text.Substring(0,$i) + $New + $Text.Substring($i+$Old.Length)
}
$launch = Replace-Once $launch 'R36MK_R138H_WARM_PALETTE.xpzc' 'F11_V27_V78_LOD2100.xpzc'
$launch = Replace-Once $launch 'R138H_NATIVE_TRACE.log' 'F11_V78_NATIVE_TRACE.log'
$launch = Replace-Once $launch 'R138H_NATIVE_S2_RENDER_FRAME.log' 'F11_V78_NATIVE_S2_RENDER_FRAME.log'
$launch = Replace-Once $launch 'if sessionId.value==0 and os.environ.get("XPZ3D_R137_ALLOW_SESSION0_DIAGNOSTIC")!="1":' 'if sessionId.value==0:'
# Bind the bytes again at launch time, before Popen. A staged file changed
# after preparation must not be misidentified as this validated model.
$anchor = ' env["XPZ3D_R138E_CHARACTER_MESH_PATH"]=str(HERE/"F11_V27_V78_LOD2100.xpzc")'
$guard = ' if sha(HERE/"F11_V27_V78_LOD2100.xpzc")!="' + $expectedPacket + '":raise RuntimeError("V78 packet SHA256 mismatch")'
$launch = Replace-Once $launch $anchor ($guard + [Environment]::NewLine + $anchor)
# Never overwrite an existing directory. Build in an adjacent staging directory
# and rename only when every copy and receipt is complete.
$stage = Join-Path $parent ('.f11-v78-stage-' + [Guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $stage | Out-Null
try {
    Copy-Item -LiteralPath $packet -Destination (Join-Path $stage 'F11_V27_V78_LOD2100.xpzc')
    Copy-Item -LiteralPath $report -Destination (Join-Path $stage 'F11_V27_V78_LOD2100.json')
    Copy-Item -LiteralPath $exe -Destination (Join-Path $stage 'Game-r138g-native-R36MK-palette.exe')
    if (Test-Path -LiteralPath ($exe+'.manifest') -PathType Leaf) {
        Copy-Item -LiteralPath ($exe+'.manifest') -Destination (Join-Path $stage 'Game-r138g-native-R36MK-palette.exe.manifest')
    }
    $launchPath = Join-Path $stage 'run_f11_v78_native_preview.py'
    [IO.File]::WriteAllText($launchPath,$launch,(New-Object Text.UTF8Encoding($false)))
    Assert-Hash (Join-Path $stage 'F11_V27_V78_LOD2100.xpzc') $expectedPacket
    Assert-Hash (Join-Path $stage 'Game-r138g-native-R36MK-palette.exe') $expectedExe
    $receipt = [ordered]@{
        schema='xpz3d.f11.v78.native_preview_staging/v1'
        sourceActionRun=47256098838
        packetSHA256=$expectedPacket
        packetTriangles=2100
        packetGroups=48
        existingExeSHA256=$expectedExe
        existingLauncherSHA256=$expectedLauncher
        stagedLauncherSHA256=(Get-FileHash -LiteralPath $launchPath -Algorithm SHA256).Hash.ToLowerInvariant()
        isolatedDestination=$dest
        nativeGameLaunched=$false
        nativeCaptureVerified=$false
        hardenedHeaderCompiledIntoExe=$false
        nativeUVImplemented=$false
        nativeSkinningImplemented=$false
    }
    $receipt | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath (Join-Path $stage 'F11_V78_STAGING_RECEIPT.json') -Encoding UTF8
    if (Test-Path -LiteralPath $dest) { throw 'Destination appeared during staging' }
    [IO.Directory]::Move($stage,$dest)
    $receipt | ConvertTo-Json -Depth 4
} catch {
    # Leave staged evidence for debugging; do not recursively delete files.
    Write-Warning "Staging did not complete; partial files remain at $stage"
    throw
}
