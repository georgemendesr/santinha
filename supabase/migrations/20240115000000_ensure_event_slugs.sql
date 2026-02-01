-- Migration: Garantir slug nos eventos existentes
-- Data: 2024-01-15
-- Objetivo: Gerar slugs automáticos para eventos que não possuem

-- Função para gerar slug a partir do título
CREATE OR REPLACE FUNCTION generate_slug(title TEXT)
RETURNS TEXT AS $$
DECLARE
    slug TEXT;
BEGIN
    -- Converte para minúsculas e remove acentos/caracteres especiais
    slug := LOWER(
        REGEXP_REPLACE(
            UNACCENT(title),
            '[^a-zA-Z0-9\s-]',
            '',
            'g'
        )
    );
    
    -- Substitui espaços por hífens
    slug := REGEXP_REPLACE(slug, '\s+', '-', 'g');
    
    -- Remove hífens consecutivos
    slug := REGEXP_REPLACE(slug, '-+', '-', 'g');
    
    -- Remove hífens do início e fim
    slug := TRIM(BOTH '-' FROM slug);
    
    -- Garante que não seja vazio
    IF slug = '' OR slug IS NULL THEN
        slug := 'evento-' || EXTRACT(EPOCH FROM NOW())::text;
    END IF;
    
    RETURN slug;
END;
$$ LANGUAGE plpgsql;

-- Função para gerar slug único (evita duplicatas)
CREATE OR REPLACE FUNCTION generate_unique_slug(title TEXT, event_id UUID DEFAULT NULL)
RETURNS TEXT AS $$
DECLARE
    base_slug TEXT;
    final_slug TEXT;
    counter INTEGER := 0;
    existing_count INTEGER;
BEGIN
    base_slug := generate_slug(title);
    final_slug := base_slug;
    
    LOOP
        -- Verifica se o slug já existe (excluindo o próprio evento se fornecido)
        SELECT COUNT(*) INTO existing_count
        FROM events 
        WHERE slug = final_slug 
        AND (event_id IS NULL OR id != event_id);
        
        -- Se não existe, pode usar este slug
        IF existing_count = 0 THEN
            EXIT;
        END IF;
        
        -- Se existe, adiciona um número sequencial
        counter := counter + 1;
        final_slug := base_slug || '-' || counter;
    END LOOP;
    
    RETURN final_slug;
END;
$$ LANGUAGE plpgsql;

-- Atualizar eventos sem slug
UPDATE events 
SET slug = generate_unique_slug(title, id)
WHERE slug IS NULL OR slug = '';

-- Trigger para gerar slug automaticamente em novos eventos
CREATE OR REPLACE FUNCTION auto_generate_slug()
RETURNS TRIGGER AS $$
BEGIN
    -- Se slug não foi fornecido ou está vazio, gera automaticamente
    IF NEW.slug IS NULL OR NEW.slug = '' THEN
        NEW.slug := generate_unique_slug(NEW.title, NEW.id);
    ELSE
        -- Se slug foi fornecido, garante que seja único
        NEW.slug := generate_unique_slug(NEW.slug, NEW.id);
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Remove trigger existente se houver
DROP TRIGGER IF EXISTS events_auto_slug ON events;

-- Cria novo trigger
CREATE TRIGGER events_auto_slug
    BEFORE INSERT OR UPDATE ON events
    FOR EACH ROW
    EXECUTE FUNCTION auto_generate_slug();

-- Verificação final: listar eventos que ainda não têm slug
SELECT 
    id,
    title,
    slug,
    CASE 
        WHEN slug IS NULL OR slug = '' THEN 'SEM SLUG'
        ELSE 'OK'
    END as status
FROM events
ORDER BY created_at DESC;

-- Comentários finais
-- Esta migração:
-- 1. Cria funções para gerar slugs únicos baseados no título
-- 2. Atualiza todos os eventos existentes sem slug
-- 3. Configura trigger para novos eventos
-- 4. Garante unicidade de slugs
-- 5. Remove acentos e caracteres especiais
-- 6. Fornece fallback para títulos problemáticos
