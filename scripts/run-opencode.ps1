# PowerShell wrapper for scripts/opencode-runner.mjs
# Examples:
#   .\scripts\run-opencode.ps1 "Исправь падающий тест"
#   .\scripts\run-opencode.ps1 -Continue
#   .\scripts\run-opencode.ps1 "Сделай задачу" -VerifyCmd "npm run lint && npm run build"
param(
  [Parameter(Position = 0)][string]$Prompt,
  [switch]$Continue,
  [string]$Models,
  [string]$Session,
  [string]$Agent,
  [string]$VerifyCmd,
  [string]$PromptFile,
  [switch]$Status,
  [switch]$Fresh,
  [int]$MaxAttempts = 0
)
$ErrorActionPreference = "Continue"
$runner = Join-Path $PSScriptRoot "opencode-runner.mjs"
$argList = @()
if ($Prompt) { $argList += $Prompt }
if ($Continue) { $argList += "--continue" }
if ($Status) { $argList += "--status" }
if ($Fresh) { $argList += "--fresh" }
if ($Models) { $argList += @("--models", $Models) }
if ($Session) { $argList += @("--session", $Session) }
if ($Agent) { $argList += @("--agent", $Agent) }
if ($VerifyCmd) { $argList += @("--verify-cmd", $VerifyCmd) }
if ($PromptFile) { $argList += @("--prompt-file", $PromptFile) }
if ($MaxAttempts -gt 0) { $argList += @("--max-attempts", "$MaxAttempts") }
& node $runner @argList
exit $LASTEXITCODE
