# Hostinger static Git deployment

This release includes an actual root-level index.html, JS, CSS, fonts, demo assets, and all 16 pages. Use the private repository's main branch for a dedicated Caption Studio website on Hostinger. Do not deploy into an existing unrelated website's public_html.

- In Hostinger Git deployment, choose the repository, main branch, and the website root (normally public_html; leave the deployment directory blank if hPanel uses the root by default).
- Choose custom HTML/static deployment rather than a server-side Python or Node app. No install or build is needed; root files are already generated and committed.
- Redeploy, open the temporary HTTPS URL, and test the home page, /about/, /caption-guides/, editor, automatic captions, and export. Root .htaccess applies directory index, headers, 404 and source-path restrictions on compatible Apache/LiteSpeed hosting. Verify these on the deployed website, including requests to /scripts/ and /.git/.
- Temporary builds intentionally use noindex and have no sitemap. This avoids indexing a temporary hostname. Noindex is not an access control: use hosting password protection for private previews if needed.
- For a custom domain, connect the domain and verify HTTPS first, then run SITE_URL=https://your-confirmed-domain.example npm run build:hostinger -- --production. Commit the generated root changes, redeploy, verify canonicals and sitemap, then submit sitemap to Google Search Console.
- Make changes in dist/ and scripts/ rather than editing the generated root copies. Run npm run build:hostinger for a test-domain build before committing changes. npm run build still produces vercel-output for Vercel.

If the site still returns 403 after a successful root deployment, check the deployment folder and permissions in hPanel. The project does not change your hosting permissions or existing server settings automatically.
