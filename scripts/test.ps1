. "$PSScriptRoot/common.ps1"
try {
 Invoke-Stack -f docker-compose.test.yml up --build --abort-on-container-exit --exit-code-from tests
} finally {
 Invoke-Stack -f docker-compose.test.yml down
}
