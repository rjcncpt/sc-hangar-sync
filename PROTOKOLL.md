# SC Hangar Sync – receiver protocol (version 1)

Any program on the user's computer can receive the hangar. The extension needs nothing else.

## Pairing code

`HANGAR1-<port>-<token>`

- `port`: 1–65535, no leading zero; the receiver listens on `127.0.0.1:<port>` only.
- `token`: 64 lower-case hex characters (32 random bytes). The user copies the code from the
  receiver into the extension popup. A new token makes the old code invalid.

## Request

```
POST http://127.0.0.1:<port>/hangar
Authorization: Bearer <token>
Content-Type: text/csv; charset=utf-8
```

Body: CSV (RFC 4180, every field quoted, CRLF), first row exactly:

```
Pledge ID,Pledge Date,Pledge Cost,Meltable,Giftable,Pledge Name,Pledge Content,Content Type
```

One row per content item of a pledge, pledge fields repeated. `Pledge Date` like `October 15, 2026`,
`Pledge Cost` like `1250.00 USD`, `Meltable`/`Giftable` `yes`/`no`, `Content Type` as RSI shows it
(`Ship`, `Insurance`, `Skin`, …; `Other` when RSI shows none).

The request always sends the whole hangar; the receiver replaces what it had.

## Answer

JSON:

| Status | Body | Meaning |
|---|---|---|
| 200 | `{"ok":true,"pledges":<n>}` | taken over |
| 400 | `{"ok":false,"fehler":"<key>"}` | CSV refused (also the answer to the probe below) |
| 401 | `{"ok":false,"fehler":"token"}` | wrong code |
| 403 | `{"ok":false,"fehler":"host"}` | `Host` is not `127.0.0.1:<port>` |
| 403 | `{"ok":false,"fehler":"origin"}` | `Origin` is a web page (only `chrome-extension://`, `moz-extension://` or none) |
| 413 | `{"ok":false,"fehler":"…"}` | body too large |
| 429 | `{"ok":false,"fehler":"gesperrt"}` | too many wrong codes, wait |
| 503 | `{"ok":false,"fehler":"…"}` | receiver cannot store right now |

**Probe** (“Test connection”): `POST` with an empty body. `400` means the code was accepted.

## Rules for a receiver

- Listen on `127.0.0.1` only, never on all interfaces. Off until the user turns it on.
- Check `Host` (`127.0.0.1:<port>`) against DNS rebinding; send no CORS headers.
- Refuse an `Origin` that is not an extension before checking the token: a web page can send a simple
  POST without preflight, and counted failures would let it lock the receiver.
- Compare the token in constant time; limit the body size; validate the CSV before storing.

---

© 2026 [rjcncpt](https://rjcncpt.de) · MIT License
