# ZYVONE Caption Studio — v2.6 — Wine & Oat
Designed & developed by Muhammad Zubair.
A standalone, browser-local caption editor for creators. The full content / avatar Studio is unchanged.

## Quick test (no install)
Open the hosted editor, play the 8-second silent illustrative sample, switch its caption style, drag the caption, and export. Upload your own H.264 MP4 for real editing. In browser mode you may import SRT/VTT/word-timed JSON or paste a script; pasted script word timing is estimated. Automatic speech recognition is available in the hosted browser editor and in optional local mode.

## Free local setup
1. Install Python 3.10–3.13 from python.org (Windows: enable Add Python to PATH). Ubuntu: install python3 and python3-venv. FFmpeg is optional because the launcher installs imageio-ffmpeg as a fallback.
2. Windows: double-click `start-caption-studio.bat`. Ubuntu/macOS: run `./start-caption-studio.sh`.
3. The launcher automatically opens http://127.0.0.1:8767. Use current Chrome or Edge and keep the launcher window open. First setup needs internet to download Python packages and the Whisper model (small by default). The launcher skips dependency installation on later launches when the packages are present. Transcription runs locally; cached model weights can be used offline. The model can be changed through CAPTION_MODEL.
4. Upload a video, choose English or Hinglish (auto), Hindi → Roman or Urdu → Roman, click Generate captions, review the transcription/timings, select a style. Drag anywhere on the preview or adjust X/Y in Style. Export both Instagram and YouTube Shorts as one 9:16 video.

## Hinglish and motion
- Choose Hinglish in the Captions tab and try the sample or paste Roman-script narration, import SRT, or convert native Hindi/Urdu captions to Roman text. Existing Latin English words stay unchanged. Local recognition uses multilingual Faster Whisper with a best-effort Roman conversion; especially for unvocalized Urdu and unknown Hindi words, review spelling and English loanwords.
- Animate tab: Still, Silk rise, Soft focus, Elastic pop, Side sweep, Mask reveal, Focus pull, Vertical unfold, Punch in. Adjust duration, intensity and optional exit fade. Select a motion to replay the current cue. Motion is rendered on the preview canvas and video export, not only UI decoration.
- Browser-only mode supports automatic speech-to-text, caption creation/import, Romanization and animation. No paid API is required.

## Wine & Oat (v2.6)
- Warm ivory, wine, espresso and petal glass surfaces; a centered 9:16 portrait preview with functional style selection and playback.
- Separate How it works and Features pages, categorized Guides directory, shared navigation and compact homepage discovery links. 18 indexable routes in a configured production build.
- Caption presets, rendering pipeline, privacy and temporary-domain noindex safeguards preserved.

## Glacial Cobalt (v2.5)
- Cool ice-white, midnight ink and cobalt-blue glass surfaces across the landing page, guides and editor.
- Centered editorial headline with wide interactive caption preview, a three-style selector and responsive mobile layout.
- Existing caption renderer and its preset colors, video processing, export and SEO deployment behavior are preserved.

## Frosted editorial UI (v2.4)
- Light glassmorphism across the navigation, live demo, template library, editor, export and 16 information pages; stronger typography and local inline social icons.
- Responsive CSS, click/hover feedback, passive scroll-progress indicator, progressive one-time viewport entrances and reduced-motion support. No extra motion runtime dependencies.
- Caption renderer, ASR, templates, placement, video format and export logic remain unchanged.

## Adaptive UI performance
- The first page loads only the visible demo's font faces. Gallery captions and transparent editor thumbnails render as they approach the viewport, one static canvas paint per frame. The editor initializes when opened, not during the landing-page boot.
- Video decoding and demo canvas animation pause during scrolling, when previews leave the viewport, when the tab is hidden, or when the studio opens. Scroll is native; entrance animations use opacity and transforms. The low-power path reduces preview frame rate, backdrop blur and expensive shadows; OS reduced-motion settings are honored.
- User video export remains 1080 × 1920 and is independent of the landing-preview frame-rate limit. Local model downloading/transcription and real-time rendering still depend on hardware and connection speed.
- Existing hosting security and deployment rules remain unchanged. The existing SEO pages and production canonicals are preserved.

