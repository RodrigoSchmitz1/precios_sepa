# Registra la tarea "Vigilar promos" (openspec vigilar-promos-bancarias): una vez
# por dia mira las paginas de descuentos de los super y avisa si cambiaron.
# Es una tarea aparte de "Ingesta SEPA": si una pagina cuelga, no frena el pipeline.
#
# USO (desde orquestacion\scripts, en la PC que ya tiene la ingesta instalada):
#   .\instalar_vigilancia.ps1
#
# A diferencia de la ingesta, corre con la sesion iniciada (Interactive): una
# tarea S4U corre en una sesion sin escritorio y la notificacion no se veria.

param(
    [ValidatePattern("^\d{2}:\d{2}$")]
    [string]$Hora = "09:00",
    [string]$NombreTarea = "Vigilar promos"
)

$ErrorActionPreference = "Stop"
$raiz = Split-Path -Parent $MyInvocation.MyCommand.Definition
$python = Join-Path $raiz "venv\Scripts\python.exe"
if (-not (Test-Path $python)) { throw "Falta el entorno de Python: corre antes instalar_ingesta.ps1." }

Write-Host "1/3 Playwright y Chromium"
& $python -m pip install --quiet -r (Join-Path $raiz "..\requirements-vigilancia.txt")
if ($LASTEXITCODE -ne 0) { throw "No se pudo instalar Playwright." }
& $python -m playwright install chromium
if ($LASTEXITCODE -ne 0) { throw "No se pudo instalar Chromium." }

Write-Host "2/3 Tarea programada '$NombreTarea' todos los dias a las $Hora"
# pythonw: sin ventana de consola.
$accion = New-ScheduledTaskAction -Execute (Join-Path $raiz "venv\Scripts\pythonw.exe") `
    -Argument "`"$(Join-Path $raiz 'vigilar_promos.py')`"" -WorkingDirectory $raiz
$disparador = New-ScheduledTaskTrigger -Daily -At $Hora
# StartWhenAvailable: si a esa hora estaba apagada, corre apenas se prenda.
$opciones = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries `
    -DontStopIfGoingOnBatteries -ExecutionTimeLimit (New-TimeSpan -Minutes 30)
$principal = New-ScheduledTaskPrincipal -UserId "$env:USERDOMAIN\$env:USERNAME" -LogonType Interactive -RunLevel Limited
Register-ScheduledTask -TaskName $NombreTarea -Action $accion -Trigger $disparador `
    -Settings $opciones -Principal $principal -Force | Out-Null

Write-Host "3/3 Listo"
Write-Host "Para probarla ahora:          schtasks /run /tn `"$NombreTarea`""
Write-Host "La primera vez, despues:      .\venv\Scripts\python.exe vigilar_promos.py --revisado todas"
Write-Host "El informe queda en:          $raiz\..\estado\informes_promos\"
