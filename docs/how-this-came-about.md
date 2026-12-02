# How Local Plate WiFi came about

This note is the story of the system, not the install steps. Those are in the README.

## The place

Local Plate is a restaurant. Guests sit down, take out a phone, and expect Wi-Fi. The internet arrives over Starlink. Starlink only brings the connection to the building. It does not decide who may use it, for how long, or whether they have paid.

A shared Wi-Fi password does not solve that. Once the password is known, it is passed around. It cannot expire after an hour. It cannot tell the desk who is online, and it cannot be sold as a one-hour pass or a day pass.

## What I needed

I needed a small desk for selling time on the restaurant network.

A guest should join the network named Local Plate WiFi, ask the attendant for a token, and type that code. The attendant should set the prices, print tokens, take cash or check a mobile payment, and see who is still connected. Guests should not need an account.

I started from that job, not from a router manual. The working name at the beginning was WiFiHub. Once the install was clearly for this restaurant, the name became Local Plate WiFi, and printed codes use the letters LP.

## The rule that matters

Time starts when a token is first used, not when it is printed or sold.

A card can sit on the desk all afternoon. The guest’s hour begins at the moment the code is accepted. If the phone disconnects or the page is closed, the clock keeps going. Using the same code again does not grant a new hour. When the time is up, that code is finished.

That rule is the whole point of selling time. If the clock started at the till, a guest who buys a token and sits down twenty minutes later would already have lost those minutes.

## How a visit works

1. The guest joins Local Plate WiFi. There is no Wi-Fi password. The internet stays closed until a token is accepted.
2. The guest tells the attendant which pass they want. The starting passes are Quick Connect, one hour at $0.50, and Daily Connect, a day at $1.50. The attendant can change those prices, speeds, and device limits.
3. The attendant records the sale. Cash is recorded at the desk. A mobile payment is recorded only after the attendant has checked it. A token with an unpaid sale cannot be started.
4. The guest types the code. The page says, in plain language, if the code is missing, already used, expired, disabled, or not paid.
5. The guest sees the time left. The same phone can reconnect on the same code. A second phone is refused when the pass allows only one device.

The price is copied onto the token at the moment it is created. Changing the price later does not rewrite tokens already printed or sales already made. Money is stored in cents. Times are stored in UTC and shown in Harare time.

## What the desk is for

The attendant desk is separate from the guest page. The first person to open it must enter the setup code `@2026localplate` and then choose a password. There is no default password, and the desk does not create an owner for whoever arrives first on the internet.

From the desk the attendant can:

- change a pass
- generate tokens, print them, or download them
- record a sale, and refuse to sell the same token twice
- see who is connected, disconnect a device, or end a token early
- read the day’s takings

Tokens are created at the desk. The system does not ship with free sample codes on the guest page.

## Why the router is a later step

The restaurant’s internet is Starlink. Access control belongs on a hotspot router, the kind of MikroTik that speaks RADIUS. The router should be told how long is left, how fast the pass is, and how many devices may share it. Those values are already calculated here: the time left until expiry, a rate such as `1M/3M` for 1 Mbps up and 3 Mbps down, and a device limit.

Until that router is connected, the app keeps the session itself and can simulate the grant. When the router is connected, the app must not pretend the router said yes if the router did not. A failed grant does not start the clock.

## What this is for now

This is the trial desk for Local Plate. Guests buy time from the person at the desk. The clock starts when they use the token. The router can be attached later without changing that rule.
