# Website design system

The site has one job: show an answer and let a person check it. Everything visible serves that.

## Identity

- **The mark is the message.** The logo is two diamonds, one per source. The same shape reports agreement: overlapping (sources agree), apart (they do not), alone (nothing was compared). Meaning never depends on colour alone, because the shape and the words change too.
- **Type:** Instrument Sans, one 20.5 KB Latin subset, self-hosted. Large headings use tight tracking. Digits are tabular.
- **Colour:** porcelain and graphite, one cobalt accent for actions, teal only for verified, red only for disagreement or failure. Light and dark are separate values, not an inversion. The theme follows the system until a person chooses.
- **No** gradients as decoration, emojis, stock art or cards around plain text. A surface appears only when it holds one object, such as an answer or a receipt.

## Tokens (web/style.css, `:root`)

| Token | Use |
|---|---|
| `--bg`, `--paper`, `--ink`, `--muted` | page, raised surface, text, secondary text |
| `--line`, `--edge` | hairlines, control outlines |
| `--accent`, `--button`, `--wash` | links, primary action, selected state |
| `--one`, `--two` | first and second series in charts |
| `--good`, `--near`, `--bad` | verified, within tolerance, mismatch or failure |

Controls are at least 48 px high. Corners are 12 px on controls and 18 px on surfaces. The layout changes once, at 820 px, from a bottom bar to a header.

## Components

| Component | Where | Rule |
|---|---|---|
| Verdict (`verdict()`) | answers, receipts | always first, in words |
| Readings (`compare()`) | answers | one shared scale, stated limit shaded, outliers named |
| Checks | answers without comparable numbers | passed or failed, with the source |
| Fold (`fold()`) | sources, limits, raw record | detail is one tap away, never removed |
| Provider row | Network | first reading hollow, second filled, missing is "Not ranked" |
| Cells | Ask, Evidence | one square is one real check |

Forms and results come from `GET /v1/miners`. A new miner appears with a working form and a readable result. Add an entry to `heads` in web/live.mjs only to improve its headline.

## Honesty rules

- A failure shows no value, names the source that failed and offers a retry.
- Saved data carries its date and says it is not live.
- The question matcher follows fixed rules and is never described as AI.
- IntelMesh is described as unregistered until a registration exists.
- Crypto prices stay off the site, because the reference source restricts republishing.

## Motion

CSS only. Readings slide to their place and the two diamonds meet, once, when an answer arrives. Diamonds turn while sources are being asked. All of it is off when the system asks for reduced motion.

## Design resources reviewed

| Resource | Finding | Decision |
|---|---|---|
| [unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky | writing and design guidance, CC BY 4.0 | ideas used (quiet interface, one bright element), no text or code copied |
| [React Bits](https://github.com/DavidHDev/react-bits) | MIT with Commons Clause, needs React | not installed |
| [Motion](https://motion.dev) | MIT, 1.13 MB unpacked | not installed, CSS covers the need |
| [shadcn/ui](https://ui.shadcn.com) | MIT, needs React and Tailwind | not installed |
| MotionSites | templates, licence and price not stated | not used |
| Awwwards | not reviewed | not used |

No third-party code runs on the site. The font is the only third-party file ([licence](../web/instrument-sans.LICENSE.txt)).

## Measurements

### Local server

23 December 2026, on one cloud machine against the local server, one run per page. Timings are lab results, not field data. INP needs real visitors, so only a typing delay is given.

| | Before the redesign | Now |
|---|---|---|
| Lighthouse, phone (performance, accessibility, best practices, SEO) | 92, 100, 96, 90 | 100 in all four on Ask, Live, Network and Evidence |
| Lighthouse, desktop | 83, 100, 96, 90 | 100 in all four on the same pages |
| Layout shift, phone / desktop | 0.172 / 0.363 | 0 to 0.006 |

Low-end phone profile (`tests/perf.py`): 360 × 800 at 2x, processor slowed six times, standing in for a POCO C51. It was not run on a real one.

| Page | Size | Slow 4G: main content / ready | Slow 3G: main content / ready | Worst layout shift |
|---|--:|--:|--:|--:|
| Ask | 64 KB | 1.1 s / 1.3 s | 4.7 s / 6.7 s | 0.034 |
| Tool | 45 KB | 0.8 s / 1.0 s | 4.8 s / 6.9 s | 0.000 |
| Live | 71 KB | 1.1 s / 1.3 s | 9.0 s / 9.3 s | 0.007 |
| Network | 78 KB | 0.7 s / 1.4 s | 6.4 s / 9.7 s | 0.000 |
| Evidence | 66 KB | 0.7 s / 1.4 s | 6.4 s / 9.4 s | 0.000 |

The slowest response while typing on Ask was 128 ms.

Slow 3G here means two seconds of delay on every request, so it is dominated by round trips. Files are requested together to keep that to two or three. The check fails above 90 KB for a page or 0.1 layout shift.

### Public address

23 December 2026, 23:44 UTC, `https://intelmesh.pawansatoshi.workers.dev` at commit `0721419`, from GitHub Actions ([run](https://github.com/pawansatoshi/IntelMesh/actions/runs/51466171621)), one run per page. A [second run](https://github.com/pawansatoshi/IntelMesh/actions/runs/51466371509) by the project’s own testing workstream also passed.

- Lighthouse on Ask, Live, Network and Evidence: performance 99 on phone and 100 on desktop. Accessibility, best practices and SEO 100 everywhere.
- Phone, tablet and desktop layouts passed, and all 15 listed miners answered their example.
- Pages weigh 52 to 80 KB. On the low-end phone profile they are ready in 0.7 to 2.2 s on slow 4G and 5.0 to 8.0 s on slow 3G, with a worst layout shift of 0.048.

The [first check](https://github.com/pawansatoshi/IntelMesh/actions/runs/51462780304), at `c0291de`, failed on size: the reference file arrived uncompressed, so Ask weighed 142 KB. `web/_headers` now gives it a type Cloudflare compresses, and the check fails if that stops working.

## Lessons

- `inner_text` is empty for rows skipped by `content-visibility`. Tests use `text_content` there.
- A long list drawn after its page costs layout shift. Pages hide what follows until the data is ready.
- Real recorded answers found an overflow that invented samples did not (long reference links in a CVE record).
- `scripts/offline.py` joins several modules into one scope, so their top-level names must differ.
- A web font that swaps in late can rewrap a row and move every button below it, by up to 68 px here. The fallback fonts are scaled to the same width, and a test holds the font back to prove nothing moves.
