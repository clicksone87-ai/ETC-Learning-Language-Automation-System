$ErrorActionPreference='Stop'
Set-Location (Split-Path $PSScriptRoot)
$base='https://codeload.github.com'
$urls=@(
 'https://raw.githubusercontent.com/kevinzg/facebook-scraper/567711fbab3e014504a1d4f33f882c2b29d71584/facebook_scraper/extractors.py',
 "$base/brutalsavage/facebook-post-scraper/zip/acf0bfdf7463c22811b39c9e0fd5654b7f8bf8b7",
 "$base/shaikhsajid1111/facebook_page_scraper/zip/dd691c61d1c1da28ed53d203e41265bd99d51650",
 "$base/apurvmishra99/facebook-scraper-selenium/zip/e76e6a8d28e0cf3e8d4204efa45b49b1ff228aef",
 "$base/XD-MHLOO/facebook-gql-scraper/zip/e03613a93f1b3083e6b15c13c2f9dc83b6c91c9d"
)
$hashes=@(
 '416CE5B7CF0F141413550A3C7438C338F04B2E9F744CA5427CBED6CE44B4E482',
 '7C64BFEF068E98355B468FC12218E47312E35309031776EFE207CFFACA236251',
 '39E8C16708512A4E55BDB97154776FA940D08F338A01F89F1A126978C3BD2B92',
 '9C891820A451A09F2798E1326509FFABE437DEFF65A8CB88A513E86F7C487F39',
 '63F2F2BA35631398598C8A82B833ACDFB124D3C40CF78EC87401326C71AB6710'
)
$dir=New-Item -ItemType Directory -Path .work -Force
$image='python:3.12.7-slim-bookworm'
if ((docker image inspect $image --format '{{.Id}}') -ne 'sha256:e35f80b558775b0903c34523ef3422645c10e06a66b151f228acf9cf8b862f66') { throw 'Verify the pinned offline test image before running' }
foreach ($i in 0..4) {
 $file=if($i -eq 0){'kevin.py'}else{"fb$i.zip"}
 $path=Join-Path $dir.FullName $file
 if (!(Test-Path -LiteralPath $path)) {curl.exe -fsSL --max-time 60 --max-filesize 2000000 $urls[$i] -o $path}
 if ((Get-FileHash -LiteralPath $path).Hash -ne $hashes[$i]) { throw 'Probe source changed. Re-inspect before execution.' }
 docker run --rm --network none --read-only --cap-drop ALL --security-opt no-new-privileges --user 65534:65534 --memory 96m --cpus 0.5 --pids-limit 16 -v "${path}:/probe/source:ro" -v "${PSScriptRoot}/fixture_probe.py:/probe/check.py:ro" $image python -IB /probe/check.py $i
 if ($LASTEXITCODE -ne 0) { throw "Probe failed $i" }
}
