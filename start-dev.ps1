# Protocolo Automatico para Santa Hora Site
# Este script verifica e inicia o servidor automaticamente

Write-Host "Iniciando protocolo automatico Santa Hora Site..." -ForegroundColor Green

# Verifica se a porta 5000 está em uso
$portCheck = netstat -ano | findstr :5000
if ($portCheck) {
    Write-Host "Servidor ja esta rodando na porta 5000" -ForegroundColor Green
} else {
    Write-Host "Servidor nao encontrado. Iniciando..." -ForegroundColor Yellow
    
    # Navega para o diretório do projeto
    Set-Location "e:\SANTA HORA SITE\santahoratickets-04-main"
    
    # Inicia o servidor em background
    Write-Host "Instalando dependencias..." -ForegroundColor Blue
    npm install
    
    Write-Host "Iniciando servidor de desenvolvimento..." -ForegroundColor Blue
    $argsString = "-NoExit -Command cd 'e:\SANTA HORA SITE\santahoratickets-04-main'; npm run dev"
    Start-Process powershell -WindowStyle Minimized -ArgumentList $argsString
    
    # Aguarda o servidor inicializar
    Write-Host "Aguardando servidor inicializar..." -ForegroundColor Yellow
    Start-Sleep -Seconds 5
    
    # Verifica se o servidor subiu
    $attempts = 0
    do {
        Start-Sleep -Seconds 2
        $serverCheck = netstat -ano | findstr :5000
        $attempts++
        Write-Host "Tentativa $attempts de verificacao..." -ForegroundColor Gray
    } while (-not $serverCheck -and $attempts -lt 10)
    
    if ($serverCheck) {
        Write-Host "Servidor iniciado com sucesso!" -ForegroundColor Green
    } else {
        Write-Host "Erro: Servidor nao conseguiu iniciar" -ForegroundColor Red
        exit 1
    }
}

# Abre o navegador automaticamente
Write-Host "Abrindo site no navegador..." -ForegroundColor Blue
Start-Process "http://localhost:5000"

Write-Host "Protocolo concluido! Site disponivel em http://localhost:5000" -ForegroundColor Green
