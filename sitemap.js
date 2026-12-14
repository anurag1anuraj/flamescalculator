const db = require("../lib/firestore");
const { BASE_URL, esc, toDate } = require("../lib/render");

module.exports = async (req, res) => {
  try {
    // Only published posts belong in the public sitemap; drafts must never be exposed.
    const snapshot = await db.collection("posts").where("status", "==", "published").get();
    const urls = [
      { loc: `${BASE_URL}/` },
      { loc: `${BASE_URL}/about.html` },
      { loc: `${BASE_URL}/contact.html` },
      { loc: `${BASE_URL}/privacypolicy.html` },
      { loc: `${BASE_URL}/terms.html` }
    ];
    snapshot.forEach((document) => {
      const post = document.data();
      const slug = post.slug || document.id;
      const d = toDate(post.updatedAt || post.createdAt);
      urls.push({ loc: `${BASE_URL}/blog/${encodeURIComponent(slug)}`, lastmod: d ? d.toISOString().slice(0, 10) : null });
    });

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(({ loc, lastmod }) => `  <url><loc>${esc(loc)}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ""}</url>`).join("\n")}
</urlset>`;
    res.setHeader("Content-Type", "application/xml; charset=utf-8");
    res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=600");
    return res.status(200).send(xml);
  } catch (error) {
    console.error("Sitemap generation failed:", error);
    return res.status(500).send("Unable to generate sitemap. Check Firebase service account configuration.");
  }
};
