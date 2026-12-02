# Local Plate WiFi

Local Plate WiFi is the token desk for the hotspot at Local Plate. A customer joins the network, asks the attendant for a token, and enters the code. The clock starts at that moment and keeps running if the phone disconnects. The attendant changes prices, prints tokens, records cash or a checked mobile payment, and sees who is online.

How this came about is written in [docs/how-this-came-about.md](docs/how-this-came-about.md). The languages, tools, and skills are in [docs/how-i-created-local-plate-wifi.pdf](docs/how-i-created-local-plate-wifi.pdf).

Starlink is only the upstream link. A hotspot router is what should open and close access. This trial grants sessions inside the app and stores the MikroTik values a RADIUS Access-Accept would send: `Session-Timeout`, `Mikrotik-Rate-Limit`, and `Simultaneous-Use`. Set `WIFIHUB_HOTSPOT=radius` when a router is connected. Until then the app refuses to pretend a real router said yes, unless it is left on the simulated hotspot (the default).

## Run it

```bash
npm install
npm run dev
```

The dev server listens on port **3847**.

```bash
npm test
npm run lint
npm run build
```

With no `DATABASE_URL`, data stays in memory and starts empty of tokens when the server restarts. A published copy uses its own Postgres database. Packages are seeded. Tokens are not.

## Try the portal

Open the home page, pick a pass, and enter a token the attendant printed. The session page shows the time left. Enter the same code again and the clock does not restart.

## Open the desk

Set `DESK_SETUP_SECRET` to a private code of at least 8 characters before anyone can create the owner. The first visit to **Attendant** asks for that code and then a password. There is no default password. After that, the desk can:

- edit package price, speed, and device limit
- generate up to 100 random tokens, print them, or export CSV
- record a sale (a token cannot be sold twice)
- see connected devices, disconnect one, or end a token early
- read today's sales in Harare time

## Customer API

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/packages` | Active packages and prices |
| `POST` | `/api/vouchers/redeem` | Body `{ "code": "LP-XXXX-XXXX" }` |
| `GET` | `/api/sessions/me` | The session cookie for this browser |

Redeem errors are sentences, not status-code names: token not found, already used, expired, disabled, too many devices, payment not confirmed, hotspot did not grant access.

## Hotspot boundary

`src/lib/hotspot.ts` turns a package into router attributes. Upload is MikroTik rx, download is tx, so 3 Mbps down and 1 Mbps up becomes `1M/3M`. Session timeout is the seconds left until the server expiry, not a new hour. The customer interface never receives router credentials.

## Money and time

Prices are stored in cents and copied onto the token when it is created. A later price change does not rewrite old tokens or sales. Times are stored in UTC and shown in Africa/Harare.
