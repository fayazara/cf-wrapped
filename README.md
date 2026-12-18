# Cloudflare Wrapped

A terminal story about the Workers you built, where they ran, and what else you have on Cloudflare.

![Accelerated preview with fictional data](assets/demo.gif)

## Run locally

Use Node.js 22 or newer and a signed-in [Cloudflare cf CLI](https://blog.cloudflare.com/cloudflare-cf-cli-launch/). The included assets and Node built-ins are enough to run the app. For the animation, use a truecolor terminal with a Unicode font and at least 64 columns by 20 rows. Try 100 × 32.

```sh
npm start
node cli.js --demo
node cli.js --profile work --manual
node cli.js --plain
```

Use **←** and **→** to move, **Space** to pause or resume automatic advancement, **r** to replay, and **q** to quit. The last chapter stays open. Use `--manual` to present at your own pace. Redirected output, `TERM=dumb`, and `NO_COLOR` select text mode.

## Share your recap

Press **s** to jump to the last slide, or let the story finish. The grid stays still and hides the controls, account identifiers, and Worker names. It still shows your traffic, resource counts, and leading data center. Review these before sharing. Resize the terminal to around 144 × 42 for a wide screenshot. Use **←** to go back, **r** to replay, or **q** to exit.

![Share grid with fictional data](assets/share-demo.png)

## What counts

- Domains count zones visible to the selected account, including inactive zones. The grid shows current Workers, while the creation chart covers only current Workers created this year.
- HTTP requests and data sent are estimates from `events.httpRequests` for client requests (`requestSource = 'eyeball'`). We weight counts and `edgeResponseBytes` by the sample interval. Data sent uses decimal units and covers HTTP responses to visitors. Internal requests and other product egress are excluded. The grid reports HTTP and Worker coverage separately because their available days can differ.
- Traffic covers the previous 30 complete UTC days. The CLI runs three additional read-only Analytics SQL queries on `events.workersInvocations`, summing `sampleInterval` by date, data center, and script. These estimates cover Worker invocations, including non-HTTP triggers. A dot marks a day without a returned row. Rankings include up to 1,000 groups per query.
- The globe shows processing locations. It highlights up to 35 leading locations with known coordinates. It cannot tell you where visitors live.
- Build season counts current Workers by their creation month this UTC year. Deleted Workers and redeployments are outside that count.
- The mix counts current Workers, D1 databases, KV namespaces and R2 buckets in the default jurisdiction. Sources that fail or hit inventory limits are omitted. Use `--plain` to see which reads failed.
- The closing nickname is a playful local rule based on reach, creation count, product mix or a single active Worker.

The app passes the profile to `cf` and obtains the selected account ID from a dry run. It stores no account results on disk. The CLI manages its own authentication and cache. Live output includes Worker names. Use `--demo` for offline recordings with fictional data.

## Development

Run `npm test` for offline checks. To regenerate the bundled map and city lookup, run `npm ci` and then `npm run atlas`. This uses [world-atlas](https://github.com/topojson/world-atlas) land geometry derived from [Natural Earth](https://www.naturalearthdata.com/) and [Cloudflare location data](https://speed.cloudflare.com/locations).

The center card renders a dithered interpretation of the cloud mark in [Cloudflare’s site icon](https://www.cloudflare.com/favicon.ico).
