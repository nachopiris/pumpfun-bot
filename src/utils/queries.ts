import { db } from "../db.js";

export const insertToken = db.prepare(
  "INSERT INTO tokens (mint, market_activity, buy_quote) VALUES (?, ?, ?)"
);

export const insertSellQuote = db.prepare(
  "INSERT INTO sell_quotes (mint, quote_info) VALUES (?, ?)"
);
