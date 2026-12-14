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

const CATS = ["Business", "Technology", "Mystery", "True Stories", "News"];
const HEADER = `<header class="top"><div class="wrap"><a class="brand" href="/">🔥 Flames</a>
<nav id="nav">${CATS.map((c) => `<a href="/?category=${encodeURIComponent(c)}">${c}</a>`).join("")}<a href="/about.html">About</a><a href="/contact.html">Contact</a></nav>
<button class="menu" aria-label="Menu" aria-controls="nav" aria-expanded="false">☰</button></div></header>`;
const FOOTER = `<footer><div class="wrap"><span>© ${new Date().getFullYear()} Flames. All rights reserved.</span><span><a href="/about.html">About</a><a href="/contact.html">Contact</a><a href="/privacypolicy.html">Privacy</a><a href="/terms.html">Terms</a></span></div></footer>`;
const HEAD_COMMON = `<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="icon" type="image/png" href="/favicon.png">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&family=Space+Grotesk:wght@500;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/css/theme.css">
<script async src="https://www.googletagmanager.com/gtag/js?id=G-984837DXV6"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','G-984837DXV6')</script>
<meta name="google-adsense-account" content="${ADSENSE}">
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE}" crossorigin="anonymous"></script>`;
const MENU_SCRIPT = `<script>(function(){var b=document.querySelector(".menu"),n=document.getElementById("nav");b.onclick=function(){var o=n.classList.toggle("open");b.setAttribute("aria-expanded",o);b.textContent=o?"×":"☰"}})()</script>`;

const readTime = (p) => `${Math.max(1, Math.ceil(wordCount(p.contentHtml || "") / 220))} min read`;

function articlePage(post, more = []) {
  const title = `${post.title || "Article"} — Flames`;
  const description = (post.excerpt || post.title || "Read this story on Flames.").replace(/\s+/g, " ").slice(0, 155);
  const url = `${BASE_URL}${postPath(post)}`;
  const author = post.author || "Flames Editorial";
  const role = post.authorRole || (post.author ? "Guest Writer" : "Editorial Team");
  const body = cleanArticleHtml(post.contentHtml || "");
  const bg = String(post.contentBackground || "").toLowerCase();
  const background = /^#[0-9a-f]{6}$/.test(bg) && bg !== "#ffffff" ? ` style="background:${bg};padding:18px;border-radius:12px"` : "";
  const created = toDate(post.createdAt), updated = toDate(post.updatedAt);
  const ld = { "@context": "https://schema.org", "@type": "BlogPosting", headline: post.title, description,
    mainEntityOfPage: url, datePublished: created?.toISOString(), dateModified: updated?.toISOString(),
    author: { "@type": "Person", name: author }, publisher: { "@type": "Organization", name: "Flames" }, image: post.imageUrl || undefined };
  const charts = body.includes("article-interactive-chart")
    ? `<script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.7/dist/chart.umd.min.js"></script><script src="/js/charts.js"></script>` : "";
  return `<!doctype html><html lang="en"><head>${HEAD_COMMON}
<title>${esc(title)}</title><meta name="description" content="${esc(description)}">
<meta name="robots" content="index,follow,max-image-preview:large"><link rel="canonical" href="${esc(url)}">
<meta property="og:type" content="article"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${esc(url)}">
${post.imageUrl ? `<meta property="og:image" content="${esc(post.imageUrl)}">` : ""}<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script></head>
<body>${HEADER}<main class="article">
<a class="accent" href="/?category=${encodeURIComponent(post.category || "All")}">← Back to ${esc(post.category || "stories")}</a>
<h1>${esc(post.title)}</h1>${post.excerpt ? `<p class="lede">${esc(post.excerpt)}</p>` : ""}
<div class="byline"><span><strong>${esc(author)}</strong><br><span class="meta">${esc(formatDate(post.createdAt))} · ${readTime(post)}</span></span>
<button class="share" onclick="navigator.share?navigator.share({url:location.href}):navigator.clipboard.writeText(location.href).then(()=>this.textContent='Link copied')">Share</button></div>
${post.imageUrl ? `<img class="cover" src="${esc(post.imageUrl)}" alt="${esc(post.title)}" fetchpriority="high">` : ""}
<article class="content"${background}>${body}</article>
<div class="box"><strong>Written by ${esc(author)}</strong><br><span class="meta">${esc(role)}</span></div>
${more.length ? `<h2>Keep reading</h2><div class="more">${more.map((p) => `<a href="${postPath(p)}">${esc(p.title)}</a>`).join("")}</div>` : ""}
</main>${FOOTER}${MENU_SCRIPT}${charts}</body></html>`;
}

function notFoundPage() {
  return `<!doctype html><html lang="en"><head>${HEAD_COMMON}<title>Article not found — Flames</title><meta name="robots" content="noindex"></head>
<body>${HEADER}<main class="article"><h1>Article not found</h1><p>Return to the <a class="accent" href="/">home page</a>.</p></main>${FOOTER}${MENU_SCRIPT}</body></html>`;
}

function cardData(p) {
  return { url: postPath(p), title: p.title || "Untitled", excerpt: p.excerpt || "", category: p.category || "Article",
    image: p.imageUrl || "", date: formatDate(p.createdAt), time: toDate(p.createdAt)?.getTime() || 0, read: readTime(p) };
}
function cardHtml(p) {
  return `<article class="card"><a class="thumb" href="${p.url}">${p.image ? `<img src="${esc(p.image)}" alt="" loading="lazy" decoding="async">` : ""}<span>${esc(p.category)}</span></a><h3><a href="${p.url}">${esc(p.title)}</a></h3><p>${esc(p.excerpt)}</p><div class="meta">${esc(p.date)} · ${p.read}</div></article>`;
}

module.exports = { BASE_URL, esc, toDate, postPath, articlePage, notFoundPage, cardHtml, cardData, cleanArticleHtml, HEADER, FOOTER, HEAD_COMMON };
