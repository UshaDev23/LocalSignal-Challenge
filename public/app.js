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
let center = JSON.parse(localStorage.center || "[13.0067,80.2565]"),
  areaName = localStorage.area || "Adyar, Chennai",
  radius = +(localStorage.radius || 5),
  type = -1,
  statusFilter = "All",
  data = JSON.parse(localStorage.cache || '{"reports":[],"board":[]}'),
  online = false;
const map = L.map("map", { zoomControl: false }).setView(center, 14),
  markers = L.layerGroup().addTo(map),
  line = L.layerGroup().addTo(map);
const tiles = L.tileLayer(
  "https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png",
  {
    maxZoom: 19,
    attribution:
      '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> © <a href="https://carto.com/attributions">CARTO</a>',
  },
).addTo(map);
tiles.on(
  "tileerror",
  () => ($("note").textContent = "Demo · Map tiles unavailable"),
);
tiles.on(
  "tileload",
  () => ($("note").textContent = "Demo data · Not for emergencies"),
);
const pos = (r) => [r.lat, r.lng],
  dist = (r) => map.distance(center, pos(r)) / 1000,
  age = (r) => Math.max(0, Math.floor((Date.now() - r.time) / 60000)),
  ago = (r) =>
    age(r) < 1
      ? "Just now"
      : age(r) < 60
        ? age(r) + " min ago"
        : Math.floor(age(r) / 60) + " h ago";
function nearby() {
  return data.reports
    .filter((r) => dist(r) <= radius && age(r) < 360)
    .sort((a, b) => b.time - a.time);
}
function badge(r) {
  return r.verified
    ? `<span class="badge">${icon("badge-check")} Verified</span>`
    : `<span class="badge pending">${icon("clock")} Unverified</span>`;
}
function card(r) {
  return `<button class="card" onclick="detail(${r.id})"><span class="icon" style="color:${colors[r.type]}">${icon(icons[r.type])}</span><div class="copy"><b>${esc(r.title)}</b><p>${esc(r.place)}</p><div class="meta">${badge(r)} ${ago(r)} · ${dist(r).toFixed(1)} km</div></div>${icon("chevron-right")}</button>`;
}
function render() {
  $("location").innerHTML =
    icon("map-pin") +
    esc(areaName) +
    " · " +
    radius +
    " km " +
    icon("chevron-down");
  $("live").textContent = online ? "Live demo" : "Offline";
  $("layers").innerHTML = ["All", ...names]
    .map(
      (n, i) =>
        `<button class="${type === i - 1 ? "chosen" : ""}" onclick="selectLayer(${i - 1})"><span style="display:flex;color:${type === i - 1 ? "white" : colors[i - 1] || "inherit"}">${icon(icons[i - 1] || "layers")}</span>${n}</button>`,
    )
    .join("");
  let rows = nearby().filter(
    (r) =>
      (type < 0 || r.type === type) &&
      (statusFilter === "All" ||
        r.verified === (statusFilter === "Verified")) &&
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
  $("bell").classList.toggle(
    "new",
    warnings().some((r) => r.time > +(localStorage.read || 0)),
  );
  paint();
}
function resetFilters() {
  type = -1;
  statusFilter = "All";
  $("query").value = "";
  render();
}
$("query").oninput = $("sort").onchange = render;
function home() {
  modal.close();
  line.clearLayers();
  map.setView(center, 14);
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
    `${badge(r)} · ${names[r.type]}<p>${esc(r.place)} · ${dist(r).toFixed(1)} km<br>First reported ${ago(r)} · ${new Date(r.time).toLocaleString()}</p>${esc(r.description)}<p>Source — ${esc(r.source)} · ${r.count} submission(s)${r.lastRepeat ? "<br>Last repeat " + new Date(r.lastRepeat).toLocaleString() + ". Repeats do not refresh this report." : ""}</p><b>Demo trust score ${Math.max(0, (r.verified ? 95 : 40) - Math.floor(age(r) / 30) * 5)}/100</b><p>Based on sample verification status and age. No independent verification.</p><button class="primary" onclick="home();map.setView([${pos(r)}],16)">Show on map</button>`,
  );
}
const opts = (list, current) =>
  list
    .map((n) => `<option ${n == current ? "selected" : ""}>${n}</option>`)
    .join("");
