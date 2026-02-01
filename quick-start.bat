@echo off
echo 🚀 Protocolo Santa Hora Site - Verificacao Automatica
echo.

REM Verifica se o servidor está rodando
netstat -ano | findstr :8080 >nul
if %errorlevel% == 0 (
    echo ✅ Servidor já está rodando na porta 8080
    echo 🌐 Abrindo navegador...
    start http://localhost:8080
) else (
    echo 🔧 Servidor não encontrado. Iniciando...
    cd /d "e:\SANTA HORA SITE\santahoratickets-04-main"
    echo 📦 Verificando dependências...
    call npm install
    echo 🌐 Iniciando servidor...
    start "Santa Hora Dev Server" cmd /k "npm run dev"
    echo ⏳ Aguardando servidor inicializar...
    timeout /t 8 /nobreak >nul
    echo 🌐 Abrindo navegador...
    start http://localhost:8080
)

echo 🎉 Protocolo concluído!
pause