## Public analytics and caption timing controls
- Optional GTM container GTM-MJLKVCQC is initialized on the confirmed public domain only, after visitors allow website analytics. The consent preference can be changed on the Privacy page. No automatic GA4 measurement ID or advertising tag is configured by the application; configure and review tags in GTM itself.
- GTM uses an external first-party bootstrap with no inline script requirement. The necessary container script URL is allowlisted while retaining the existing security policy; additional tags may require separately reviewed endpoints. A clean page navigation is used when entering the private editor after accepting analytics, retaining only selected demo style/language, not user content.
- Caption Start and End seconds are labeled and fully visible with millisecond precision; the horizontally scrolling timeline displays each cue's formatted start time. No changes to automatic recognition timings or export behavior.

## Production discovery (2026-12-31)
- Canonical domain: https://captions-zyvone.site. Hostinger root builds default to production; use --preview explicitly for a temporary site. Source and Vercel previews remain noindex.
- The production sitemap contains 18 canonical URLs. Entity IDs align with the agency, practical examples and Q&A are visible, and the agency case study links to the product.
- Search Console/Bing verification and sitemap submission happen after redeploy; indexing is not guaranteed.

## Founder branding and discoverability
- Name: Muhammad Zubair. Founder page and social profiles: LinkedIn, Instagram, YouTube, X and GitHub. The verified creator profile URLs are maintained in scripts/creator.mjs.
- 18 independent pages with targeted language, platform, subtitle, editing and founder content. The Guide hub and related links connect the pages. A canonical production build includes publisher, author, software, profile and breadcrumb structured data.
- Noindex previews remain in place until a production SITE_URL is configured. No ranking guarantee.

## Final release UI and export
- Editorial light landing page, cohesive ZYVONE branding, creator credit, adapted workspace and mobile breakpoints.
- Export file name, supported format and quality selection; 1080 × 1920, 30 FPS output. Estimated file size before export. Progress is measured from rendered media position, with staged finalization, elapsed time, estimated remaining time, cancellation and download again. 100% is reserved for a produced file; finalization and optional conversion use reserved stages, not measured encoder percentages. Keep the tab active.
- See ORGANIC-GROWTH.md and LAUNCH-CHECKLIST.md for the public launch.

## What works
- Original editorial and kinetic styles based on broad design principles from the supplied pins, not copied graphics. Word highlight, karaoke fill, pop, type-on, stacked text, signature typography, clean subtitles, quiet cinema and layered foreground headline.
- Video preview, position unlocked, timeline, editable captions and subtitle import/export.
- Export records the 1080×1920 canvas in real time with the video audio. Keep the tab active. If MP4 recording is unavailable, the browser outputs WebM; local Studio converts it to H.264 MP4 using FFmpeg. Format support and speed depend on the browser and computer. Use 9:16 originals to avoid crop.
- Save settings and captions as JSON (does not save video). Load the original video before opening the saved project.
- Local transcription route uses Faster Whisper, actual word timestamps, and short cue groups. Review recognition and timings; tests cover grouping but speech model inference was not executed in the build environment.
- The layered headline is foreground typography; true subject-behind text, background removal, avatar generation and automatic motion-graphics editing are not included. No subscriptions or API keys needed for this version.
- The sample is silent, with illustrative timings, not a demonstration of speech recognition.

## Acceptance testing (recommended: one real 40–60 second reel)
1. Extract the ZIP. On Windows, double-click start-caption-studio.bat (after installing Python).
2. Upload a vertical H.264 MP4 with clear voice.
3. Choose English or Hinglish and Generate captions. First use downloads the selected speech engine resources. Both browser engine modes generated timestamped captions in a short English speech test; test your own full reel for accuracy.
4. Review spelling and timing, click a premium caption preset, adjust position by dragging, and select an animation.
5. Play through the whole video. Confirm that the captions appear at spoken word timings; sample or pasted cues are illustrative/estimated, not recognized speech.
6. Export video. Play the exported MP4 and compare speech sync, sound, first/last frames, caption placement, duration, and motion against the uploaded clip.
7. Save the project JSON and SRT as needed. Load the original source video before restoring a project.

Release validation: 13 automated tests cover romanization, word timing, language adapter (mocked model), loopback health and request checks, and actual H.264/AAC conversion. Browser preview and actual video rendering have been tested using the silent sample. Both browser caption engines generated timestamped captions from a short synthetic English speech sample; accuracy on your own English/Hinglish footage, Windows installation, and full-reel synchronization remain acceptance tests.