function form(title, fields, submit, fn) {
  show(
    title,
    `<form>${fields}<small id="error"></small><button class="primary">${submit}</button></form>`,
  );
  document.querySelector("form").onsubmit = async (e) => {
    e.preventDefault();
    e.submitter.disabled = true;
    try {
      await fn(Object.fromEntries(new FormData(e.target)));
    } catch (err) {
      if ($("error")) $("error").textContent = err.message;
    } finally {
      e.submitter.disabled = false;
    }
  };
}
function filters() {
  form(
    "Filter reports",
    `<label>Verification<select name="state">${opts(["All", "Verified", "Unverified"], statusFilter)}</select></label><label>Category<select name="layer">${opts(["All", ...names], names[type])}</select></label>`,
    "Apply filters",
    (b) => {
      statusFilter = b.state;
      type = names.indexOf(b.layer);
      modal.close();
      render();
    },
  );
}
const areas = {
  "Adyar, Chennai": [13.0067, 80.2565],
  "Besant Nagar": [13.001, 80.269],
  Kotturpuram: [13.02, 80.242],
  Thiruvanmiyur: [12.987, 80.264],
};
function area() {
  form(
    "Choose your area",
    `<label>Neighbourhood<select name="place">${opts([...Object.keys(areas), "Map centre"], areaName)}</select></label><label>Radius (km)<select name="km">${opts([1, 2, 3, 5, 10], radius)}</select></label>`,
    "Update area",
    (b) => {
      center = areas[b.place] || [map.getCenter().lat, map.getCenter().lng];
      localStorage.center = JSON.stringify(center);
      localStorage.area = areaName = b.place;
      localStorage.radius = radius = +b.km;
      home();
      render();
    },
  );
}
const fields =
  '<label>Title<input required maxlength="80" name="title"></label><label>Location name<input required maxlength="70" name="place"></label><label>Details<textarea maxlength="250" name="description"></textarea></label>';
