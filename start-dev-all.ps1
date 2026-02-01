# Inicia API Express e Vite em desenvolvimento com adapter HTTP
Write-Host "Iniciando API (porta 5000) e Vite (porta 5001)" -ForegroundColor Green

# API em background (porta 5000)
Start-Process powershell -WindowStyle Minimized -ArgumentList "-NoExit -Command cd 'e:\SANTA HORA SITE\santahoratickets-04-main'; node server/index.js"

# Vite com .env.development (usa VITE_DATA_PROVIDER=http e VITE_API_BASE=http://localhost:5000)
cd "e:\SANTA HORA SITE\santahoratickets-04-main"
npm run dev
