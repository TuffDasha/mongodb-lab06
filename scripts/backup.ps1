# backup.ps1: database backup with rotation (mongodump)
param(
    [string]$Db = "library",
    [string]$BackupRoot = "$PSScriptRoot\..\backup",
    [int]$KeepDays = 7
)

New-Item -ItemType Directory -Force -Path $BackupRoot | Out-Null
$stamp  = Get-Date -Format "yyyy-MM-dd_HH-mm-ss"
$target = Join-Path $BackupRoot "$Db`_$stamp"
$log    = Join-Path $BackupRoot "backup.log"

function Log($msg) {
    $line = "[{0}] {1}" -f (Get-Date -Format "yyyy-MM-dd HH:mm:ss"), $msg
    Write-Host $line
    Add-Content -Path $log -Value $line
}

Log "Backup started: database '$Db' -> $target"
mongodump --db $Db --out $target --quiet
if ($LASTEXITCODE -ne 0) {
    Log "ERROR: mongodump exited with code $LASTEXITCODE"
    exit 1
}

$files = Get-ChildItem -Recurse -File $target
$sizeKb = [math]::Round(($files | Measure-Object Length -Sum).Sum / 1KB, 1)
Log ("Done: {0} files, {1} KB" -f $files.Count, $sizeKb)

# rotation: remove backups older than $KeepDays days
Get-ChildItem -Directory $BackupRoot |
    Where-Object { $_.Name -like "$Db`_*" -and $_.LastWriteTime -lt (Get-Date).AddDays(-$KeepDays) } |
    ForEach-Object { Remove-Item -Recurse -Force $_.FullName; Log "Removed old backup: $($_.Name)" }

Log "Current backups:"
Get-ChildItem -Directory $BackupRoot | ForEach-Object { Log ("  " + $_.Name) }