### v1.3 – Template collection
The default page contains a large editorial hero and 24 caption presets. Search or filter by category and switch between English and Hinglish sample text. Hover or focus a card for motion, then select it to open the editor. Selecting a style reapplies its typography, color, position and motion defaults; the actual video and transcript are preserved. The preview and export use the same canvas renderer. Reduced-motion settings disable the animated gallery. Existing project JSON files remain compatible.

### v1.4 — Mobile motion collection
There are 36 original presets, including 12 new word-timed designs with five bundled SIL OFL typefaces. Each template has a separate play/pause control; touch users can preview without selecting the style. On narrow screens, a compact video preview and separate Templates, Captions, Style and Animate controls replace the multi-column workspace. The new word-level motion is rendered by the same canvas path used for export; imported timed words are used when available, otherwise timing is estimated. The included sample is silent.

### v1.5 — Typography research edition
The reference's public English gallery identifies Anton, Bebas Neue, Oswald, Montserrat, Poppins, Outfit and Archivo Black among its Latin typefaces. Visual inspection also identified public font families used by rendered cards, including calligraphic and serif fonts. ZYVONE now bundles independently sourced, verified SIL OFL fonts (licence text included) and 16 new original composition presets. Presets may specify multiple rows, different fonts, weights, scale, individual word entrances, color, word count, and graphic effects. The new renderer uses timed source words (or estimated timings for manual script import), with configurable caption grouping, tracking and spacing, and user-selected emphasis; it does not copy proprietary preset definitions or footage. Existing styles remain available. Visible gallery cards render live on the supplied silent sample; preview, editor and MP4 export share the same canvas renderer. Font-face and motion treatment are applied only where appropriate to a preset, and the advanced spacing/emphasis settings primarily affect these composition presets.

### v1.6 — Curated studio picks
Twelve deliberately distinct premium caption systems based on general reference principles: word pop, semantic keyword emphasis, continuous karaoke fill, letter reveal, headline stack, contextual symbols, clean whole-line subtitles, original editorial signature, magazine serif, condensed press, translucent glass and marker. The gallery starts with twelve curated styles; all 52 styles remain available. Every featured mode uses the same Canvas renderer for live preview and 1080p export. Publicly licensed typefaces are bundled; no proprietary preset data or reference artwork is copied.

### v1.9.2 — Friendly caption loading

- First-use model files download on demand in the existing browser worker. A branded, cancellable loading dialog shows rotating editing jokes and honest processing stages instead of model download sizes. Cached model files are reused where browser storage permits.

### v1.9.1 — Browser transcription, premium landing and transparent workspace

- Hosted browser editor runs multilingual Whisper Tiny or Base through Transformers.js v3.8.1 in a separate worker; model weights are fetched on demand from Hugging Face, and audio stays on device. First downloads take time; cache availability varies. Local Faster Whisper remains available.
- The landing page keeps the existing footage; workspace demo and thumbnails render on a transparent canvas with a CSS checkerboard. Upload a real video before exporting.
- Updated caption-frame brand mark and favicon.
- Redesigned light landing page with a centered typographic hero, animated live showcase, responsive navigation, scroll entrances and premium template labels.

### v1.8 — Brand and landing redesign

- New ZYVONE Studio mark, favicon, accessible sticky navigation, Geist typography, live style-switching demonstration and clear three-step workflow.
- All 128 caption styles, 76 reference templates, existing editor and export pipeline remain available.

### v1.7 — English reference collection
76 reference templates with observed public names, font sizes, color, row layout, offsets, motion categories, and effects, reconstructed from public previews based on the user's stated permission. No private preset data or leaked assets were obtained. Original commercial font files have not been used; cards and editor identify substitutions. 52 original Studio templates remain available. Exact proprietary animation timings and unavailable commercial typefaces require the owner's licensed source, so this is a measured visual reconstruction, not a source-identical import.

## Deploy on Hostinger (v2.3.1)
The static website is now also committed at the repository root, including index.html, assets, guide folders and .htaccess. For the dedicated Hostinger website, choose custom HTML/Git deployment from main to the document root. No Node or Python backend is required. The root now uses production indexing for https://captions-zyvone.site; use --preview on temporary builds. See HOSTINGER-DEPLOY.md.

