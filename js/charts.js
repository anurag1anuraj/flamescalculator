(function () {
  function render() {
    if (!window.Chart) return;
    document.querySelectorAll(".article-interactive-chart").forEach(function (wrapper) {
      if (wrapper.dataset.rendered === "true") return;
      var rows = [];
      try { rows = JSON.parse(wrapper.dataset.chartRows || "[]"); } catch (_) {}
      if (!rows.length) return;
      var canvas = wrapper.querySelector("canvas") || document.createElement("canvas");
      if (!canvas.parentNode) wrapper.appendChild(canvas);
      var type = wrapper.dataset.chartType || "bar";
      var title = wrapper.dataset.chartTitle || "";
      var color = wrapper.dataset.chartColor || "#829c25";
      var suffix = wrapper.dataset.chartSuffix || "";
      var pie = type === "pie" || type === "doughnut";
      wrapper.style.backgroundColor = wrapper.dataset.chartBg || "#ffffff";
      canvas.style.width = "100%"; canvas.style.height = "100%";
      var palette = [color, "#e76f51", "#2a9d8f", "#e9c46a", "#6c63ff", "#f28482"];
      new Chart(canvas, {
        type: type,
        data: { labels: rows.map(function (r) { return r.label; }), datasets: [{
          label: "Collection", data: rows.map(function (r) { return r.value; }),
          backgroundColor: pie ? rows.map(function (_, i) { return palette[i % 6]; }) : color,
          borderColor: color, borderWidth: 2, tension: .35 }] },
        options: { responsive: true, maintainAspectRatio: false, interaction: { mode: "nearest", intersect: true },
          plugins: { legend: { display: pie }, title: { display: !!title, text: title },
            tooltip: { callbacks: { title: function (items) { return items.length ? items[0].label : ""; },
              label: function (item) { return Number(item.raw).toLocaleString() + suffix; } } } } }
      });
      wrapper.dataset.rendered = "true";
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", render); else render();
})();
