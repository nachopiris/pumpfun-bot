import { Worker, Queue } from "bullmq";
import { logger } from "./utils/logger.js";
import { fetchWithRetry } from "./utils/fetch.js";
import { insertToken, insertSellQuote } from "./utils/queries.js";
import { getAccount, getAssociatedTokenAddress } from "@solana/spl-token";
import { buy } from "./swap.js";
import { PublicKey } from "@solana/web3.js";
import { keypair, rpcConnection } from "./utils/onchain.js";

const connection = { host: "localhost", port: 6379 };

const sellsQueue = new Queue("sell-token", { connection });

export function startAnalyzer() {
  new Worker(
    "token-analysis",
    async (job) => {
      const mint = job.name;

      let totalMarketOps: any[] = [];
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
          marketActivity.buy_vol > 1.8 * marketActivity.sell_vol
        ) {
          logger.info(
            `✅ Token ${mint} met buy requeriments, detected at ${new Date(
              job.data.date
            ).toString()}`
          );

          const quoteInfo = await fetchWithRetry(
            `https://lite-api.jup.ag/swap/v1/quote?slippageBps=5000&swapMode=ExactIn&inputMint=So11111111111111111111111111111111111111112&outputMint=${mint}&amount=20000000`
          );

          if (!quoteInfo || Object.keys(quoteInfo).length === 0) {
            throw new Error("Empty quote info");
          }

          const txId = await buy(mint, "20000000");

          logger.info(`✅ Token ${mint} purchased: ${txId}`);

          sellsQueue.add(mint, {}, { delay: 360000 });

          insertToken.run(
            mint,
            JSON.stringify(marketActivity),
            JSON.stringify(quoteInfo)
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
    "price-tracker",
    async (job) => {
      const mint = job.name;

      const associatedTokenAddress = await getAssociatedTokenAddress(
        new PublicKey(mint),
        keypair.publicKey
      );

      const tokenAccount = await getAccount(
        rpcConnection,
        associatedTokenAddress
      );

      try {
        const quoteInfo = await fetchWithRetry(
          `https://lite-api.jup.ag/swap/v1/quote?slippageBps=5000&swapMode=ExactIn&outputMint=So11111111111111111111111111111111111111112&inputMint=${mint}&amount=${tokenAccount.amount}`
        );

        if (!quoteInfo || Object.keys(quoteInfo).length === 0) {
          throw new Error("Empty quote info");
        }

        insertSellQuote.run(mint, JSON.stringify(quoteInfo));
      } catch (err) {
        logger.error(`❌ Error tracking ${mint} sell price:`, err);
      }
    },
    {
      connection,
      concurrency: 3,
    }
  );
}
