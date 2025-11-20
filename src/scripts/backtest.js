const { db } = require("../db");

const now = Date.now();

let fromDate = 0;
let toDate = now;

if (toDate > now - 420000) {
  toDate -= toDate - (now - 420000);
}

const tokens = db
  .prepare(`
    SELECT mint, market_activity, buy_quote, sell_quote, created_at
    FROM tokens
    WHERE created_at BETWEEN ? AND ?
    ORDER BY created_at ASC
  `)
  .all(fromDate / 1000, toDate / 1000);

const parsedTokens = tokens.map((t) => {
  const buyQuote = JSON.parse(t.buy_quote)
  const sellQuote = t.sell_quote === "null" ? { outAmount: "0" } : JSON.parse(t.sell_quote)

  return {
    ...t,
    market_activity: JSON.parse(t.market_activity),
    result: Number(sellQuote.outAmount) - Number(buyQuote.inAmount)
  }
});

const earnings = parsedTokens.reduce(
  (acc, curr) => {
    return acc + curr.result;
  },
  0
);

console.log(
  `\nfrom ${new Date(
    fromDate === 0 ? parsedTokens[0].created_at * 1000 : fromDate
  ).toString()} to ${new Date(toDate).toString()} ${parsedTokens.length
  } tokens met buy requeriments\n`
);

console.log(earnings);
