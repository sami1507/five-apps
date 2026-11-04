<#
.SYNOPSIS
Opens one of the five apps in its own window. Starts the local server first if it is not already running.

.DESCRIPTION
Every app shares the same server, so the desktop shortcuts and the browser always see the same data.
The server runs in a minimised console window; close that window to stop the server.

.PARAMETER App
The app to open: hub, crm, inventory, job-tracker, finance or doc-assistant.

.PARAMETER Port
The port the server listens on. Defaults to 3000.

.PARAMETER NoLaunch
Only makes sure the server is running, without opening a window. Useful for checks.

.EXAMPLE
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\open-app.ps1 -App job-tracker
#>
param(
  [Parameter(Mandatory = $true)]
  [ValidateSet('hub', 'crm', 'inventory', 'job-tracker', 'finance', 'doc-assistant')]
  [string]$App,
  [int]$Port = 3000,
  [switch]$NoLaunch
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$healthUrl = "http://127.0.0.1:$Port/api/health"

function Test-Server {
  try {
    Invoke-WebRequest -UseBasicParsing -Uri $healthUrl -TimeoutSec 2 | Out-Null
    return $true
  } catch {
    return $false
  }
}

function Show-Message([string]$text) {
  Add-Type -AssemblyName System.Windows.Forms
  [System.Windows.Forms.MessageBox]::Show($text, 'Five apps') | Out-Null
}

if (-not (Test-Server)) {
  $node = Get-Command node -ErrorAction SilentlyContinue
  if (-not $node) {
    Show-Message 'Node.js 20 or newer is needed to run the apps. Install it from nodejs.org, then try again.'
    exit 1
  }
  $env:PORT = "$Port"
  Start-Process -FilePath $node.Source -ArgumentList 'server/index.js' -WorkingDirectory $root -WindowStyle Minimized | Out-Null
  Remove-Item Env:PORT

  $ready = $false
  for ($i = 0; $i -lt 40 -and -not $ready; $i++) {
    Start-Sleep -Milliseconds 300
    $ready = Test-Server
  }
  if (-not $ready) {
    Show-Message "The server did not start on port $Port. Check that the port is free."
    exit 1
  }
}

if ($NoLaunch) {
  'server ready'
  exit 0
}

$path = if ($App -eq 'hub') { '/' } else { "/$App/" }
$url = "http://localhost:$Port$path"
$browser = @(
  (Join-Path ${env:ProgramFiles(x86)} 'Microsoft\Edge\Application\msedge.exe'),
  (Join-Path $env:ProgramFiles 'Microsoft\Edge\Application\msedge.exe'),
  (Join-Path $env:ProgramFiles 'Google\Chrome\Application\chrome.exe')
) | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1

if ($browser) {
  # App mode: the app opens in its own window, without tabs or an address bar.
  Start-Process -FilePath $browser -ArgumentList "--app=$url"
} else {
  Start-Process $url
}
