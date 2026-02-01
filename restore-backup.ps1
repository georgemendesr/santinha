# Script para Restaurar Backup do Supabase
# Execute este script quando tiver um novo host Supabase configurado

Write-Host "🔄 Restauração de Backup - Santa Hora Tickets" -ForegroundColor Cyan
Write-Host "=============================================" -ForegroundColor Cyan
Write-Host ""

$backupFile = "db_cluster-12-03-2025@00-19-46.backup.gz"
$extractedFile = "db_cluster-12-03-2025@00-19-46.backup"

# Verifica se o backup existe
if (-not (Test-Path $backupFile)) {
    Write-Host "❌ Erro: Arquivo de backup não encontrado: $backupFile" -ForegroundColor Red
    Write-Host "   Procure o arquivo na pasta do projeto" -ForegroundColor Yellow
    exit 1
}

Write-Host "✅ Backup encontrado: $backupFile" -ForegroundColor Green
Write-Host ""

# Menu de opções
Write-Host "Escolha uma opção:" -ForegroundColor Yellow
Write-Host "1. Extrair backup (descompactar .gz)" -ForegroundColor White
Write-Host "2. Ver informações do backup" -ForegroundColor White
Write-Host "3. Instruções para restaurar no Supabase" -ForegroundColor White
Write-Host "4. Instruções para PostgreSQL local (Docker)" -ForegroundColor White
Write-Host "5. Sair" -ForegroundColor White
Write-Host ""

$opcao = Read-Host "Digite o número da opção"

switch ($opcao) {
    "1" {
        Write-Host ""
        Write-Host "📦 Extraindo backup..." -ForegroundColor Cyan
        
        # Tenta extrair com ferramentas disponíveis
        if (Get-Command "tar" -ErrorAction SilentlyContinue) {
            tar -xzf $backupFile
            Write-Host "✅ Backup extraído com sucesso: $extractedFile" -ForegroundColor Green
        } else {
            Write-Host "⚠️ Comando 'tar' não encontrado" -ForegroundColor Yellow
            Write-Host "   Você pode usar 7-Zip, WinRAR ou qualquer descompactador" -ForegroundColor White
            Write-Host "   para extrair o arquivo .gz manualmente" -ForegroundColor White
        }
    }
    
    "2" {
        Write-Host ""
        Write-Host "📊 Informações do Backup:" -ForegroundColor Cyan
        Write-Host "   Arquivo: $backupFile" -ForegroundColor White
        $size = (Get-Item $backupFile).Length / 1MB
        Write-Host "   Tamanho: $([math]::Round($size, 2)) MB" -ForegroundColor White
        Write-Host "   Data: 12/03/2025 00:19:46" -ForegroundColor White
        Write-Host ""
        Write-Host "   Conteúdo esperado:" -ForegroundColor White
        Write-Host "   - Tabelas: events, batches, tickets, profiles, etc." -ForegroundColor Gray
        Write-Host "   - Dados de produção até 12/03/2025" -ForegroundColor Gray
        Write-Host "   - Configurações e políticas RLS" -ForegroundColor Gray
    }
    
    "3" {
        Write-Host ""
        Write-Host "📝 INSTRUÇÕES - Restaurar no Supabase" -ForegroundColor Cyan
        Write-Host "=====================================" -ForegroundColor Cyan
        Write-Host ""
        Write-Host "1. Acesse seu projeto Supabase: https://supabase.com/dashboard" -ForegroundColor White
        Write-Host ""
        Write-Host "2. Vá em SQL Editor" -ForegroundColor White
        Write-Host ""
        Write-Host "3. Opção A - Upload direto (se disponível):" -ForegroundColor Yellow
        Write-Host "   - Procure por 'Import' ou 'Restore from backup'" -ForegroundColor Gray
        Write-Host "   - Faça upload do arquivo .backup" -ForegroundColor Gray
        Write-Host ""
        Write-Host "4. Opção B - Via SQL (para backups texto):" -ForegroundColor Yellow
        Write-Host "   - Extraia o backup primeiro (opção 1)" -ForegroundColor Gray
        Write-Host "   - Abra o arquivo extraído" -ForegroundColor Gray
        Write-Host "   - Copie e cole o SQL no SQL Editor" -ForegroundColor Gray
        Write-Host "   - Execute" -ForegroundColor Gray
        Write-Host ""
        Write-Host "5. Opção C - Via CLI do Supabase:" -ForegroundColor Yellow
        Write-Host "   supabase db dump -f backup.sql --db-url 'postgresql://...'" -ForegroundColor Gray
        Write-Host ""
        Write-Host "6. Atualize o .env com as novas credenciais" -ForegroundColor White
        Write-Host ""
    }
    
    "4" {
        Write-Host ""
        Write-Host "🐳 INSTRUÇÕES - PostgreSQL Local (Docker)" -ForegroundColor Cyan
        Write-Host "==========================================" -ForegroundColor Cyan
        Write-Host ""
        Write-Host "IMPORTANTE: Requer Docker instalado" -ForegroundColor Yellow
        Write-Host "Download: https://www.docker.com/products/docker-desktop" -ForegroundColor Gray
        Write-Host ""
        Write-Host "1. Iniciar PostgreSQL com Docker:" -ForegroundColor White
        Write-Host "   docker run -d --name santa-hora-db \"  -ForegroundColor Gray
        Write-Host "     -e POSTGRES_PASSWORD=suasenha \"  -ForegroundColor Gray
        Write-Host "     -e POSTGRES_DB=santahora \"  -ForegroundColor Gray
        Write-Host "     -p 5432:5432 postgres:15" -ForegroundColor Gray
        Write-Host ""
        Write-Host "2. Aguarde o container iniciar:" -ForegroundColor White
        Write-Host "   docker ps" -ForegroundColor Gray
        Write-Host ""
        Write-Host "3. Extraia o backup (opção 1 deste menu)" -ForegroundColor White
        Write-Host ""
        Write-Host "4. Restaure o backup:" -ForegroundColor White
        Write-Host "   docker exec -i santa-hora-db pg_restore \"  -ForegroundColor Gray
        Write-Host "     -U postgres -d santahora < $extractedFile" -ForegroundColor Gray
        Write-Host ""
        Write-Host "5. Configure .env para apontar para localhost:" -ForegroundColor White
        Write-Host "   VITE_SUPABASE_URL=http://localhost:5432" -ForegroundColor Gray
        Write-Host "   (Nota: Precisará de adapter Supabase → PostgreSQL)" -ForegroundColor Yellow
        Write-Host ""
    }
    
    "5" {
        Write-Host "👋 Até logo!" -ForegroundColor Cyan
        exit 0
    }
    
    default {
        Write-Host "❌ Opção inválida" -ForegroundColor Red
    }
}

Write-Host ""
Write-Host "Pressione qualquer tecla para continuar..." -ForegroundColor Gray
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
