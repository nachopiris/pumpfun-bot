const { Transaction, sendAndConfirmTransaction, PublicKey } = require("@solana/web3.js");
const { keypair, rpcConnection } = require("../utils/onchain");
const { createCloseAccountInstruction } = require("@solana/spl-token");

(async () => {
  console.log(`🔑 Wallet: ${keypair.publicKey.toBase58()}`);

  const tokenAccounts = await rpcConnection.getParsedTokenAccountsByOwner(keypair.publicKey, {
    programId: new PublicKey("TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA")
  });

  console.log(`🔍 Encontradas ${tokenAccounts.value.length} cuentas de tokens`);

  let emptyAccounts = [];

  for (const { pubkey, account } of tokenAccounts.value) {
    const data = account.data.parsed.info;
    const amount = Number(data.tokenAmount.amount);
    if (amount === 0) {
      emptyAccounts.push(pubkey);
    }
  }

  console.log(`🧹 ${emptyAccounts.length} cuentas vacías encontradas`);

  for (const ata of emptyAccounts) {
    const tx = new Transaction().add(
      createCloseAccountInstruction(
        new PublicKey(ata),
        keypair.publicKey,
        keypair.publicKey
      )
    );

    const txId = await sendAndConfirmTransaction(rpcConnection, tx, [keypair]);
    console.log(`✅ Cerrada ${ata.toBase58()} → tx: ${txId}`);
  }

  console.log("🎉 Listo. Todas las cuentas vacías fueron cerradas.");
})();