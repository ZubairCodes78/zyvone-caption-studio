# ZYVONE Caption Studio 2.3 — Production launch checklist

Release prepared 30 December 2026. This is a browser-local static application, not a hosted transcription API. The existing ChatGPT Site remains private for testing. The Vercel configuration is prepared, not connected to a Vercel account in this release.

## 1. Domain & DNS

**Recommended**: `captions.zyvone.site` (subdomain of the existing ZYVONE brand). The separate hyphenated `captions-zyvone.site` is also compatible if that domain is already owned or acquired. Pick one canonical origin. Domain registration, availability, renewal price and ownership were not verified by this release.

1. Push this source to a private GitHub repository.
2. In Vercel, import it as an **Other** framework project. Root: repository root. Build command: `node scripts/build-vercel.mjs`. Output directory: `vercel-output`. No install-time runtime dependencies, database, billing or API key required for the browser release.
3. Add your selected custom domain to the Vercel project. At your domain's current DNS provider, add the exact DNS record shown by Vercel for that domain. Do not alter the root site's existing records or email MX entries for a subdomain launch.
4. Verify domain status and TLS in Vercel. Set production environment variable `SITE_URL=https://captions.zyvone.site` (or your chosen final HTTPS origin). Redeploy production. No production indexing is enabled until both the environment is production and SITE_URL is valid.
5. Configure any additional domains as redirects to the selected canonical host and avoid multiple competing hosts. Turn on Vercel Deployment Protection for private preview deployments.

## 2. Technical SEO — implemented

| URL | Main search intent |
|---|---|
| / | Free AI caption generator for Reels and Shorts |
| /english-captions/ | English automatic video captions |
| /hinglish-captions/ | Roman Hindi/Urdu and Hinglish captions |
| /reels-shorts-captions/ | Captions for one 9:16 short-form video |
| /animated-caption-templates/ | Animated caption templates and typography |
| /help/ | Caption generation, import, export and troubleshooting |
| /privacy/ | Browser-local processing and privacy limits |
| /instagram-reels-caption-generator/ | Instagram-specific caption workflow |
| /youtube-shorts-caption-generator/ | Shorts and subtitle workflow |
| /hindi-roman-caption-generator/ | Hindi speech to Roman Hindi |
| /urdu-roman-caption-generator/ | Urdu speech to Roman Urdu |
| /srt-subtitle-editor/ | Edit and export timed SRT |
| /caption-readability-guide/ | Caption typography and placement |
| /video-captions-no-watermark/ | No added video watermark |
| /caption-guides/ | Guide directory and internal linking |
| /about/ | Founder and published personal profiles |

- Static HTML, unique page titles and descriptions, one H1 per indexable page, meaningful H2 sections, semantic landmarks, accessible navigation and cross-links.
- Production canonical and Open Graph URLs, social image and Twitter metadata, Organization, WebSite, WebPage, SoftwareApplication Person, ProfilePage, CollectionPage, ItemList and BreadcrumbList JSON-LD. No synthetic ratings, review counts, testimonials or unsupported performance claims.
- Production XML sitemap lists sixteen canonical URLs. robots.txt allows crawling. Custom 404 page is noindex; preview pages are noindex and have no sitemap. robots/noindex are not access controls; use actual deployment protection.
- Existing animated gallery and editor stay intact. Guides load one bundled font and no application JavaScript. Responsive CSS, reduced-motion support, semantic headings, local font assets and cache rules are configured. Real-world Core Web Vitals have not been measured.

### Verify after deployment

- Check all sixteen HTTPS URLs, sitemap.xml, robots.txt, and an unknown URL (HTTP 404 rather than soft 404).
- Confirm production HTML contains the custom-domain canonical and indexing directive, and does not have X-Robots-Tag: noindex. Confirm generated/staging preview URLs are protected or noindex.
- Add the chosen domain/property to Google Search Console and Bing Webmaster Tools. Use the actual DNS verification record provided by each service, then submit the deployed sitemap URL. Test the home page and guides in URL Inspection.
- Run PageSpeed Insights on the public home page and the two language guides; monitor LCP, INP, CLS and mobile user experience. First-use model download size and processing are device/network dependent.
- Validate structured data and all links. Structured data does not guarantee rich results or rankings.

## 3. AEO / GEO — implemented, with realistic expectations

- Each guide starts with a direct answer and has explanatory questions, practical instructions, real features and limitations.
- Search and answer systems can retrieve meaningful static text without running the editor. Public robots rules do not intentionally block search crawlers. Use Search Console/Bing tools after launch; avoid keyword stuffing, doorway pages and fabricated reviews.
- No special AI-search schema or llms.txt ranking claim. Google's official guidance emphasizes useful content and normal SEO, not special optimization hacks. AI citations, AI Overview appearances and rankings cannot be guaranteed.
- Next content priorities: original demonstrations of English and Hinglish caption output, a real creator workflow with before/after screenshots, and honest compatibility/quality measurements. Publish only assets you have the rights to use.

