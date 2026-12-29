# Xaman sends a notice when someone signs

Decided on December 27, 2026: Xaman sends a notice when a signature is ready, instead of the site asking it nonstop.

## 1. Why

While someone was signing with the page in view, the server asked Xaman 12 times per minute or more. Xaman slows down whoever asks too much. What its documentation says (read on December 27, 2026):

| What | How much |
| --- | --- |
| Calls from one app, on average | From 60 to 200 per minute, depending on the load of its platform |
| New signature requests | About 30 per minute |
| Who can ask for a higher limit | Only those who do **not** ask nonstop how their signatures are going |

## 2. The ways of finding out, and the one chosen

| Way | What it has | What it is used for |
| --- | --- | --- |
| **Notice to the server** (webhook) | Xaman calls an address of ours when someone signs or declines. It retries up to 5 times: after 10 seconds, after one minute, and twice after 10 minutes. It is signed with our secret | The main one. It holds even if the person closes the page, and it needs nothing open |
| **Live connection** (WebSocket), one per request | Instant, but it is lost if the page sleeps. Its documentation does not say how many it allows at the same time | The one that each person's browser already opens. It serves as a hint to look sooner |
| Live connection from our server | One would have to be kept open for each person, and they all drop when we publish | Not used |
| **Asking** | It uses up the limit | Only as a fallback |

## 3. How it works

1. The page keeps asking **our** server every 5 seconds. The server answers from memory (`indexer/voteranking_indexer/xaman_watch.py`).
2. The server looks at the request in Xaman only if:
   - a notice arrived (`POST /xaman/notice`);
   - the page saw something move: Xaman's live message, or the person has just come back (`moved`). Up to 12 times per request, because that is something a browser says;
   - it is the fallback's turn: every 30 seconds, and nothing if 30 calls were already made in the last minute. A request that has gone 2 minutes without being looked at is always looked at.
3. It applies to signing in, voting, moving the vote, the Boost, Support, the Piece Draw entry and the fingerprint of a list: they all go through there.
4. Whoever votes and signs in with one signature and does not return to the page: the notice says which request made that payment, so that one is looked at and not ten.

**If the notices do not arrive**, the server notices it and goes back to asking every few seconds, as before. This happens at startup, until the first one arrives, and if a signature is known and its notice does not show up within a minute and a half.

**If Xaman says that there are already too many calls**, the server stops looking as a fallback for 20 seconds. Requesting signatures and looking at them are kept apart: whoever already signed does not wait for whoever is starting.

## 4. A notice never decides anything

The notice only makes the server look sooner. What happened to the signature is stated by the request, read from Xaman with the secret. And a vote counts when the reader sees it on the network and with an account, as always.

| What can happen | What is done |
| --- | --- |
| It is fake | Without the correct signature, the server answers 401 and notes nothing. The signature is HMAC-SHA1 of the time and the body, with the "API Secret" |
| It is repeated, or someone replays one they saw | If it is already known that it was signed, it is not looked at again. That is why old ones do not need to be rejected |
| It says that it was signed and that is not true | It is looked at up to 3 times, and the request has the last word |
| It arrives late, or before the answer to requesting it | It is combined with what is known. An old one does not undo a signature |
| It is lost | The live message, returning to the page and the fallback make up for it |
| It is huge | More than 32 KB is rejected without reading it whole |
| The server restarts | The first question about each request looks at it again |

**Nobody sees another person's signature.** The answer to the notice only says whether it was accepted. A request is shown only to whoever requested it: with their session, or with the number that stayed in their browser ([CUENTA.md](CUENTA.md), section 2). `/health` says whether the notices arrive, and nothing about who signs.

Only the bare minimum of each request stays in memory, for 20 minutes: how it is going, the wallet that signed and its payment. It is not written to the database or to the log.

## 5. How many people it holds

Simulated with the reader's real code and a fake Xaman (`herramientas/firmas/simula.py`), without touching Xaman or the site. For 10 minutes there is always that number of people signing; they take from 15 seconds to 2 minutes, and half of them use a phone.

| | Before | Now |
| --- | --- | --- |
| Calls to Xaman per vote, with 4 people signing | 7.5 | 2.6 |
| With 25 people signing | From 7 to 10 | 2.2: requesting it and looking at it once |
| From how many people requesting a vote fails, if Xaman allows 60 per minute | 8 | 25 |
| From how many, if it allows 200 | 50 (25 if the cap of 30 new requests counts) | 100 (25 if the cap of 30 new requests counts) |
| With 50 people signing and the cap of 30 new requests: how long 95% of them take to find out | 16 seconds | 2 seconds |

**The cap that remains is Xaman's: about 30 new requests per minute**, about 25 people signing at the same time. A notice does not change it. When it is exceeded nobody loses a vote: whoever is only about to request one is told to try again in a moment. To raise it, Xaman's support has to be asked, and now their condition is met.

The server is not the limit: with 200 people signing in at the same time, on a single test processor, it answered almost everything in less than 0.2 seconds and with no failures. The published one is smaller and was not measured.

## 6. Switching it on (steps for whoever administers the project)

There are no new secrets or variables: it uses `VR_XAMAN_API_SECRET`, which is already on the server.

1. **After** this change is published, go to the Xaman console, https://apps.xaman.dev, and open the app `voteRanking`.
2. In the app's settings, find the field for the notice address (**webhook**) and paste the reader's public address followed by `/xaman/notice`.
3. Save. Do not change anything else.

**Checking that it is set up correctly:** connect or vote once with Xaman, and open the reader's public address followed by `/health`. At the end, `signature_notices` says:

| It says | It means |
| --- | --- |
| `working` | The notices arrive |
| `not_seen` | None has arrived since the server started. This is normal right after publishing and before the first signature |
| `missing` | Something was signed and its notice did not arrive: check the address |

If the reader's log shows "Llegó un aviso que no está firmado con el secreto de Xaman", the address is correct and what does not match is the signature: report it, because a real notice has to be looked at.

**Until you do it, everything keeps working as before**, and with fewer calls because of the caps in section 3: in the simulation it held 16 people signing at the same time. What is missing without the address is finding out soon when a page loses the live message: the worst wait went from 5 to 14 seconds with 16 people, and from 5 to about 90 with 25. To switch it off, delete the address in the console.

## 7. What is still to be seen with the real Xaman

- That the signature of the notice is as in their example. Their code removes only the first hyphen from the secret, and that may be an oversight, so it is also accepted with none.
- That it accepts saving the address: if on saving it sends an unsigned test, it will receive a 401.
- How long a notice takes, and whether it already carries what the network answered.
- What the field is called in the console: its documentation does not say.
- An expired request can be signed if it was already open in Xaman (the time limit is for opening it). The vote counts all the same when the reader sees it. But the page already considered it closed and may have requested another one: with a Boost that would be two payments. This predates this change; it still has to be checked and decided.

## Sources (consulted on December 27, 2026)

- Notices: https://docs.xaman.dev/concepts/payloads-sign-requests/status-updates/webhooks
- How they are verified: https://docs.xaman.dev/concepts/payloads-sign-requests/status-updates/webhooks/signature-verification
- Live connection: https://docs.xaman.dev/concepts/payloads-sign-requests/status-updates/websocket
- Asking: https://docs.xaman.dev/concepts/payloads-sign-requests/status-updates/api-call-polling
- Limits: https://docs.xaman.dev/concepts/limitations/rate-limits
