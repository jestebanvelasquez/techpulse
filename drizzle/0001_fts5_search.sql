-- FTS5 virtual table for full-text search on articles
-- Syncs with the articles table via triggers (external content table)

CREATE VIRTUAL TABLE IF NOT EXISTS articles_fts USING fts5(
    id UNINDEXED,
    title,
    raw_content,
    content='articles',
    content_rowid='rowid'
);

-- Trigger: keep FTS in sync on INSERT
CREATE TRIGGER IF NOT EXISTS articles_fts_ai AFTER INSERT ON articles BEGIN
    INSERT INTO articles_fts(rowid, id, title, raw_content)
    VALUES (new.rowid, new.id, new.title, new.raw_content);
END;

-- Trigger: keep FTS in sync on DELETE
CREATE TRIGGER IF NOT EXISTS articles_fts_ad AFTER DELETE ON articles BEGIN
    INSERT INTO articles_fts(articles_fts, rowid, id, title, raw_content)
    VALUES('delete', old.rowid, old.id, old.title, old.raw_content);
END;

-- Trigger: keep FTS in sync on UPDATE
CREATE TRIGGER IF NOT EXISTS articles_fts_au AFTER UPDATE ON articles BEGIN
    INSERT INTO articles_fts(articles_fts, rowid, id, title, raw_content)
    VALUES('delete', old.rowid, old.id, old.title, old.raw_content);
    INSERT INTO articles_fts(rowid, id, title, raw_content)
    VALUES (new.rowid, new.id, new.title, new.raw_content);
END;

-- (Optional) rebuild FTS index from existing data
-- Run this manually after migration: INSERT INTO articles_fts(articles_fts) VALUES('rebuild');
