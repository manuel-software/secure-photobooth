// Per-repo settings. Everything else in website/ is the shared template from
// docs template (templates/docs-fumadocs in the pipeline repo); keep repo-specific values here.
export const site = {
  name: "secure photobooth",
  repo: "manuel-software/secure-photobooth",
  branch: "main",
  // label shown as ~/<path> in the header, lowercase like the design system
  path: "secure-photobooth",
  description: "A photo booth web app in standard-library Python: webcam or upload, stickers composed on the server with Pillow, and a gallery with likes, comments and mail notifications.",
  // GitHub Pages project path; overridden by DOCS_BASE_PATH (empty for a custom domain)
  basePath: process.env.DOCS_BASE_PATH ?? "",
  // the browser demo lives at <basePath>/demo/ (web/dist copied in by scripts/sync.mjs);
  // or { text, url } when the demo is hosted elsewhere; false for none
  demo: false as boolean | { text: string; url: string },
  portfolio: "https://manuel.software/projects/secure-photobooth",
  // public URL of the site (for absolute link-preview URLs); no trailing slash
  url: process.env.SITE_URL ?? "https://secure-photobooth.manuel.software",
  // 1200×630 link-preview card, rendered by web/scripts/og.mjs into docs/assets/
  ogImage: "assets/og.jpg",
  ogAlt: "Photo booth: a photo with a frame composed on the server",
};
