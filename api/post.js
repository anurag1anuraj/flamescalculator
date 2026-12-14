const db = require("../lib/firestore");
const { BASE_URL, toDate, articlePage, notFoundPage } = require("../lib/render");

module.exports = async (req, res) => {
  const slug = String(req.query.slug || "").trim();

  // Old links: /blog.html?slug=abc  ->  permanent redirect to /blog/abc
  if (req.query.legacy === "1") {
    res.statusCode = slug ? 301 : 302;
    res.setHeader("Location", slug ? `${BASE_URL}/blog/${encodeURIComponent(slug)}` : `${BASE_URL}/`);
    return res.end();
  }

  try {
    let post = null;
    if (slug) {
      const bySlug = await db.collection("posts")
        .where("slug", "==", slug).where("status", "==", "published").limit(1).get();
      if (!bySlug.empty) post = { id: bySlug.docs[0].id, ...bySlug.docs[0].data() };

      // Older posts whose document ID is the URL
      if (!post) {
        const byId = await db.collection("posts").doc(slug).get();
        if (byId.exists && byId.data().status === "published") post = { id: byId.id, ...byId.data() };
      }
    }

    res.setHeader("Content-Type", "text/html; charset=utf-8");
    if (!post) {
      res.statusCode = 404;
      res.setHeader("Cache-Control", "public, s-maxage=60");
      return res.end(notFoundPage());
    }
    const latest = await db.collection("posts").where("status", "==", "published").select("title", "slug", "createdAt").get();
    const more = latest.docs.map((d) => ({ id: d.id, ...d.data() })).filter((p) => p.id !== post.id)
      .sort((a, b) => (toDate(b.createdAt)?.getTime() || 0) - (toDate(a.createdAt)?.getTime() || 0)).slice(0, 2);
    res.statusCode = 200;
    res.setHeader("Cache-Control", "public, s-maxage=300, stale-while-revalidate=600");
    return res.end(articlePage(post, more));
  } catch (error) {
    console.error("Article render failed:", error);
    res.statusCode = 500;
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    return res.end("Unable to load this article right now.");
  }
};
