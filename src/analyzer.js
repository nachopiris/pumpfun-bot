const { Worker, Queue } = require("bullmq")
const { logger } = require("./utils/logger.js")
const { fetchWithRetry } = require("./utils/fetch.js")
const { insertToken, updateToken } = require("./utils/queries.js")
const { getAccount, getAssociatedTokenAddress } = require("@solana/spl-token")
const { PublicKey } = require("@solana/web3.js")
const { buy, sell } = require("./swap.js")
const { keypair, rpcConnection } = require("./utils/onchain.js")

const connection = { host: "localhost", port: 6379 };

const sellsQueue = new Queue("sell-token", { connection });

function startAnalyzer() {
  new Worker(
    "token-analysis",
    async (job) => {
      const mint = job.name;

      let totalMarketOps = [];
      let cursor = 0;
      let hasMore = true;

      try {
        while (hasMore) {
          const marketOps = await fetchWithRetry(
            `https://swap-api.pump.fun/v2/coins/${mint}/trades?limit=100&cursor=${cursor}&minSolAmount=0`
          );

          if (!marketOps || Object.keys(marketOps).length === 0) {
            throw new Error("Empty trading info");
          }

          totalMarketOps = [...totalMarketOps, ...marketOps.trades];

          hasMore = marketOps.pagination.hasMore;
          cursor = marketOps.pagination.nextCursor;

          if (hasMore) {
            await new Promise((r) => setTimeout(r, 500));
          }
        }

        const marketActivity = totalMarketOps.reduce(
          (acc, tx) => {
            const amountUsd = parseFloat(tx.amountUsd);
            const isBuy = tx.type === "buy";
            const isSell = tx.type === "sell";

            acc.vol += amountUsd;

            acc.ops += 1;

            if (isBuy) {
              acc.buys += 1;
              acc.buy_vol += amountUsd;
              acc.unique_buyers.add(tx.userAddress);
            } else if (isSell) {
              acc.sells += 1;
              acc.sell_vol += amountUsd;
              acc.unique_sellers.add(tx.userAddress);
            }

            acc.unique_users.add(tx.userAddress);

            return acc;
          },
          {
            ops: 0,
            vol: 0,
            users: 0,
            buys: 0,
            sells: 0,
            buy_vol: 0,
            sell_vol: 0,
            buyers: 0,
            sellers: 0,
            market_cap: 0,
            last_trade_timestamp: 0,
            unique_users: new Set(),
            unique_buyers: new Set(),
            unique_sellers: new Set(),
          }
        );

        marketActivity.users = marketActivity.unique_users.size;
        marketActivity.buyers = marketActivity.unique_buyers.size;
        marketActivity.sellers = marketActivity.unique_sellers.size;

        delete marketActivity.unique_users;
        delete marketActivity.unique_buyers;
        delete marketActivity.unique_sellers;

        if (
          marketActivity.vol > 12000 &&
          marketActivity.buy_vol > 2 * marketActivity.sell_vol
        ) {
          logger.info(
            `✅ Token ${mint} met buy requeriments, detected at ${new Date(
              job.data.date
            ).toString()}`
          );

          const { txId, quoteResponse } = await buy(mint, 0.02);

          logger.info(`✅ Token ${mint} purchased: ${txId}`);

          sellsQueue.add(mint, {}, { delay: 360000 });

          insertToken.run(
            mint,
            JSON.stringify(marketActivity),
            JSON.stringify(quoteResponse)
          );
        }
      } catch (err) {
        logger.error(`❌ Error analyzing ${mint}:`, err);
      }
    },
    {
      connection,
      concurrency: 3,
    }
  );

  new Worker(
    "sell-token",
    async (job) => {
      const mint = job.name;

      try {
        const associatedTokenAddress = await getAssociatedTokenAddress(
          new PublicKey(mint),
          keypair.publicKey
        );

        const tokenAccount = await getAccount(
          rpcConnection,
          associatedTokenAddress
        );

        const { txId, quoteResponse } = await sell(mint, tokenAccount.amount.toString())
        logger.info(`✅ Token ${mint} sold: ${txId}`);

        updateToken.run(
          JSON.stringify(quoteResponse),
          mint
        );
      } catch (err) {
        logger.error(`❌ Error selling ${mint}:`, err);
      }
    },
    {
      connection,
      concurrency: 3,
    }
  );
}

module.exports = { startAnalyzer }