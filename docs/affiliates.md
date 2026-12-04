# Store links and affiliate programmes

"Find in stores" opens real stores for the user's region (set under Me, or guessed
from their city). The stores per region live in `web/src/lib/regions.ts`.

| Region | Stores, in order |
| --- | --- |
| Saudi Arabia, UAE | Namshi, noon, 6thStreet, Ounass |
| Kuwait, Qatar, Bahrain, Oman | Namshi, 6thStreet, Ounass |
| Egypt | noon, Jumia, Google Shopping |
| Netherlands, Belgium, Germany | Zalando, Google Shopping |
| Elsewhere | Google Shopping |

noon, Jumia and Zalando open the store's own search page. Namshi, 6thStreet and
Ounass open a Google search limited to that store's site, because their search
page addresses aren't stable; switch them to direct links once the affiliate
network gives you deep-link templates.

## Turning on commission

When a programme approves you, add its link template to the static site's
environment on Render, then redeploy. `{url}` is replaced by the store link.

| Variable | Programme (where to apply) |
| --- | --- |
| `NEXT_PUBLIC_AFFILIATE_NAMSHI` | Namshi, through ArabClicks or Optimise |
| `NEXT_PUBLIC_AFFILIATE_NOON` | noon affiliate programme |
| `NEXT_PUBLIC_AFFILIATE_SIXTHSTREET` | 6thStreet, through ArabClicks |
| `NEXT_PUBLIC_AFFILIATE_OUNASS` | Ounass, through ArabClicks |
| `NEXT_PUBLIC_AFFILIATE_JUMIA` | Jumia KOL / affiliate programme |
| `NEXT_PUBLIC_AFFILIATE_ZALANDO` | Zalando, through Awin |

Example: `NEXT_PUBLIC_AFFILIATE_NOON=https://network.example/click?pub=123&url={url}`.
