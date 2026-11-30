-- Migração: quantidade padrão de louvores por tipo de celebração
-- Cole no SQL Editor do Supabase (cwfeqngelvknvocvtcna) e clique em Run.

ALTER TABLE scale_types
  ADD COLUMN IF NOT EXISTS song_count integer NOT NULL DEFAULT 4
  CHECK (song_count BETWEEN 1 AND 10);

-- Ajuste os valores conforme o padrão desejado (exemplos):
-- UPDATE scale_types SET song_count = 4 WHERE upper(name) LIKE '%CELEBRA%';
-- UPDATE scale_types SET song_count = 3 WHERE upper(name) LIKE '%SEMEANDO%';
-- UPDATE scale_types SET song_count = 4 WHERE upper(name) LIKE '%ALIVE%';
