const Database = require("better-sqlite3")
const path = require("path")
const fs = require("fs")

const dataDir = path.resolve("data");
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir);

const dbFile = path.join(dataDir, "pumpfun.db");

const db = new Database(dbFile);

db.exec(`
    CREATE TABLE IF NOT EXISTS tokens (
      mint TEXT PRIMARY KEY,
      market_activity TEXT,
      buy_quote TEXT,
      sell_quote TEXT,
      created_at INTEGER DEFAULT (strftime('%s','now'))
    )
  `);

module.exports = { db }