## Deploy on Vercel (v2.3)
The website is a browser-local caption editor, with no hosted Python service or paid caption API required. Technical engine implementation is intentionally not displayed in the UI; the open-source speech engine and resource requests remain inspectable in browser developer tools. The included local Python package is optional and remains separate from Vercel hosting.

1. Put this source in a private GitHub repository (including `dist/`, `scripts/`, `package.json` and `vercel.json`).
2. Import that repository into your Vercel account. Use the **Other** framework preset. The configuration supplies the build command (`node scripts/build-vercel.mjs`) and output directory (`vercel-output`).
3. Set `SITE_URL` to the final production origin, e.g. `https://captions-zyvone.site`, only after connecting that domain. Production indexing requires this explicit valid HTTPS origin; without it, the build remains noindex. For the proposed separate domain, use its origin instead.
4. Deploy. Production generates canonical URLs, social previews, JSON-LD, an eighteen-page sitemap and robots.txt. Preview deployments and the default private testing source remain noindex. Use Vercel Deployment Protection for real access restrictions.
5. Verify browser transcription on a real English/Hinglish clip, MP4/WebM export, mobile layout, and confirm the landing sample footage may be publicly viewed. Then submit the generated sitemap to Search Console.

No server/API key or database is needed for this version. Browser model resources are downloaded on first use and cached where supported. Progress is an estimate anchored to observed download/processing stages, reaching 100% only when captions are actually ready. Account billing, subscriptions, public hosting access and custom DNS are separate launch decisions.


## SEO and security
See [LAUNCH-CHECKLIST.md](LAUNCH-CHECKLIST.md) for domain setup, eighteen real pages, AEO/GEO design, security hardening, actual verification, remaining launch gates and official references. Use `npm test` and `python -m unittest discover -s tests` to run checks; `npm run dev` starts a local-only header-aware preview. `npm run generate:guides` regenerates the seventeen static pages after changes to their source.

## Caption Studio 2.7 — local editing and discovery

The 2.7 release adds:
- Search/replace across caption cues, local keyword scoring (not a generative AI or semantic model), undo/redo (bounded session history), readability/timing checks, and SRT/VTT/TXT downloads.
- A timestamp-scaled audio waveform with cue marks and seeking; waveform data is computed from decoded audio on the user's device, not synthesized. Show it on demand or reuse audio from a transcription.
- Preview/export aspect ratios: 9:16 (1080×1920), 4:5 (1080×1350), 1:1 (1080×1080) and 16:9 (1920×1080), with center crop and the selected caption layout.
- Custom fonts loaded from a local TTF, OTF, WOFF or WOFF2 file for the current session only. Custom fonts are not persisted in projects; load the original font again if required.
- A reusable local brand style and optional, single-draft recovery. Recovery retains caption text, timings, style and matching original media file metadata, not video or audio bytes. It is off by default and can be cleared from the editor. Keep original media and download project JSON for longer-term backup.

Public utility routes: `/free-tools/`, `/subtitle-converter/`, `/subtitle-to-text/`, `/subtitle-checker/`, `/audio-video-to-text/`. Each of the four utility pages performs its actual task in the browser and does not initialize GTM. The transcription tool uses the same local recognition engine (model/runtime downloads require an internet connection); input limit is 10 minutes and 512 MB. Review recognition accuracy, especially names and mixed languages. Subtitle format conversion drops presentation markup and positioning metadata.

### Production indexing and AI search discovery
`npm run generate:guides` regenerates public pages; `npm run build:hostinger` builds the production root for `https://captions-zyvone.site`. `npm test` checks the 23 canonical pages, sitemap, noindex previews, structured data, privacy isolation, editor utilities and input validation. For Vercel production, set `SITE_URL=https://captions-zyvone.site`; preview deployments remain noindex.

After redeployment, submit `https://captions-zyvone.site/sitemap.xml` in Google Search Console and Bing Webmaster Tools, inspect representative URLs, and confirm hosting/CDN rules permit legitimate search crawler access. The public robots rules permit crawling while excluding source/config paths; useful static answers, author attribution, real tools, canonical URLs and truthful WebApplication schema support search and AI discovery. No ranking, citation, or recommendation is guaranteed. Avoid fabricated reviews, mass derivative pages or keyword stuffing.
