# 🔄 Sistema de Banco de Dados Local Temporário

## 📋 Visão Geral

Este sistema permite que o site funcione **completamente offline** usando dados mock quando o Supabase não está disponível. É ideal para:

- 🔧 Desenvolvimento local sem conexão
- 🚨 Contingência quando o Supabase pausa por inatividade
- 🧪 Testes sem afetar dados reais
- 📦 Demonstrações offline

## 🎯 Como Funciona

### 1. **Detecção Automática**
O sistema tenta conectar ao Supabase automaticamente. Se falhar:
- ✅ Ativa o **Modo Offline** automaticamente
- 📦 Usa dados mock de `src/data/mockEvents.ts`
- 🟡 Mostra indicador visual "Modo Offline"

### 2. **Dados Mock Incluídos**

#### Eventos:
- **Bora Pago Dear** (15/11/2025)
- **Samba de Verão** (22/11/2025)

#### Lotes:
- 4 lotes configurados (1º e 2º lote para cada evento)
- Preços: R$ 40 a R$ 60
- Controle de estoque funcional

### 3. **Funcionalidades Disponíveis Offline**

✅ **Funcionam normalmente:**
- Visualização de eventos
- Navegação entre páginas
- Visualização de lotes e preços
- Interface completa

⚠️ **Limitações offline:**
- Compras não são processadas (sem backend)
- Login/cadastro desabilitado
- QR Codes não são validados
- Dados não persistem entre recargas

## 🚀 Como Usar

### Ativar Modo Offline Manualmente

```typescript
import { enableOfflineMode } from "@/lib/localDatabase";

// No console do navegador ou em qualquer lugar do código
enableOfflineMode();
```

### Desativar Modo Offline

```typescript
import { disableOfflineMode } from "@/lib/localDatabase";

disableOfflineMode();
```

### Verificar Status

```typescript
import { isOffline } from "@/lib/localDatabase";

if (isOffline()) {
  console.log("Sistema está offline");
}
```

## 📁 Estrutura de Arquivos

```
src/
  ├── data/
  │   └── mockEvents.ts          # Dados mock (eventos + lotes)
  ├── lib/
  │   └── localDatabase.ts       # Sistema de banco local
  └── components/
      └── common/
          └── OfflineIndicator.tsx  # Indicador visual
```

## 🔧 Personalizar Dados Mock

Edite `src/data/mockEvents.ts`:

```typescript
export const mockEvents = [
  {
    id: "seu-evento",
    slug: "seu-slug",
    title: "Seu Evento",
    description: "Descrição...",
    date: "2025-12-25",
    time: "20:00",
    location: "Local",
    image: "/caminho/imagem.png",
    // ... outros campos
  }
];
```

## 🔄 Restaurar Backup Real (Quando Disponível)

### Opção 1: Reativar Supabase Original
1. Reative seu projeto Supabase
2. O sistema reconectará automaticamente
3. Indicador "Modo Offline" desaparecerá

### Opção 2: Novo Host Supabase
1. Crie novo projeto Supabase
2. Atualize `.env`:
   ```env
   VITE_SUPABASE_URL=https://novo-projeto.supabase.co
   VITE_SUPABASE_ANON_KEY=nova_key_aqui
   ```
3. Restaure o backup:
   ```bash
   # Extrair backup
   gunzip db_cluster-12-03-2025@00-19-46.backup.gz
   
   # Restaurar no Supabase (via SQL Editor ou pg_restore)
   # Instruções específicas no dashboard do Supabase
   ```

### Opção 3: PostgreSQL Local (Requer Docker)
```bash
# Iniciar PostgreSQL com Docker
docker run -d \
  --name santa-hora-db \
  -e POSTGRES_PASSWORD=suasenha \
  -e POSTGRES_DB=santahora \
  -p 5432:5432 \
  postgres:15

# Extrair e restaurar backup
gunzip db_cluster-12-03-2025@00-19-46.backup.gz
pg_restore -h localhost -U postgres -d santahora db_cluster-12-03-2025@00-19-46.backup
```

## 📊 Indicador Visual

Quando no modo offline, aparece um banner amarelo no canto superior direito:

```
🔴 Modo Offline
Usando dados locais temporários
```

## 🐛 Troubleshooting

### Site ainda mostra erro mesmo com modo offline
1. Limpe o cache do navegador (Ctrl+Shift+R)
2. Verifique console do navegador para erros
3. Reinicie o servidor de desenvolvimento

### Dados mock não aparecem
1. Verifique se `mockEvents.ts` tem eventos futuros
2. Confirme que as datas estão no formato correto
3. Veja o console para mensagens de debug

### Como saber se está usando dados reais ou mock?
- Se vê o indicador "Modo Offline" → dados mock
- Se não vê → dados reais do Supabase
- Console mostra: `📦 [events] Usando dados locais (modo offline)`

## 💡 Dicas

1. **Desenvolvimento**: Use modo offline para testar sem gastar quota do Supabase
2. **Demonstrações**: Perfeito para apresentações sem internet
3. **Testes**: Teste mudanças sem afetar dados reais
4. **Backup**: Mantenha `mockEvents.ts` atualizado como backup

## 🔐 Segurança

- ✅ Dados mock são públicos (nenhum dado sensível)
- ✅ Sistema desabilita operações de escrita offline
- ✅ Indicador visual claro para evitar confusão

## 📝 Próximos Passos

1. ✅ Sistema offline implementado
2. ⏳ Aguardando reativação do Supabase
3. 🎯 Quando pronto, restaurar backup real
4. 🚀 Deploy em host de produção

---

**Status Atual**: 🟡 Modo Offline Ativo  
**Última Atualização**: 27/10/2025  
**Backup Disponível**: `db_cluster-12-03-2025@00-19-46.backup.gz`
