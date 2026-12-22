# Cloudflare Wrapped

Where did your Workers run? Which one handled the most calls? What was your busiest day?

Cloudflare Wrapped turns your account activity into an animated terminal recap. It uses your existing [Cloudflare CLI](https://blog.cloudflare.com/cloudflare-cf-cli-launch/) session for read-only queries.

![Global Reach with a dithered globe and the five busiest Cloudflare data centers ranked by estimated Worker invocations](assets/global-reach.png)

*Every preview uses mock data from `--demo`. No live account data is shown.*

## Quick start

With Node.js 22 or newer and the Cloudflare CLI (`cf`) 1.3 or newer signed in, run this from any directory.

```sh
npx cf-wrapped
```

Traffic data is missing on older `cf` versions. Update with `npm install -g cf@latest`.

To preview the recap without a Cloudflare account, use the built-in demo. It uses fictional data and makes no Cloudflare API calls.

```sh
npx cf-wrapped --demo
```

## A sample recap

In the demo, 48 Workers handled **1,033,776 estimated invocations** across 10 data centers. Singapore led with 24% of calls. The busiest Worker, `midnight-api`, handled 475,536 calls.

The Mix shows how the demo account’s 94 resources break down across Workers, D1, KV, and R2.

![The Mix showing 48 Workers, 14 D1 databases, 23 KV namespaces, and 9 R2 buckets](assets/the-mix.png)

<details>
<summary>Watch an accelerated demo</summary>

![Animated terminal recap with charts, a globe, and a resource breakdown](assets/demo.gif)

</details>

## Options and controls

Use a truecolor terminal with a Unicode font. The minimum size is 64 × 20. Try 148 × 46 for the full illustrations.

| Command | What it does |
| --- | --- |
| `npx cf-wrapped --profile work` | Uses your existing `work` profile |
| `npx cf-wrapped --manual` | Waits for you to advance each slide |
| `npx cf-wrapped --plain` | Prints a text recap and lists unavailable data sources |

Redirected output, `TERM=dumb`, and `NO_COLOR` also select text mode.

| Key | Action |
| --- | --- |
| ← / → | Previous or next slide |
| Space | Pause or resume automatic advancement |
| `s` | Jump to the share grid |
| `r` | Replay from the beginning |
| `q` | Quit |

## Share your recap

Press **s** to jump to the last slide, or let the story finish. The grid stays still and hides the controls, account identifiers, and Worker names. It still shows your traffic, resource counts, and leading data center. Review these before sharing.

![Share grid with fictional data](assets/share-demo.png)

## How to read the numbers

The recap combines three time frames. Traffic covers the last 30 complete UTC days. Cloudflare retention limits can differ between HTTP and Worker analytics. Worker creation dates cover this year to date, and inventory reflects what exists now.

- Domains count zones visible to the selected account, including inactive zones. The grid shows current Workers, while the creation chart covers only current Workers created this year.
- HTTP requests and data sent are estimates from `events.httpRequests` for client requests (`requestSource = 'eyeball'`). We weight counts and `edgeResponseBytes` by the sample interval. Data sent uses decimal units and covers HTTP responses to visitors. Internal requests and other product egress are excluded. The grid reports HTTP and Worker coverage separately because their available days can differ.
- The CLI runs three additional read-only Analytics SQL queries on `events.workersInvocations`, summing `sampleInterval` by date, data center, and script. These estimates cover Worker invocations, including non-HTTP triggers. A dot marks a day without a returned row. Rankings include up to 1,000 groups per query.
- The globe shows processing locations. It highlights up to 35 leading locations with known coordinates. It cannot tell you where visitors live.
- Build season counts current Workers by their creation month this UTC year. Deleted Workers and redeployments are outside that count.
- The mix counts current Workers, D1 databases, KV namespaces and R2 buckets in the default jurisdiction. Sources that fail or hit inventory limits are omitted. Use `--plain` to see which reads failed.
- The closing nickname is a playful local rule based on reach, creation count, product mix or a single active Worker.

If a profile has multiple accounts and none is selected, use the arrow keys and Enter to choose one before the replay. For plain or piped output, run `cf auth whoami` to find the ID, then use `npx cf-wrapped --account <ID>`. Add `--profile work` to both commands for a named profile. The flag overrides `CLOUDFLARE_ACCOUNT_ID` for this recap only. Otherwise the app uses the account selected by `cf` or the sole account returned by `cf auth whoami`.

The app passes the profile to `cf`. It stores no account results on disk. The CLI manages its own authentication and cache. Live output includes Worker names. Use `--demo` for offline recordings with fictional data.

## Development

```sh
git clone https://github.com/fayazara/cf-wrapped.git
cd cf-wrapped
node cli.js --demo
```

Run `npm test` for offline checks. To regenerate the bundled map and city lookup, run `npm ci` and then `npm run atlas`. This uses [world-atlas](https://github.com/topojson/world-atlas) land geometry derived from [Natural Earth](https://www.naturalearthdata.com/) and [Cloudflare location data](https://speed.cloudflare.com/locations).

The center card renders a dithered interpretation of the cloud mark in [Cloudflare’s site icon](https://www.cloudflare.com/favicon.ico).
