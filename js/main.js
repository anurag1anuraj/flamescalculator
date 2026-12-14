const $ = (s) => document.querySelector(s);
let posts = [];
try { posts = JSON.parse($("#data").textContent); } catch (_) {} // empty when the server did not render the page
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
let category = new URLSearchParams(location.search).get("category") || "All", page = 1;
function render() {
  const term = $("#site-search").value.trim().toLowerCase();
  const list = posts.filter((p) => (category === "All" || p.category.toLowerCase() === category.toLowerCase()) && `${p.title} ${p.excerpt} ${p.category}`.toLowerCase().includes(term));
  const pages = Math.ceil(list.length / 9);
  $("#posts-grid").innerHTML = list.slice((page - 1) * 9, page * 9).map((p) => `<article class="card"><a class="thumb" href="${p.url}">${p.image ? `<img src="${esc(p.image)}" alt="" loading="lazy" decoding="async">` : ""}<span>${esc(p.category)}</span></a><h3><a href="${p.url}">${esc(p.title)}</a></h3><p>${esc(p.excerpt)}</p><div class="meta">${esc(p.date)} · ${p.read}</div></article>`).join("");
  $("#empty-state").classList.toggle("hidden", list.length > 0);
  $("#pagination").innerHTML = pages > 1 ? Array.from({ length: pages }, (_, i) => `<button data-page="${i + 1}"${i + 1 === page ? ' class="page-current"' : ""}>${i + 1}</button>`).join("") : "";
  document.querySelectorAll("[data-category]").forEach((b) => b.classList.toggle("selected", b.dataset.category === category));
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-category],[data-page]");
  if (!b) return;
  if (b.dataset.category) { category = b.dataset.category; page = 1; } else page = Number(b.dataset.page);
  render();
});
$(".menu").addEventListener("click", (e) => e.currentTarget.setAttribute("aria-expanded", $("#nav").classList.toggle("open")));
$("#site-search").addEventListener("input", () => { page = 1; render(); });
// Without the Vercel function (local preview), read published posts straight from Firestore.
async function loadDirect() {
  const res = await fetch("https://firestore.googleapis.com/v1/projects/blog-54a4a/databases/(default)/documents:runQuery?key=AIzaSyB3WvgnibJ-gZOmTvw8XMBEDrg14naKsOs", {
    method: "POST", body: JSON.stringify({ structuredQuery: { from: [{ collectionId: "posts" }],
      where: { fieldFilter: { field: { fieldPath: "status" }, op: "EQUAL", value: { stringValue: "published" } } } } }) });
  if (!res.ok) throw new Error(res.status);
  posts = (await res.json()).filter((r) => r.document).map(({ document: d }) => {
    const v = (k) => d.fields[k]?.stringValue || "";
    const when = new Date(d.fields.createdAt?.timestampValue || 0);
    const words = v("contentHtml").replace(/<[^>]*>/g, " ").split(/\s+/).length;
    return { url: `/blog/${encodeURIComponent(v("slug") || d.name.split("/").pop())}`, title: v("title") || "Untitled", excerpt: v("excerpt"),
      category: v("category") || "Article", image: v("imageUrl"), date: when.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
      time: when.getTime(), read: `${Math.max(1, Math.ceil(words / 220))} min read` };
  }).sort((a, b) => b.time - a.time);
  render();
}
if (posts.length) render();
else loadDirect().catch((e) => { console.error(e); $("#empty-state").textContent = "Posts could not be loaded. Please refresh."; $("#empty-state").classList.remove("hidden"); });
