const $ = (id) => document.getElementById(id),
  modal = document.querySelector("dialog"),
  esc = (s) =>
    String(s)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;"),
  icon = (name) => `<i data-lucide="${name}"></i>`,
  paint = () => lucide.createIcons();
const names = [
    "Flooding",
    "Roadblocks",
    "Shelters",
    "Power",
    "Supplies",
    "Hospitals",
    "Other",
  ],
  icons = [
    "waves",
    "construction",
    "house",
    "zap",
    "glass-water",
    "hospital",
    "triangle-alert",
  ],
  colors = [
    "#1976eb",
    "#ef484e",
    "#14a372",
    "#ef9c0b",
    "#8056d9",
    "#009dac",
    "#596477",
  ];

const center = [13.0067, 80.2565];
let type = -1,
  data = { reports: [], board: [] };
const map = L.map("map", { zoomControl: false }).setView(center, 14),
  markers = L.layerGroup().addTo(map),
  line = L.layerGroup().addTo(map);
const tiles = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution:
    '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
}).addTo(map);
const missingTiles = new Set();
function mapNotice() {
  $("note").textContent =
    "Demo data · Not for emergencies" +
    (missingTiles.size ? " · Map incomplete" : "");
}
tiles.on("tileerror", ({ tile }) => {
  missingTiles.add(tile);
  mapNotice();
});
tiles.on("tileunload tileload", ({ tile }) => {
  if (missingTiles.delete(tile)) mapNotice();
});
window.addEventListener("online", () => {
  if (missingTiles.size) tiles.redraw();
});
const pos = (r) => [r.lat, r.lng],
  dist = (r) => map.distance(center, pos(r)) / 1000,
  age = (r) => Math.max(0, Math.floor((data.time - r.time) / 60000)),
  ago = (r) =>
    age(r) < 1
      ? "Just now"
      : age(r) < 60
        ? age(r) + " min ago"
        : Math.floor(age(r) / 60) + " h ago";
function nearby() {
  return [...data.reports].sort((a, b) => b.time - a.time);
}
function badge(r) {
  if (r.status === "disputed")
    return `<span class="badge disputed">${icon("flag")} Disputed</span>`;
  return r.verified
    ? `<span class="badge">${icon("badge-check")} Verified</span>`
    : `<span class="badge pending">${icon("clock")} Unverified</span>`;
}
function card(r) {
  return `<button class="card" onclick="detail(${r.id})"><span class="icon" style="color:${colors[r.type]}">${icon(icons[r.type])}</span><div class="copy"><b>${esc(r.title)}</b><p>${esc(r.place)}</p><div class="meta">${badge(r)} ${ago(r)} · ${dist(r).toFixed(1)} km</div></div>${icon("chevron-right")}</button>`;
}
function render() {
  $("layers").innerHTML = ["All", ...names]
    .map(
      (n, i) =>
        `<button class="${type === i - 1 ? "chosen" : ""}" onclick="selectLayer(${i - 1})"><span style="display:flex;color:${type === i - 1 ? "white" : colors[i - 1] || "inherit"}">${icon(icons[i - 1] || "layers")}</span>${n}</button>`,
    )
    .join("");
  let rows = nearby().filter(
    (r) =>
      (type < 0 || r.type === type) &&
      [r.title, r.place, names[r.type]]
        .join(" ")
        .toLowerCase()
        .includes($("query").value.toLowerCase()),
  );
  if ($("sort").selectedIndex === 1) rows.sort((a, b) => dist(a) - dist(b));
  if ($("sort").selectedIndex === 2)
    rows.sort((a, b) => b.verified - a.verified);
  $("total").textContent = rows.length + " reports";
  $("feed").innerHTML =
    rows.map(card).join("") ||
    '<center><p>No matching reports within this area.</p><button onclick="resetFilters()">Clear filters</button></center>';
  markers.clearLayers();
  L.marker(center, {
    icon: L.divIcon({ className: "dot", iconSize: [19, 19] }),
  })
    .addTo(markers)
    .bindTooltip("Area centre");
  rows.forEach((r) =>
    L.marker(pos(r), {
      icon: L.divIcon({
        className: "",
        html: `<div class="pin" style="background:${colors[r.type]}">${icon(icons[r.type])}</div>`,
        iconSize: [38, 44],
        iconAnchor: [19, 43],
      }),
    })
      .addTo(markers)
      .on("click", () => detail(r.id))
      .bindTooltip(esc(r.title)),
  );
  paint();
}
function selectLayer(index) {
  type = index;
  render();
}
function resetFilters() {
  type = -1;
  $("query").value = "";
  render();
}
$("query").oninput = $("sort").onchange = render;
function home() {
  modal.close();
  line.clearLayers();
  if (data.reports.length)
    map.fitBounds(data.reports.map(pos), {
      paddingTopLeft: [42, 104],
      paddingBottomRight: [42, 90],
      maxZoom: 14,
    });
  document.body.classList.remove("list");
  $("mobile").textContent = "View reports";
  map.invalidateSize();
}
function show(title, html) {
  $("panel").innerHTML = "<h2>" + title + "</h2>" + html;
  modal.showModal();
  modal.scrollTop = 0;
  paint();
}
function detail(id) {
  const r = data.reports.find((x) => x.id === id);
  show(
    esc(r.title),
    `${badge(r)} · ${names[r.type]}<p>${esc(r.place)} · ${dist(r).toFixed(1)} km<br>First reported ${ago(r)} · ${clock(r.time)}</p>${esc(r.description)}<p>Source — ${esc(r.source)} · ${r.count} submission(s)${r.lastRepeat ? "<br>Last repeat " + clock(r.lastRepeat) + ". The original report is still 36 minutes old at 10:00 IST. The forward adds no points." : ""}</p><b>Fictional demo score ${Math.max(0, (r.verified ? 95 : 40) - Math.floor(age(r) / 30) * 5)}/100</b><p>Based on sample verification status and age. No independent verification.</p><button class="primary" onclick="home();map.setView([${pos(r)}],16)">Show on map</button>`,
  );
}
function clock(t) {
  return (
    new Date(t).toLocaleTimeString("en-GB", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
    }) + " IST"
  );
}
function help() {
  show(
    "Sample help board",
    "<p>Fictional examples only. No requests are sent.</p>" +
      data.board
        .map(
          (b) =>
            `<section class="box"><b>${esc(b.kind)} &middot; ${esc(b.resource)}</b><p>${esc(b.title)} &middot; ${esc(b.place)}</p></section>`,
        )
        .join(""),
  );
}
fetch("/demo/sample.json", { credentials: "omit" })
  .then((res) => res.json())
  .then((snapshot) => {
    data = snapshot;
    render();
    home();
  })
  .catch(() => {
    $("note").textContent = "Fictional demo unavailable. Reload to retry.";
  });
