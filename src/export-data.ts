import fs from "fs";
import path from "path";
import { logger } from "./utils/logger.js";
import { fetchWithRetry } from "./utils/fetch.js";
import Database from "better-sqlite3";

const dataDir = path.resolve("data");
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir);

const dbFile = path.join(dataDir, "pumpfun-old.db");

export const db = new Database(dbFile);

// Carpeta donde se guardarán los JSON
const exportDir = path.resolve("exports");
const exportFile = path.join(exportDir, "tokens-1m-5.json");

// Crear la carpeta si no existe
if (!fs.existsSync(exportDir)) {
  fs.mkdirSync(exportDir, { recursive: true });
}

async function exportTokens() {
  // Selecciona los 5000 más antiguos
  const tokens: any[] = db
    .prepare(
      "SELECT mint, token_info, market_activity, created_at FROM tokens ORDER BY created_at ASC LIMIT 5000 OFFSET 25000"
    )
    .all();

  logger.info(`📦 Exporting ${tokens.length} tokens...`);

  let exportArray: any = [];

  let curr = 0;

  for (const token of tokens) {
    curr++;

    const parsedTokenInfo =
      typeof token.token_info === "string"
        ? JSON.parse(token.token_info)
        : token.token_info;
    const parsedMarketData =
      typeof token.market_activity === "string"
        ? JSON.parse(token.market_activity)
        : token.market_activity;

    await new Promise((r) => setTimeout(r, 1000));

    const lastTokenInfo = await fetchWithRetry(
      `https://frontend-api-v3.pump.fun/coins/${token.mint}`
    );

    if (!lastTokenInfo || Object.keys(lastTokenInfo).length === 0) {
      logger.error("Empty token info: ", token.mint);
      continue;
    }

    const finalTokenInfo = {
      mint: token.mint,
      creator: parsedTokenInfo.creator,
      has_twitter: typeof parsedTokenInfo.twitter === "string" ? true : false,
      has_telegram: typeof parsedTokenInfo.telegram === "string" ? true : false,
      has_website: typeof parsedTokenInfo.website === "string" ? true : false,
      created_timestamp: parsedTokenInfo.created_timestamp,
      reply_count: parsedTokenInfo.reply_count,
      had_livestream: parsedTokenInfo.is_currently_live,
      ath_market_cap: lastTokenInfo.ath_market_cap || 0,
      ath_market_cap_timestamp: lastTokenInfo.ath_market_cap_timestamp || 0,
      market_at_enter_time: parsedMarketData,
    };

    console.log(`${curr} / 5000`);

    exportArray = [...exportArray, finalTokenInfo];
  }

  // Guardar todo en un único JSON
  fs.writeFileSync(exportFile, JSON.stringify(exportArray, null, 2));
  logger.info(`✅ Exported ${exportArray.length} tokens to ${exportFile}`);
}

exportTokens();
