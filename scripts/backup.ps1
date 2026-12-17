param([switch]$Offsite)
. "$PSScriptRoot/common.ps1"
$container = Get-StackDatabaseContainer
$dir = New-Item -ItemType Directory -Path ('backups/' + (Get-Date -Format 'yyyyMMdd-HHmmss-fff'))
$sets = @{
 'full' = @()
 'settings' = @('settings','company_knowledge','source_configs','sources','discovery_queries','rule_templates')
 'training' = @('training_examples','datasets','dataset_rows','training_runs')
 'registry' = @('model_registry','model_evaluations','model_deployments')
}
foreach ($key in $sets.Keys) {
 $options = @($sets[$key] | ForEach-Object { "--table=$_" })
 $file = "$key.dump"
 Invoke-Stack exec -T postgres pg_dump -U etc -d etc -Fc -f "/tmp/$file" @options
 docker cp "${container}:/tmp/$file" $dir.FullName
 if ($LASTEXITCODE -ne 0) { throw 'Copy failed' }
 Invoke-Stack exec -T postgres rm "/tmp/$file"
}
Get-ChildItem -LiteralPath $dir.FullName -Filter *.dump | Get-FileHash | Select-Object Hash,Path | Export-Csv -Path (Join-Path $dir.FullName hashes.csv) -NoTypeInformation
Write-Output $dir.FullName
# Optional offsite copy to the owner's private Cloudflare R2 bucket (10 GB free). Local copy stays either way.
if (!$Offsite) { return }
$r2 = @{}
Get-Content .env.local | Where-Object { $_ -match '^(R2_\w+)=(.+)$' } | ForEach-Object { $r2[$Matches[1]] = $Matches[2] }
if ($r2.R2_ENDPOINT -and $r2.R2_ACCESS_KEY_ID -and $r2.R2_SECRET_ACCESS_KEY) {
 $bucket = if ($r2.R2_BUCKET) { $r2.R2_BUCKET } else { 'etc-backups' }
 $env:AWS_ACCESS_KEY_ID = $r2.R2_ACCESS_KEY_ID; $env:AWS_SECRET_ACCESS_KEY = $r2.R2_SECRET_ACCESS_KEY
 docker run --rm -e AWS_ACCESS_KEY_ID -e AWS_SECRET_ACCESS_KEY -e AWS_DEFAULT_REGION=auto -v "$($dir.FullName):/b:ro" amazon/aws-cli --endpoint-url $r2.R2_ENDPOINT s3 cp /b "s3://$bucket/$($dir.Name)/" --recursive --only-show-errors
 if ($LASTEXITCODE -ne 0) { Write-Warning 'R2 upload failed (is R2 enabled and the bucket created?). The local backup is complete.' } else { Write-Output "Copied to R2: $bucket/$($dir.Name)" }
}
