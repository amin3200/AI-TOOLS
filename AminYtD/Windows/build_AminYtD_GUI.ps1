$ErrorActionPreference = 'Stop'
$files = @('yt-dlp.exe','deno.exe','ffmpeg.exe','ffprobe.exe')
foreach ($f in ($files + 'AminYtD_GUI.cs')) {
    if (!(Test-Path -LiteralPath (Join-Path $PSScriptRoot $f) -PathType Leaf)) { throw "Missing beside this script: $f" }
}
$csc = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if (!(Test-Path -LiteralPath $csc)) { $csc = Join-Path $env:WINDIR 'Microsoft.NET\Framework\v4.0.30319\csc.exe' }
if (!(Test-Path -LiteralPath $csc)) { throw '.NET Framework C# compiler not found.' }
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$id = [guid]::NewGuid().ToString('N')
$stage = Join-Path $env:TEMP ('AYTD-' + $id)
New-Item -ItemType Directory -Path $stage | Out-Null
try {
    Write-Host 'Compressing tools...'
    $zip = Join-Path $stage 'payload.zip'
    $archive = [IO.Compression.ZipFile]::Open($zip, [IO.Compression.ZipArchiveMode]::Create)
    try {
        foreach ($f in $files) { [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, (Join-Path $PSScriptRoot $f), $f) | Out-Null }
    } finally { $archive.Dispose() }
    $source = Join-Path $stage 'AminYtD_GUI.cs'
    $code = [IO.File]::ReadAllText((Join-Path $PSScriptRoot 'AminYtD_GUI.cs'))
    [IO.File]::WriteAllText($source, $code.Replace('__BUILD_ID__',$id), [Text.Encoding]::UTF8)
    $built = Join-Path $stage 'AminYtD.exe'
    Write-Host 'Building AminYtD GUI...'
    & $csc /nologo /target:winexe /platform:anycpu /r:System.Windows.Forms.dll /r:System.Drawing.dll /r:System.IO.Compression.dll /r:System.IO.Compression.FileSystem.dll /r:System.Web.Extensions.dll "/resource:$zip,Payload" "/out:$built" $source
    if ($LASTEXITCODE -ne 0 -or !(Test-Path -LiteralPath $built -PathType Leaf)) { throw 'EXE compilation failed. See the compiler message above.' }
    $out = Join-Path $PSScriptRoot 'AminYtD.exe'
    Copy-Item -LiteralPath $built -Destination $out -Force
    Write-Host "Created: $out" -ForegroundColor Green
} finally { Remove-Item -LiteralPath $stage -Recurse -Force -ErrorAction SilentlyContinue }
