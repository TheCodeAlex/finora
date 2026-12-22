@echo off
setlocal
cd /d "%~dp0"
set "RUNTIME_NODE="
for /f "delims=" %%i in ('where.exe node.exe 2^>nul') do if not defined RUNTIME_NODE set "RUNTIME_NODE=%%i"
if not defined RUNTIME_NODE if exist "C:\Program Files\WindowsApps\OpenAI.CodexPrimaryRuntime.v26-1221-1159-0_26.1221.1159.0_x64__3k8sg7r9htsxt\dependencies\node\bin\node.exe" set "RUNTIME_NODE=C:\Program Files\WindowsApps\OpenAI.CodexPrimaryRuntime.v26-1221-1159-0_26.1221.1159.0_x64__3k8sg7r9htsxt\dependencies\node\bin\node.exe"
if not defined RUNTIME_NODE for /f "delims=" %%i in ('powershell.exe -NoProfile -Command "Get-ChildItem 'C:\Program Files\WindowsApps\OpenAI.CodexPrimaryRuntime*\dependencies\node\bin\node.exe' -ErrorAction SilentlyContinue | Sort-Object LastWriteTime -Descending | Select-Object -First 1 -ExpandProperty FullName"') do set "RUNTIME_NODE=%%i"
if not exist "%RUNTIME_NODE%" (
echo Install Node.js 22 or later to start Finora.
pause
exit /b 1
)
if /i "%~1"=="--check" (
"%RUNTIME_NODE%" --check serve.mjs
exit /b
)
"%RUNTIME_NODE%" serve.mjs --open
if errorlevel 1 pause