## 4. Security — implemented

- HTTPS-only production (HSTS once served over HTTPS); HSTS is scoped to the host without includeSubDomains so unrelated subdomains are not affected.
- CSP: trusted same-origin scripts, pinned-version caption runtime loaded from jsDelivr, WebAssembly support, permitted model asset hosts, worker and local media Blob URLs; no unrestricted inline scripts. Inline CSS is allowed because caption/timeline layout is dynamic. Frame embedding, object content and unsafe base tags are blocked. CSP is defense-in-depth, not a sandbox for trusted CDN code.
- Anti-clickjacking and cross-origin headers: X-Frame-Options DENY, frame-ancestors none, COOP same-origin, CORP same-origin; no COEP requirement that would obstruct third-party downloads.
- MIME sniffing prevention, referrer policy, restricted camera, microphone, geolocation, payment and hardware permissions.
- File checks: video cap 512 MB, 2 MB subtitle and 4 MB project files, allowed extensions/types, reasonable cue time/text/word/count bounds, maximum script length, validated/allowlisted project settings. No unsafe HTML insertion for caption text.
- Browser-only generation and export; selected media and captions are processed locally. No application-level user accounts, remote uploads, API keys or payment endpoints in the static deployment. Model downloads and hosting requests are network activity. Browser cache is device-specific.
- Optional Python server: loopback host/origin checks, cross-site request rejection, no directory listings, media size limits, concurrency restriction, request timeout, safe error responses. **Do not deploy it publicly.**

### Security release gates

- Verify exact HTTP headers over the selected Vercel custom domain, and run generation and export on that deployed hostname. Local QA used the same header policy, but does not prove Vercel applies it correctly.
- Test invalid/oversized inputs, SRT and JSON imports, corrupted files, cancellation and resume. Test at least one 40–60-second real English clip and one mixed Hindi/Urdu-English clip. Check output audio sync, spelling, crop and 1080 × 1920 dimensions.
- Keep the source repository private, enable 2FA on Vercel/DNS/GitHub, restrict project membership and review changes to production.
- Check third-party dependency advisories and versions before launch and regularly afterward. The runtime version is pinned, but model assets and CDN availability are external dependencies. For a stronger supply-chain setup, vendor and verify licensed dependencies/model assets, then tighten the CSP to same-origin resources. No independent penetration test has been performed; do not describe the software as unhackable.
- No custom API throttling is needed for the current browser-only design because no public generation endpoint exists. Hosting-level abuse controls, rate limits and bot rules should be configured in Vercel as needed without blocking legitimate search crawlers. If cloud APIs/accounts/payments are added, design authentication, authorization, rate limits, secret storage and audit logging separately.
- Review privacy text for the final hosting configuration and any analytics. Confirm artwork, fonts, styles and demo footage are permitted for public commercial distribution; this release does not add new rights. Add an operational support/security contact and have launch policies reviewed before selling subscriptions.
- If the product handles sensitive footage, do not assume browser-local processing alone provides absolute confidentiality. Trusted runtime code, browser extensions, device security and third-party downloads remain part of the threat model.

## 5. Verification record

- JavaScript suites: progression, browser ASR normalization, preset catalog, multi-page SEO and security config, bounded input validation, render progress and output profiles.
- Python suite: 17 tests including loopback rejection, file processing and real MP4 conversion.
- Browser QA: header-aware local preview rendered home and Hinglish guide; Fast and Precision generated five timestamped captions from a short synthetic English speech clip; real-time export reported 1080p MP4 success. Previous v2.2 browser QA also generated five timed cues on the 6.9-second English test clip, and the export dialog advanced from 1% to 74% to 100% with an MP4-ready result, elapsed time and remaining estimate. The progress bar now updates directly without a CSS width transition.
- Actual Vercel deployment, mobile-device field performance, longer clip accuracy and external ranking/indexing remain unverified.

## Official implementation references

- Google Search generative AI guidance: https://developers.google.com/search/docs/fundamentals/ai-optimization-guide
- Google Search technical requirements: https://developers.google.com/search/docs/essentials/technical
- Google noindex guidance: https://developers.google.com/search/docs/crawling-indexing/block-indexing
- Vercel security headers: https://vercel.com/docs/cdn-security/security-headers
- Vercel preview response headers: https://vercel.com/docs/headers/response-headers
