$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$projectRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$deliveryRoot = Join-Path $projectRoot 'delivery'
[IO.Directory]::CreateDirectory($deliveryRoot) | Out-Null
$archivePath = Join-Path $deliveryRoot 'vika-forest-source.zip'
$stream = [IO.File]::Open($archivePath, [IO.FileMode]::Create)
$zip = [IO.Compression.ZipArchive]::new($stream, [IO.Compression.ZipArchiveMode]::Create)
try {
    Get-ChildItem -LiteralPath $projectRoot -Recurse -Force -File | ForEach-Object {
        $entryName = [IO.Path]::GetRelativePath($projectRoot, $_.FullName).Replace('\', '/')
        if (-not ($entryName.StartsWith('dist/') -or $entryName.StartsWith('delivery/') -or $entryName.StartsWith('node_modules/'))) {
            [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $_.FullName, 'vika-forest/' + $entryName, [IO.Compression.CompressionLevel]::Optimal) | Out-Null
        }
    }
} finally { $zip.Dispose(); $stream.Dispose() }
Write-Output $archivePath
