import { db } from "./firebase.js";
import { collection, getDocs, query, where } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { escapeHtml, formatDate, setupMenu } from "./shared.js";

const grid = document.querySelector("#posts-grid");
const empty = document.querySelector("#empty-state");
const clearFilter = document.querySelector("#clear-filter");
const searchInput = document.querySelector("#site-search");
const sortSelect = document.querySelector("#sort-posts");
const countLabel = document.querySelector("#results-count");
const pagination = document.querySelector("#pagination");
const pageSize = 9;
let allPosts = [], activeCategory = "All", currentPage = 1, searchTerm = "";
document.querySelector("#year").textContent = new Date().getFullYear();
setupMenu();

function postUrl(post) { return `blog.html?slug=${encodeURIComponent(post.slug || post.id)}`; }
function imageMarkup(post) {
  return post.imageUrl
    ? `<img src="${escapeHtml(post.imageUrl)}" alt="${escapeHtml(post.title)}" loading="lazy" onerror="this.parentElement.classList.add('no-image');this.remove()">`
    : `<div class="card-image-fallback"><span>FLAMES</span><i>↗</i></div>`;
}
function dateValue(post) { return post.createdAt?.toMillis ? post.createdAt.toMillis() : new Date(post.createdAt || 0).getTime(); }
function safeArticleHtml(html = "") {
  const parsed = new DOMParser().parseFromString(html, "text/html");
  parsed.querySelectorAll("script,style,object,embed,form,svg,math").forEach(node => node.remove());
  parsed.querySelectorAll("iframe").forEach(frame => {
    try {
      const url = new URL(frame.getAttribute("src") || "");
      if (url.hostname !== "www.youtube-nocookie.com" || !/^\/embed\/[A-Za-z0-9_-]{11}$/.test(url.pathname)) { frame.remove(); return; }
      frame.setAttribute("title", "YouTube video"); frame.setAttribute("loading", "lazy"); frame.setAttribute("allowfullscreen", "");
    } catch (_) { frame.remove(); }
  });
  parsed.querySelectorAll("*").forEach(node => [...node.attributes].forEach(attr => {
    const value = attr.value.trim().toLowerCase();
    if (attr.name.toLowerCase().startsWith("on") || ((attr.name === "href" || attr.name === "src") && value.startsWith("javascript:"))) node.removeAttribute(attr.name);
  }));
  return parsed.body.innerHTML;
}
function renderInlineCharts(container) {
  if (!window.Chart) return;
  container.querySelectorAll(".article-interactive-chart").forEach(wrapper => {
    if (wrapper.dataset.rendered === "true") return;
    let rows = []; try { rows = JSON.parse(wrapper.dataset.chartRows || "[]"); } catch (_) {}
    if (!rows.length) return;
    const canvas = wrapper.querySelector("canvas") || document.createElement("canvas");
    if (!canvas.parentNode) wrapper.appendChild(canvas);
    const type = wrapper.dataset.chartType || "bar", color = wrapper.dataset.chartColor || "#829c25";
    const title = wrapper.dataset.chartTitle || "", suffix = wrapper.dataset.chartSuffix || "";
    wrapper.style.backgroundColor = wrapper.dataset.chartBg || "#ffffff";
    canvas.style.width = "100%"; canvas.style.height = "100%";
    const pie = type === "pie" || type === "doughnut";
    new Chart(canvas, { type, data: { labels: rows.map(row => row.label), datasets: [{ label: "Collection", data: rows.map(row => row.value), backgroundColor: pie ? rows.map((_, i) => [color,"#e76f51","#2a9d8f","#e9c46a","#6c63ff","#f28482"][i % 6]) : color, borderColor: color, borderWidth: 2, tension: .35 }] }, options: { responsive: true, maintainAspectRatio: false, interaction: { mode: "nearest", intersect: true }, plugins: { legend: { display: pie }, title: { display: !!title, text: title }, tooltip: { callbacks: { title(items) { return items.length ? items[0].label : ""; }, label(item) { return `${Number(item.raw).toLocaleString()}${suffix}`; } } } } } });
    wrapper.dataset.rendered = "true";
  });
}
function renderLatestPost(post) {
  const section = document.querySelector("#latest-blog"), root = document.querySelector("#latest-blog-content");
  if (!section || !root) return;
  if (!post) { section.hidden = true; return; }
  const title = post.title || "Untitled article";
  const author = post.author || "Flames Editorial", role = post.authorRole || (post.author ? "Guest Writer" : "Editorial Team");
  const html = post.contentHtml || post.content || "";
  const words = (new DOMParser().parseFromString(html, "text/html").body.textContent || "").trim().split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.ceil(words / 220));
  const image = post.imageUrl && post.imageUrl.trim()
    ? `<figure class="latest-cover"><img src="${escapeHtml(post.imageUrl)}" alt="${escapeHtml(title)}" loading="eager" onerror="this.closest('figure').remove()"></figure>` : "";
  root.innerHTML = `<header class="latest-header"><div class="latest-meta"><span class="latest-category">${escapeHtml(post.category || "Article")}</span><time>${escapeHtml(formatDate(post.createdAt))}</time><span>${minutes} min read</span></div><h2 class="latest-title">${escapeHtml(title)}</h2>${post.excerpt ? `<p class="latest-deck">${escapeHtml(post.excerpt)}</p>` : ""}<div class="latest-byline"><span class="author-avatar" aria-hidden="true">${escapeHtml(author.trim().charAt(0).toUpperCase())}</span><span><strong>${escapeHtml(author)}</strong><small>${escapeHtml(role)}</small></span></div></header>${image}<article class="article-content latest-body">${safeArticleHtml(html)}</article>`;
  const body = root.querySelector(".latest-body");
  body.querySelectorAll("table").forEach(table => { if (!table.parentElement?.classList.contains("article-table-wrap")) { const wrap = document.createElement("div"); wrap.className = "article-table-wrap"; table.parentNode.insertBefore(wrap, table); wrap.appendChild(table); } });
  section.hidden = false;
  renderInlineCharts(body);
}
function getFilteredPosts() {
  let posts = [...allPosts];
  if (activeCategory !== "All") posts = posts.filter(p => (p.category || "Article").toLowerCase() === activeCategory.toLowerCase());
  if (searchTerm) posts = posts.filter(p => `${p.title || ""} ${p.excerpt || ""} ${p.category || ""} ${p.content || ""}`.toLowerCase().includes(searchTerm));
  if (sortSelect.value === "oldest") posts.sort((a,b) => dateValue(a)-dateValue(b));
  else if (sortSelect.value === "title") posts.sort((a,b) => (a.title||"").localeCompare(b.title||""));
  else posts.sort((a,b) => dateValue(b)-dateValue(a));
  return posts;
}
function renderPagination(total) {
  pagination.innerHTML = ""; const pages = Math.ceil(total / pageSize);
  if (pages <= 1) return;
  const add = (label, page, disabled = false, active = false) => {
    const b = document.createElement("button"); b.textContent = label; b.disabled = disabled; if(active) b.className = "page-current";
    b.addEventListener("click", () => { currentPage = page; render(); document.querySelector("#blog").scrollIntoView({behavior:"smooth", block:"start"}); }); pagination.appendChild(b);
  };
  add("←", currentPage-1, currentPage===1);
  for(let p=1;p<=pages;p++) add(String(p),p,false,p===currentPage);
  add("→",currentPage+1,currentPage===pages);
}
function render() {
  const posts = getFilteredPosts(); const pages = Math.max(1,Math.ceil(posts.length/pageSize)); currentPage = Math.min(currentPage,pages);
  const visible = posts.slice((currentPage-1)*pageSize,currentPage*pageSize);
  grid.innerHTML = ""; empty.classList.toggle("hidden", posts.length > 0); grid.classList.toggle("hidden", posts.length === 0);
  countLabel.textContent = `${posts.length} ${posts.length === 1 ? "story" : "stories"}${activeCategory !== "All" ? ` in ${activeCategory}` : " to explore"}`;
  clearFilter.classList.toggle("hidden", activeCategory === "All" && !searchTerm);
  visible.forEach((post,index) => {
    const card = document.createElement("article"); card.className = "article-card";
    card.innerHTML = `<a class="article-image" href="${postUrl(post)}">${imageMarkup(post)}<span class="image-category">${escapeHtml(post.category || "Article")}</span><span class="image-arrow">↗</span></a><div class="article-card-body"><div class="article-meta"><time>${escapeHtml(formatDate(post.createdAt))}</time><span>•</span><span>${escapeHtml(post.readTime || "5 min read")}</span></div><h3><a href="${postUrl(post)}">${escapeHtml(post.title || "Untitled article")}</a></h3><p>${escapeHtml(post.excerpt || "Explore this story on Flames.")}</p><a class="author-link" href="${postUrl(post)}"><span class="author-avatar">${escapeHtml((post.author || "L").trim().charAt(0).toUpperCase())}</span><span>${escapeHtml(post.author || "Flames Editorial")}</span><span class="author-arrow">↗</span></a></div>`;
    grid.appendChild(card);
  });
  renderPagination(posts.length);
}
function setCategory(category) {
  activeCategory = category; currentPage = 1;
  document.querySelectorAll("[data-category]").forEach(b => b.classList.toggle("selected", b.dataset.category === category));
  render();
}
document.querySelectorAll("[data-category]").forEach(b => b.addEventListener("click", () => setCategory(b.dataset.category)));
document.querySelectorAll("[data-nav-category]").forEach(a => a.addEventListener("click", () => setCategory(a.dataset.navCategory)));
document.querySelectorAll("[data-topic]").forEach(a => a.addEventListener("click", () => setCategory(a.dataset.topic)));
searchInput.addEventListener("input", () => { searchTerm = searchInput.value.trim().toLowerCase(); currentPage = 1; render(); });
sortSelect.addEventListener("change", () => { currentPage = 1; render(); });
clearFilter.addEventListener("click", () => { searchInput.value = ""; searchTerm = ""; setCategory("All"); });
try {
  const postsQuery = query(collection(db, "posts"), where("status", "==", "published"));
  const snapshot = await getDocs(postsQuery);
  allPosts = snapshot.docs.map(doc => ({id:doc.id,...doc.data()}));
  allPosts.sort((a,b)=>dateValue(b)-dateValue(a));
  render();
  renderLatestPost(allPosts.find(p => p.status === "published"));
} catch(error) {
  grid.innerHTML = `<div class="load-error"><strong>Stories couldn’t load.</strong><p>Please check your internet connection and Firestore published-post read rules.</p></div>`;
  console.error("Flames articles failed to load:",error);
}