function report(p = map.getCenter()) {
  if (!canPost(() => report(p))) return;
  form(
    "Report incident",
    `<small>Demo only. Do not include personal information.</small><label>Category<select name="category">${opts(names)}</select></label>${fields}<label>Source<select name="source">${opts(["Community", "WhatsApp", "Local news", "Phone", "Social media"])}</select></label><small>Pin at ${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}. Pan before opening or right-click the map to change it.</small>`,
    "Submit unverified report",
    async (b) => {
      const reportId = await save({
        ...b,
        type: names.indexOf(b.category),
        lat: p.lat,
        lng: p.lng,
      });
      resetFilters();
      modal.close();
      detail(reportId);
    },
  );
}
map.on("contextmenu", (e) => report(e.latlng));
function help() {
  show(
    "Help board",
    `<button class="primary" onclick="postHelp()">+ Post request or offer</button>${data.board.map((b, i) => `<button class="card" onclick="match(${i})"><div class="copy"><span class="badge ${b.kind === "Need" ? "pending" : ""}">${b.kind} · ${esc(b.resource)}</span><p>${esc(b.place)} · ${ago(b)}</p><b>${esc(b.title)}</b></div>${icon("chevron-right")}</button>`).join("")}`,
  );
  const snapshot = data.board;
  window.match = (i) => {
    const b = snapshot[i];
    show(
      esc(b.title),
      `${esc(b.place)} · ${esc(b.description)}<h3 style="margin-top:22px">Matching ${b.kind === "Need" ? "offers" : "requests"}</h3>${
        snapshot
          .filter((x) => x.kind !== b.kind && x.resource === b.resource)
          .map(
            (x) =>
              `<p>${esc(x.title)} · ${esc(x.place)}<br>${esc(x.description)}</p>`,
          )
          .join("") || "<p>No matches yet.</p>"
      }<button onclick="help()">Back to board</button>`,
    );
  };
}
function postHelp() {
  if (!canPost(postHelp)) return;
  form(
    "Post to help board",
    `<small>Public demo. Omit private details.</small><select name="kind">${opts(["Need", "Offer"])}</select><select name="resource">${opts(["Water", "Food", "Shelter", "Transport", "Volunteers", "Medical"])}</select>${fields}`,
    "Post",
    async (b) => {
      await save(b);
      help();
    },
  );
}
function warnings() {
  return nearby().filter((r) => [0, 1, 3, 6].includes(r.type));
}
function alerts() {
  localStorage.read = Date.now();
  $("bell").classList.remove("new");
  show(
    "Nearby alerts",
    `<p>${esc(areaName)} · ${radius} km · Demo hazards</p><button class="box" onclick="enable()">${localStorage.notify === "on" ? "Disable" : "Enable"} desktop alerts while open</button>${warnings().map(card).join("") || "<p>No current alerts.</p>"}`,
  );
}
async function enable() {
  if (localStorage.notify === "on") localStorage.notify = "off";
  else if (
    window.Notification &&
    (await Notification.requestPermission()) === "granted"
  )
    localStorage.notify = "on";
  else return alert("Notifications unavailable or blocked.");
  alerts();
}
async function sync(body) {
  const res = await fetch(
    "/api",
    body
      ? {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(await accountHeaders()),
          },
          body: JSON.stringify(body),
        }
      : {},
  );
  if (res.status === 401) throw Error("Log in again to post.");
  if (!res.ok) throw Error("Check your input and connection.");
  const next = await res.json(),
    last = Math.max(0, ...data.reports.map((r) => r.time));
  data = next;
  online = true;
  localStorage.cache = JSON.stringify(data);
  render();
  if (last && localStorage.notify === "on")
    for (const r of warnings().filter((x) => x.time > last))
      navigator.serviceWorker?.ready.then((reg) =>
        reg.showNotification("Demo alert", {
          body: r.title + " · " + r.place,
          tag: String(r.id),
        }),
      );
  return next.reportId;
}
async function save(b) {
  try {
    return await sync(b);
  } catch (err) {
    if (err.message.includes("Log in")) throw err;
    throw Error(
      "Could not confirm submission. Check fields and server connection.",
    );
  }
}
function refresh() {
  sync().catch(() => {
    online = false;
    render();
  });
}
render();
refresh();
setInterval(refresh, 15000);
if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js");
function routes() {
  const targets = nearby().filter((r) => [2, 4, 5].includes(r.type));
  if (!targets.length) return show("Routes", "No nearby destinations.");
  form(
    "Compare routes",
    `<p>Demo only. Never use for navigation. Sends area centre and destination coordinates to the public OSRM driving router. Checks returned alternatives for flood, obstruction and other incident pins within 150 m. Reports may be incomplete.</p><label>From ${esc(areaName)} to<select name="id">${targets.map((r) => `<option value="${r.id}">${esc(r.place)}</option>`).join("")}</select></label>`,
    "Check alternatives",
    async (b) => {
      const end = targets.find((r) => r.id == b.id);
      let result;
      try {
        result = await (
          await fetch(
            `https://router.project-osrm.org/route/v1/driving/${center[1]},${center[0]};${end.lng},${end.lat}?alternatives=true&overview=full&geometries=geojson`,
            { signal: AbortSignal.timeout(10000) },
          )
        ).json();
      } catch {
        throw Error("Routing service unavailable.");
      }
      if (!modal.open || !$("error")) return;
      const hazards = data.reports.filter(
        (r) => [0, 1, 6].includes(r.type) && age(r) < 360,
      );
      const project = (p) => L.CRS.EPSG3857.project(L.latLng(p));
      const path = result.routes?.find((route) => {
        const pts = route.geometry.coordinates.map(([x, y]) => project([y, x]));
        return !hazards.some((r) =>
          pts.some(
            (p, i) =>
              i &&
              L.LineUtil.pointToSegmentDistance(
                project(pos(r)),
                pts[i - 1],
                p,
              ) < 160,
          ),
        );
      });
      if (!path) throw Error("No returned path passed the hazard check.");
      home();
      resetFilters();
      const route = L.geoJSON(path.geometry, {
        color: "#324fee",
        weight: 6,
      }).addTo(line);
      map.fitBounds(route.getBounds(), { padding: [65, 90] });
      L.popup()
        .setLatLng(pos(end))
        .setContent(
          "Demo only · " +
            (path.distance / 1000).toFixed(1) +
            " km<br>Safety unknown. Do not navigate.",
        )
        .openOn(map);
    },
  );
}

function selectLayer(n) {
  type = n;
  render();
}
