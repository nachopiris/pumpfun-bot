import Database from "better-sqlite3";
import path from "path";
import fs from "fs";

const dataDir = path.resolve("data");
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir);

const dbFile = path.join(dataDir, "pumpfun.db");

export const db = new Database(dbFile);

db.exec("PRAGMA foreign_keys = ON;");

db.exec(`
    CREATE TABLE IF NOT EXISTS tokens (
      mint TEXT PRIMARY KEY,
      market_activity TEXT,
      buy_quote TEXT,
      created_at INTEGER DEFAULT (strftime('%s','now'))
    )
  `);

db.exec(`
    CREATE TABLE IF NOT EXISTS sell_quotes (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     mint TEXT,
     quote_info TEXT,
     created_at INTEGER DEFAULT (strftime('%s','now')),
     FOREIGN KEY (mint) REFERENCES tokens(mint) ON DELETE CASCADE
    )
  `);
