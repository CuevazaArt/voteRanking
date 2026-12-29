# Which blockchain suits voteRanking?

> **Decision made: XRPL.** On December 13, 2026 it was decided to launch only on XRPL, with the core ready for several chains ([MULTICADENA.md](MULTICADENA.md)). This study is the analysis done before that decision and is kept as it was; its recommendation was to stay on XRPL.

> A comparison for deciding. **Nothing is changed in the code:** the prototype stays on the XRPL Testnet until the founder chooses. Data reviewed on December 13, 2026.

It is measured against the project's priorities (see `DISENO.md`, section 1 bis): first accessibility and the voting experience, then cost per vote, ease of creating the wallet, protection against multiple wallets, and integration and outreach.

## Options

### A. XRPL (what there is today)

- **Voting:** a payment with a memo, without smart contracts. It already works in the code.
- **Cost per vote:** the network fee is a tiny fraction of an XRP.
- **Creating the wallet:** an app has to be installed (Xaman or another) and the recovery key has to be saved. To activate the account a **reserve of 1 XRP** is locked (plus 0.2 XRP for each object the account holds).
- **Multiple wallets:** that reserve makes it more expensive to create many wallets, which is exactly the counterweight the founder chose.
- **Ecosystem:** it meets the original goal of promoting XRPL. A smaller community than Ethereum's.

### B. Ethereum (Mainnet)

- **Cost per vote:** variable and, at times of heavy use, high for small and frequent votes.
- **Creating the wallet:** MetaMask or similar; the same recovery-key friction.
- **Ecosystem:** the largest, but the cost clashes with "voting easily and cheaply". It does not fit the prototype.

### C. Base (an Ethereum layer 2 network)

- **Cost per vote:** very low; Base's documentation gives as an example about 0.002 dollars of execution for a large transaction, plus a small data fee.
- **Creating the wallet:** the best of all. *Smart wallets* are created with a **passkey** (fingerprint or Face ID), **without a recovery phrase** and without installing anything.
- **A real free vote:** the app can **pay the fee for the user** (paymaster), so the first vote is truly free.
- **Multiple wallets:** without a reserve, creating wallets is almost free; another brake would have to be found (for example, weight earned by the fan, or verification).
- **Cost of switching:** it requires smart contracts in Solidity and redoing the reader; the goal of promoting XRPL is abandoned.

### D. XRPL EVM Sidechain

- An Ethereum-compatible network, connected to XRPL, that **uses XRP to pay fees**; it has been on Mainnet since 2025.
- It allows smart contracts in Solidity without leaving the XRP ecosystem.
- Ecosystem and usage are still small; the wallets are MetaMask-style, with the same friction.

## Summary

| Criterion | XRPL | Ethereum | Base | XRPL EVM |
|---|---|---|---|---|
| Voting and wallet experience | Medium (app + reserve) | Low | **High** (passkey, sponsored vote) | Medium |
| Cost per vote | **Minimal** | High and variable | Very low | Low |
| Brake on multiple wallets | **Reserve of 1 XRP** | Fees | Weak | Weak |
| Promotes the XRPL ecosystem | **Yes** | No | No | Yes |
| Code change | None | Large | Large | Large |

## Recommendation

**Stay on XRPL for the prototype.** It is the only option that meets the goal of promoting XRPL, it keeps the brake on multiple wallets that was chosen, and it does not force anything to be redone. The wallet friction can be lowered with a creation guide and with the free vote clearly visible.

If, with real users, creating the wallet turns out to be the big barrier, **Base** is the strongest alternative for accessibility, in exchange for leaving XRPL and finding another brake on multiple wallets. The **XRPL EVM Sidechain** is useful if smart contracts are needed later without leaving the XRP ecosystem.

## Sources

- XRPL reserves: https://xrpl.org/docs/concepts/accounts/reserves
- Base fees: https://docs.base.org/chain/fees
- Coinbase smart wallet: https://help.coinbase.com/en/wallet/getting-started/smart-wallet
- XRPL EVM Sidechain on Mainnet: https://ripple.com/insights/xrpl-evm-sidechain-mainnet-is-live/
