import fs from "fs";
import path from "path";
import Database from "better-sqlite3";

const now = Date.now();

let fromDate = 1761080400000;
let toDate = 1761141600000;

if (toDate > now - 1200000) {
  toDate -= toDate - (now - 1200000);
}

const dataDir = path.resolve("data");
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir);

const dbFile = path.join(dataDir, "pumpfun.db");

export const db = new Database(dbFile);

const tokens: any[] = db
  .prepare(
    `
  SELECT
    t.mint,
    t.market_activity,
    t.buy_quote,
    t.created_at,
    json_group_array(
  json_object(
    'quote_info', s.quote_info,
    'created_at', s.created_at
  )
) AS sell_quotes
  FROM tokens t
  LEFT JOIN sell_quotes s ON s.mint = t.mint
  WHERE t.created_at BETWEEN ? AND ?
    AND t.mint != ?
  GROUP BY t.mint
  ORDER BY t.created_at ASC
`
  )
  .all(fromDate / 1000, toDate / 1000, "7GeB8ZokjEotrTnpkfWCfULqk8XPFPAYyuYM39vupump");

const parsedTokens: any[] = tokens.map((t) => ({
  ...t,
  market_activity: JSON.parse(t.market_activity),
  buy_quote: JSON.parse(t.buy_quote),
  sell_quotes:
    t.sell_quotes === "[null]"
      ? new Array(10)
      : JSON.parse(t.sell_quotes).sort(
          (a: any, b: any) => a.created_at - b.created_at
        ),
}));

const results: any[] = [];

const tokensDisplay = []

for (const token of parsedTokens) {
  if (token.sell_quotes.length < 10) {
    const emptyArr = new Array(10 - token.sell_quotes.length);
    token.sell_quotes = [...token.sell_quotes, ...emptyArr];
  }
  const result = token.sell_quotes.map((q: any) => {
    const quote_info =
      typeof q?.quote_info === "string" ? JSON.parse(q.quote_info) : null;
    return Number(quote_info?.outAmount || 0) - Number("50000000");
  });

  delete token.sell_quotes
  token.result = result

  results.push(result);
  tokensDisplay.push(token)
}

const earnings = results.reduce(
  (acc: any, curr: any) => {
    let it = 0;
    for (const key in acc) {
      acc[key] += curr[it];
      it++;
    }
    return acc;
  },
  {
    "5m": 0,
    "6m": 0,
    "7m": 0,
    "8m": 0,
    "9m": 0,
    "10m": 0,
    "11m": 0,
    "12m": 0,
    "13m": 0,
    "14m": 0,
  }
);

console.log(
  `\nfrom ${new Date(
    fromDate === 0 ? parsedTokens[0].created_at * 1000 : fromDate
  ).toString()} to ${new Date(toDate).toString()} ${
    parsedTokens.length
  } tokens met buy requeriments\n`
);

let med = 0

for (const key in earnings) {
  med += earnings[key]
}

console.log(med / 10)

console.log(earnings);
