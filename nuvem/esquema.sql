-- Banco D1 do celular. Uma família só: `atual` tem no máximo uma linha.
CREATE TABLE IF NOT EXISTS atual (id INTEGER PRIMARY KEY CHECK (id = 1), serie TEXT NOT NULL, versao INTEGER NOT NULL, corpo TEXT NOT NULL, resumo TEXT NOT NULL, quando INTEGER NOT NULL);
-- cópias para voltar atrás: uma por dia, mais uma a cada troca de aparelho ou volta
CREATE TABLE IF NOT EXISTS copias (id INTEGER PRIMARY KEY AUTOINCREMENT, motivo TEXT NOT NULL, corpo TEXT NOT NULL, resumo TEXT NOT NULL, quando INTEGER NOT NULL);
-- do passe de cada aparelho só fica o resumo SHA-256
CREATE TABLE IF NOT EXISTS aparelhos (passe TEXT PRIMARY KEY, quando INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS tentativas (id INTEGER PRIMARY KEY AUTOINCREMENT, quando INTEGER NOT NULL);
-- fotos e falas; o conteúdo fica no KV. `solto`: desde quando nenhum aparelho usa
CREATE TABLE IF NOT EXISTS arquivos (hash TEXT PRIMARY KEY, bytes INTEGER NOT NULL, quando INTEGER NOT NULL, solto INTEGER);
