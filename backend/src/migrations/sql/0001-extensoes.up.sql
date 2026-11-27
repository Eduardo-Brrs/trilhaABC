-- ---------------------------------------------------------------------
-- 0001: extensões e funções (Spec 0002, "Extensões e funções")
-- ---------------------------------------------------------------------

-- Comparar textos sem diferenciar acentos (alternativas e listas).
CREATE EXTENSION IF NOT EXISTS unaccent;

-- Gerar o hash bcrypt da senha provisória no seed.
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- O PostgreSQL só aceita funções IMMUTABLE em índices, e unaccent() é
-- STABLE. Esta função chama a unaccent com o dicionário e o schema
-- qualificados, para o índice não depender do search_path.
CREATE FUNCTION f_unaccent(text)
RETURNS text
LANGUAGE sql
IMMUTABLE
PARALLEL SAFE
STRICT
AS $$
  SELECT public.unaccent('public.unaccent'::regdictionary, $1)
$$;
