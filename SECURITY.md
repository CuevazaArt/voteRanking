# Security

voteRanking is an experimental prototype that today runs only on the **XRPL Testnet**: it moves no real money. Even so, if you find a security flaw we want to know before it becomes public.

## How to report a flaw

1. Open this repository's **Security** tab and press **Report a vulnerability**. The report reaches the project's maintainer privately.
2. Tell us what you found, how to reproduce it and what someone could do with it.

Please **don't open a public issue or pull request with the details**: everyone would see them before we could fix it. If the button isn't there, open an issue that only says you want to report a security flaw, with no details, and we'll get in touch.

## What we care about

- Ways to sign in to the forum as another wallet, or to act as a moderator or admin without being one.
- Ways to change votes, rankings or a round's fingerprint.
- Code or HTML that runs in someone else's browser (XSS) and the like.
- Secrets or personal data exposed in the repository, its history or the public services.

## What to expect

This is a small, early-stage project: we answer as soon as we can, with no guaranteed timelines and no rewards for now. We credit the reporter, if they want.

## For developers

- Secrets live outside the repository, in a secrets manager. None is ever committed here.
- `.env` files and keys are never committed; the root `.gitignore` blocks them.
- Changes come in through pull requests, with the automated tests green.
