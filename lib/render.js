const sanitizeHtml = require("sanitize-html");

const BASE_URL = "https://flamescalculator.online";
const ADSENSE = "ca-pub-8501276616772819";

function esc(value = "") {
  return String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

function toDate(value) {
  if (!value) return null;
  if (typeof value.toDate === "function") return value.toDate();
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function formatDate(value) {
  const d = toDate(value);
  return d ? d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" }) : "Recently";
}

function postPath(post) {
  return `/blog/${encodeURIComponent(post.slug || post.id)}`;
}

// Server-side version of the sanitizer that used to run in the browser.
function cleanArticleHtml(html = "") {
  return sanitizeHtml(html, {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat([
      "img", "h1", "h2", "figure", "figcaption", "iframe", "canvas", "u", "mark", "span", "div",
      "table", "thead", "tbody", "tfoot", "tr", "th", "td", "caption", "hr", "sub", "sup"
    ]),
    allowedAttributes: {
      "*": ["class", "id", "style", "data-*"],
      a: ["href", "name", "target", "rel", "title"],
      img: ["src", "alt", "title", "width", "height", "loading"],
      iframe: ["src", "title", "loading", "allow", "allowfullscreen", "referrerpolicy", "width", "height"],
      th: ["colspan", "rowspan"],
      td: ["colspan", "rowspan"]
    },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    allowedSchemesByTag: { img: ["http", "https", "data"] },
    allowedIframeHostnames: ["www.youtube-nocookie.com"],
    transformTags: {
      a: (tag, attribs) => {
        const out = { ...attribs };
        if (out.target === "_blank") out.rel = "noopener noreferrer";
        return { tagName: tag, attribs: out };
      }
    }
  });
}

function wordCount(html = "") {
  return sanitizeHtml(html, { allowedTags: [], allowedAttributes: {} }).trim().split(/\s+/).filter(Boolean).length;
}

const NAV = `<nav class="main-nav article-nav"><a href="/">Home</a><a href="/#blog">Blog</a><a href="/about.html">About</a><a href="/contact.html">Contact</a></nav>`;

const FOOTER = `<footer class="site-footer">
  <div class="footer-main"><a class="site-brand footer-brand" href="/"><span class="brand-mark">F</span><span>Flames<small>STORIES WORTH EXPLORING</small></span></a>
    <p>A home for curious minds.<br>Explore ideas, stories, and discoveries.</p>
    <div class="footer-links"><strong>Explore</strong><a href="/#blog">Latest stories</a><a href="/about.html">About</a><a href="/contact.html">Contact</a></div>
    <div class="footer-links"><strong>Legal</strong><a href="/privacypolicy.html">Privacy Policy</a><a href="/terms.html">Terms &amp; Conditions</a></div>
  </div>
  <div class="footer-bottom"><span>© ${new Date().getFullYear()} Flames. All rights reserved.</span><span>Made for curious minds.</span></div>
</footer>`;

const HEAD_COMMON = `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE}" crossorigin="anonymous"></script>
<meta name="google-adsense-account" content="${ADSENSE}">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="icon" type="image/png" href="/favicon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Lora:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/css/style.css">`;

const MENU_SCRIPT = `<script>
(function(){var t=document.querySelector(".menu-toggle"),n=document.querySelector(".main-nav");if(!t||!n)return;
t.addEventListener("click",function(){var o=n.classList.toggle("open");t.setAttribute("aria-expanded",String(o));t.textContent=o?"×":"☰";});})();
</script>`;

function articlePage(post) {
  const title = `${post.title || "Article"} — Flames`;
  const description = (post.excerpt || post.title || "Read this story on Flames.").replace(/\s+/g, " ").slice(0, 155);
  const url = `${BASE_URL}${postPath(post)}`;
  const author = post.author || "Flames Editorial";
  const role = post.authorRole || (post.author ? "Guest Writer" : "Editorial Team");
  const body = cleanArticleHtml(post.contentHtml || "");
  const minutes = Math.max(1, Math.ceil(wordCount(body) / 220));
  const created = toDate(post.createdAt);
  const updated = toDate(post.updatedAt);
  const ld = {
    "@context": "https://schema.org", "@type": "BlogPosting",
    headline: post.title || "Flames article", description,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    datePublished: created ? created.toISOString() : undefined,
    dateModified: updated ? updated.toISOString() : undefined,
    author: { "@type": "Person", name: author },
    publisher: { "@type": "Organization", name: "Flames" },
    image: post.imageUrl || undefined
  };
  const image = post.imageUrl && post.imageUrl.trim()
    ? `<img class="article-cover" src="${esc(post.imageUrl)}" alt="${esc(post.title)}" loading="eager">` : "";

  return `<!doctype html>
<html lang="en">
<head>
${HEAD_COMMON}
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="${esc(url)}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Flames">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(url)}">
${post.imageUrl ? `<meta property="og:image" content="${esc(post.imageUrl)}">` : ""}
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>
<script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.7/dist/chart.umd.min.js"></script>
</head>
<body>
<header class="site-header article-site-header">
  <a class="site-brand" href="/"><span class="brand-mark">F</span><span>Flames<small>STORIES WORTH EXPLORING</small></span></a>
  ${NAV}
  <button class="menu-toggle" aria-label="Toggle menu" aria-expanded="false">☰</button>
</header>
<main class="article-main">
  <a class="back-link" href="/#blog">‹ Go Back</a>
  <div id="article-content">
    <header class="article-header">
      <div class="article-date">${esc(formatDate(post.createdAt))} · ${minutes} MIN READ</div>
      <h1>${esc(post.title)}</h1>
      ${post.excerpt ? `<p class="article-excerpt">${esc(post.excerpt)}</p>` : ""}
      <div class="article-author"><span class="author-avatar" aria-hidden="true">${esc(author.trim().charAt(0).toUpperCase())}</span><span class="author-copy"><strong>${esc(author)}</strong><small>${esc(role)}</small></span></div>
    </header>
    ${image}
    <article class="article-content">${body}</article>
  </div>
</main>
${FOOTER}
${MENU_SCRIPT}
<script src="/js/charts.js"></script>
</body>
</html>`;
}

function notFoundPage() {
  return `<!doctype html>
<html lang="en"><head>${HEAD_COMMON}
<title>Article not found — Flames</title>
<meta name="robots" content="noindex">
</head><body>
<header class="site-header article-site-header"><a class="site-brand" href="/"><span class="brand-mark">F</span><span>Flames<small>STORIES WORTH EXPLORING</small></span></a>${NAV}<button class="menu-toggle" aria-label="Toggle menu" aria-expanded="false">☰</button></header>
<main class="article-main"><h1>Article not found</h1><p class="muted">This article does not exist or is not published. Return to the <a href="/">home page</a>.</p></main>
${FOOTER}${MENU_SCRIPT}</body></html>`;
}

function cardHtml(post) {
  const href = postPath(post);
  const image = post.imageUrl
    ? `<img src="${esc(post.imageUrl)}" alt="${esc(post.title)}" loading="lazy">`
    : `<div class="card-image-fallback"><span>FLAMES</span><i>↗</i></div>`;
  return `<article class="article-card"><a class="article-image" href="${href}">${image}<span class="image-category">${esc(post.category || "Article")}</span><span class="image-arrow">↗</span></a><div class="article-card-body"><div class="article-meta"><time>${esc(formatDate(post.createdAt))}</time><span>•</span><span>${esc(post.readTime || "5 min read")}</span></div><h3><a href="${href}">${esc(post.title || "Untitled article")}</a></h3><p>${esc(post.excerpt || "Explore this story on Flames.")}</p><a class="author-link" href="${href}"><span class="author-avatar">${esc((post.author || "F").trim().charAt(0).toUpperCase())}</span><span>${esc(post.author || "Flames Editorial")}</span><span class="author-arrow">↗</span></a></div></article>`;
}

module.exports = { BASE_URL, esc, toDate, postPath, articlePage, notFoundPage, cardHtml, cleanArticleHtml };
