-- ==============================================================================
-- SCHEMA SUPABASE: TABELA DE LEMBRETES DA SALA (AMBIENTE DOS PROFESSORES)
-- ==============================================================================
-- Como aplicar:
-- 1. Acesse o Dashboard do seu projeto no Supabase (https://supabase.com/dashboard)
-- 2. No menu lateral, clique em "SQL Editor"
-- 3. Clique em "New Query", cole este script completo e clique em "Run"
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.lembretes_sala (
    id BIGSERIAL PRIMARY KEY,
    titulo TEXT NOT NULL,
    mensagem TEXT NOT NULL,
    professor TEXT DEFAULT '',
    sala TEXT DEFAULT 'Ensino Fundamental',
    cor VARCHAR(20) DEFAULT '#0284C7',
    ativo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()),
    updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW())
);

-- Índice para acelerar a listagem de lembretes ativos ordenados por data
CREATE INDEX IF NOT EXISTS idx_lembretes_sala_ativo_created
    ON public.lembretes_sala (ativo, created_at DESC);

-- ==============================================================================
-- SEGURANÇA (ROW LEVEL SECURITY - RLS)
-- Permite leitura e escrita pelo Portal dos Professores e pelo Painel da Sala
-- ==============================================================================
ALTER TABLE public.lembretes_sala ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Permitir leitura pública de lembretes_sala" ON public.lembretes_sala;
CREATE POLICY "Permitir leitura pública de lembretes_sala"
ON public.lembretes_sala FOR SELECT TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Permitir modificação de lembretes_sala" ON public.lembretes_sala;
CREATE POLICY "Permitir modificação de lembretes_sala"
ON public.lembretes_sala FOR ALL TO anon, authenticated
USING (true)
WITH CHECK (true);

-- ==============================================================================
-- ATIVAR REALTIME DO SUPABASE
-- ==============================================================================
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime' AND tablename = 'lembretes_sala'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.lembretes_sala;
    END IF;
END $$;

-- ==============================================================================
-- TABELA DE ACESSO DOS PROFESSORES (LOGIN E TROCA DE SENHA)
-- ==============================================================================
-- Senha inicial padrão no aplicativo: sesisenaisp
-- No primeiro acesso com "sesisenaisp", o professor é obrigado a definir uma nova senha.
CREATE TABLE IF NOT EXISTS public.professores_acesso (
    id BIGSERIAL PRIMARY KEY,
    login TEXT UNIQUE NOT NULL,
    nome TEXT DEFAULT '',
    senha_hash TEXT NOT NULL,
    precisa_trocar_senha BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()),
    updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW())
);

ALTER TABLE public.professores_acesso ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Permitir leitura de professores_acesso" ON public.professores_acesso;
CREATE POLICY "Permitir leitura de professores_acesso"
ON public.professores_acesso FOR SELECT TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Permitir cadastro e atualização de professores_acesso" ON public.professores_acesso;
CREATE POLICY "Permitir cadastro e atualização de professores_acesso"
ON public.professores_acesso FOR ALL TO anon, authenticated
USING (true)
WITH CHECK (true);

-- ==============================================================================
-- TABELA DE AULAS DOS PERÍODOS (MANHÃ E TARDE - ENSINO FUNDAMENTAL 1)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.aulas_periodo (
    id BIGSERIAL PRIMARY KEY,
    periodo VARCHAR(20) NOT NULL CHECK (periodo IN ('manha', 'tarde')),
    ordem INTEGER NOT NULL DEFAULT 1,
    materia TEXT NOT NULL,
    disciplina TEXT NOT NULL,
    horario TEXT NOT NULL,
    cor VARCHAR(20) DEFAULT 'pink',
    ativo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()),
    updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW())
);

CREATE INDEX IF NOT EXISTS idx_aulas_periodo_ativo_ordem
    ON public.aulas_periodo (periodo, ativo, ordem ASC, id ASC);

ALTER TABLE public.aulas_periodo ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Permitir leitura pública de aulas_periodo" ON public.aulas_periodo;
CREATE POLICY "Permitir leitura pública de aulas_periodo"
ON public.aulas_periodo FOR SELECT TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Permitir modificação de aulas_periodo" ON public.aulas_periodo;
CREATE POLICY "Permitir modificação de aulas_periodo"
ON public.aulas_periodo FOR ALL TO anon, authenticated
USING (true)
WITH CHECK (true);

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime' AND tablename = 'aulas_periodo'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.aulas_periodo;
    END IF;
END $$;
