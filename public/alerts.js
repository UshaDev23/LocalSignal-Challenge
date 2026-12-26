function locateOnce(e) {
  const button = e.currentTarget,
    message = $("error"),
    km = document.querySelector("dialog [name=km]");
  const failed = () => {
    button.disabled = false;
    message.textContent =
      "Location unavailable. Check permissions or choose a neighbourhood.";
  };
  if (!navigator.geolocation) return failed();
  button.disabled = true;
  message.textContent = "Finding your area...";
  navigator.geolocation.getCurrentPosition(
    ({ coords }) => {
      if (!button.isConnected || !modal.open) return;
      if (Math.abs(coords.latitude) > 85) return failed();
      center = [coords.latitude, coords.longitude].map((n) =>
        Number(n.toFixed(3)),
      );
      areaName = "Device area";
      localStorage.radius = radius = Number(km.value);
      home();
      render();
    },
    failed,
    { timeout: 10000, maximumAge: 60000 },
  );
}

function alertItems(snapshot) {
  const categories = JSON.parse(localStorage.alertCategories || "[0,1,3,6]");
  const changes = snapshot.updates || [];
  const reviewed = new Set(changes.map((r) => r.id));
  const initial = snapshot.reports
    .filter((r) => !reviewed.has(r.id))
    .map((r) => ({ ...r, status: "new" }));
  return [...changes, ...initial]
    .filter(
      (r) => age(r) < 360 && categories.includes(r.type) && dist(r) <= radius,
    )
    .map((r) => ({ ...r, key: [r.id, r.status, r.time].join("-") }))
    .sort((a, b) => b.time - a.time);
}
function readKeys() {
  return new Set(JSON.parse(localStorage.readAlerts || "[]"));
}
function updateBell() {
  const seen = readKeys();
  const count = alertItems(data).filter((r) => !seen.has(r.key)).length;
  $("bell").classList.toggle("new", count > 0);
  $("bell").title = count ? count + " unread alerts" : "Nearby alerts";
  if (modal.open && $("alertList")) drawAlerts();
}
const eventLabels = {
  new: "Reported",
  verified: "Verified",
  disputed: "Disputed",
  resolved: "Resolved",
};
function drawAlerts() {
  const rows = alertItems(data),
    seen = readKeys();
  const unread = rows.filter((r) => !seen.has(r.key));
  $("readAll").disabled = !unread.length;
  $("alertCount").textContent =
    unread.length + " unread" + (online ? "" : " · Offline snapshot");
  function mark(items) {
    for (const r of items) seen.add(r.key);
    localStorage.readAlerts = JSON.stringify([...seen].slice(-1000));
    updateBell();
  }
  $("readAll").onclick = () => mark(rows);
  const list = $("alertList");
  list.textContent = rows.length
    ? ""
    : "No matching alerts in the last six hours.";
  for (const r of rows) {
    const button = document.createElement("button");
    button.className = "card";
    button.innerHTML = `<div class="copy"><small>${seen.has(r.key) ? "Read" : "Unread"} &middot; ${eventLabels[r.status]} &middot; ${ago(r)}</small><b>${esc(r.title)}</b><p>${esc(r.place)} &middot; ${dist(r).toFixed(1)} km</p></div>`;
    button.onclick = () => {
      mark([r]);
      if (data.reports.some((item) => item.id === r.id)) detail(r.id);
      else
        show(
          "Resolved",
          `<p>${esc(r.title)} &middot; ${esc(r.place)}</p><p>Resolved in the demo on ${new Date(r.time).toLocaleString()}.</p><button class="box" onclick="alerts()">Back to alerts</button>`,
        );
    };
    list.append(button);
  }
}
function alerts() {
  show(
    "Nearby alerts",
    `<p>Demo only &middot; ${esc(areaName)} &middot; ${radius} km</p>
    <button class="box" onclick="area()">Change area</button>
    <button class="box" onclick="alertSettings()">Preferences</button>
    <p>Latest update per incident in the last six hours.</p>
    <div class="alertBar"><strong id="alertCount"></strong><button class="box" id="readAll">Mark all read</button></div>
    <div id="alertList"></div>`,
  );
  drawAlerts();
}
function alertSettings() {
  const selected = JSON.parse(localStorage.alertCategories || "[0,1,3,6]");
  form(
    "Alert preferences",
    `<label>Map and alert radius (km)<select name="km">${opts([1, 2, 3, 5, 10], radius)}</select></label>
    <fieldset><legend>Categories</legend>${names.map((name, i) => `<label class="reveal"><input type="checkbox" name="cat${i}" ${selected.includes(i) ? "checked" : ""}>${name}</label>`).join("")}</fieldset>
    <label class="reveal"><input type="checkbox" name="desktop" ${localStorage.notify === "on" ? "checked" : ""}>Browser notifications while open</label>
    <small>Saved on this browser. Demo alerts may appear on your lock screen.</small>`,
    "Save preferences",
    async (fields) => {
      const enabled =
        fields.desktop &&
        window.Notification &&
        navigator.serviceWorker &&
        (await Notification.requestPermission()) === "granted";
      localStorage.notify = enabled ? "on" : "off";
      localStorage.alertCategories = JSON.stringify(
        names.map((_, i) => i).filter((i) => fields["cat" + i]),
      );
      localStorage.radius = radius = Number(fields.km);
      render();
      if (fields.desktop && !enabled) {
        document.querySelector("[name=desktop]").checked = false;
        throw Error(
          "Preferences saved. Browser notifications blocked or unavailable. In-app alerts still work.",
        );
      }
      alerts();
    },
  );
}
function notifyChanges(previous) {
  if (
    localStorage.notify !== "on" ||
    window.Notification?.permission !== "granted" ||
    !navigator.serviceWorker
  )
    return;
  const prior = new Set(alertItems(previous).map((r) => r.key));
  const sent = new Set(JSON.parse(localStorage.sentAlerts || "[]"));
  for (const r of alertItems(data)) {
    if (prior.has(r.key) || sent.has(r.key)) continue;
    sent.add(r.key);
    navigator.serviceWorker.ready
      .then((reg) =>
        reg.showNotification("Demo · " + eventLabels[r.status], {
          body: r.title + " · " + r.place,
          tag: "incident-" + r.id,
        }),
      )
      .catch(() => {});
  }
  localStorage.sentAlerts = JSON.stringify([...sent].slice(-1000));
}
