import Database from "better-sqlite3";
import path from "path";

const db = new Database(path.join(__dirname, "../../quotes.db"));

db.exec(`
  CREATE TABLE IF NOT EXISTS QuoteRequest (
    id TEXT PRIMARY KEY,
    customer TEXT NOT NULL,
    project TEXT NOT NULL,
    status TEXT DEFAULT 'New',
    estimated_value REAL NOT NULL,
    created_date TEXT DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS AnalysisResult (
    quote_id TEXT PRIMARY KEY,
    risk TEXT,
    confidence REAL,
    missing_items TEXT,
    analyzed_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (quote_id) REFERENCES QuoteRequest(id)
  );
`);

export default db;
