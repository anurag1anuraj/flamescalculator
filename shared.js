export const ADMIN_UID = "hP1m3HqRyvQx0MwQLRPfItgThtl1";

export function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

export function slugify(value = "") {
  return String(value).toLowerCase().normalize("NFC")
    .replace(/[^\p{L}\p{M}\p{N}\u200c\u200d\s-]/gu, "")
    .trim()
    .replace(/[\s-]+/g, "-")
    .slice(0, 100)
    .replace(/^-+|-+$/g, "") || "article";
}

export function formatDate(value) {
  if (!value) return "Recently";
  const date = typeof value.toDate === "function" ? value.toDate() : new Date(value);
  return Number.isNaN(date.getTime()) ? "Recently" : date.toLocaleDateString(undefined, {
    year: "numeric", month: "short", day: "numeric"
  });
}

export function setupMenu() {
  const toggle = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".primary-nav, .main-nav");
  if (!toggle || !nav) return;
  toggle.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(open));
    toggle.textContent = open ? "×" : "☰";
  });
  nav.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => {
    nav.classList.remove("open");
    toggle.setAttribute("aria-expanded", "false");
    toggle.textContent = "☰";
  }));
}

export function plainTextFromHtml(html = "") {
  const doc = new DOMParser().parseFromString(html, "text/html");
  return (doc.body.textContent || "").replace(/\s+/g, " ").trim();
}
