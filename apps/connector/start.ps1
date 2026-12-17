$ErrorActionPreference = 'Stop'
if (Test-Path -LiteralPath 'D:\') {
  $env:TEMP = "D:\CodexTemp\$env:USERNAME\opencarmods"
  $env:TMP = $env:TEMP
  $env:OCM_RENDER_DIR = 'D:\CodexArtifacts\opencarmods\connector'
  New-Item -ItemType Directory -Force $env:TEMP,$env:OCM_RENDER_DIR | Out-Null
}
node "$PSScriptRoot\index.mjs"
