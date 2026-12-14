const fs = require("fs");
const path = require("path");
const db = require("../lib/firestore");
const { esc, toDate, cardHtml, cardData, FOOTER } = require("../lib/render");

const PAGE_SIZE = 9;

module.exports = async (req, res) => {
  try {
    const template = fs.readFileSync(path.join(process.cwd(), "templates", "home.html"), "utf8");
    const snapshot = await db.collection("posts").where("status", "==", "published").get();
    const posts = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    const time = (p) => { const d = toDate(p.createdAt); return d ? d.getTime() : 0; };
    posts.sort((a, b) => time(b) - time(a));

    const data = posts.map(cardData);
    const [lead, ...rest] = data;
    const hero = lead ? `<section class="hero"><a class="lead" href="${lead.url}"><span class="tag">${esc(lead.category)}</span><h1>${esc(lead.title)}</h1><span>${esc(lead.excerpt)}</span><small>${esc(lead.date)} · ${lead.read}</small></a><div class="side"><h2>Also new</h2>${rest.slice(0, 3).map((p, i) => `<a href="${p.url}"><b>0${i + 1}</b>${esc(p.title)}</a>`).join("")}</div></section>` : "";
    const fill = { FOOTER, HERO: hero,
      POSTS: data.slice(0, PAGE_SIZE).map(cardHtml).join("") || "<p>New stories are coming soon.</p>",
      DATA: JSON.stringify(data).replace(/</g, "\\u003c") };
    const html = template.replace(/<!--(FOOTER|HERO|POSTS|DATA)-->/g, (_, key) => fill[key]);

    res.statusCode = 200;
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=600");
    return res.end(html);
  } catch (error) {
    console.error("Home render failed:", error);
    res.statusCode = 500;
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    return res.end("Unable to load the home page right now.");
  }
};
