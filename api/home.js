const fs = require("fs");
const path = require("path");
const db = require("../lib/firestore");
const { toDate, cardHtml } = require("../lib/render");

const PAGE_SIZE = 9;

module.exports = async (req, res) => {
  try {
    const template = fs.readFileSync(path.join(process.cwd(), "templates", "home.html"), "utf8");
    const snapshot = await db.collection("posts").where("status", "==", "published").get();
    const posts = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    const time = (p) => { const d = toDate(p.createdAt); return d ? d.getTime() : 0; };
    posts.sort((a, b) => time(b) - time(a));

    const cards = posts.slice(0, PAGE_SIZE).map(cardHtml).join("");
    const count = `${posts.length} ${posts.length === 1 ? "story" : "stories"} to explore`;
    const html = template
      .replace("<!--POSTS-->", cards || '<p class="muted">New stories are coming soon.</p>')
      .replace("<!--COUNT-->", count);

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
