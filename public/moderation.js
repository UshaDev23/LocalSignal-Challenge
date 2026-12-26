async function adminButton(container) {
  try {
    const res = await fetch("/api/me/role", {
      headers: await accountHeaders(),
      cache: "no-store",
    });
    if (!res.ok || !(await res.json()).admin || !container.isConnected) return;
    const button = document.createElement("button");
    button.className = "box";
    button.textContent = "Admin dashboard";
    button.onclick = () => dashboard();
    container.insertBefore(button, $("loading"));
  } catch {
    if (container.isConnected)
      $("loading").textContent = "Connect to check admin access.";
  }
}

async function dashboard(filter = "unverified") {
  const id = member.id;
  show(
    "Admin dashboard",
    '<div id="privateAccount"><button class="auth-switch" id="returnAccount">Back to account</button><p>Sample data only. No emergency dispatch or safety guarantee.</p><div id="reviews"></div><p role="status" id="reviewMessage">Loading incidents...</p></div>',
  );
  $("returnAccount").onclick = () => account();
  const list = $("reviews"),
    message = $("reviewMessage");
  const active = () => list.isConnected && modal.open && member?.id === id;
  try {
    const res = await fetch("/api/me/admin", {
      headers: await accountHeaders(),
      cache: "no-store",
    });
    if (!res.ok) throw Error();
    const rows = await res.json();
    if (!active()) return;
    message.textContent = "";
    const states = {
      unverified: "Pending",
      verified: "Verified",
      disputed: "Disputed",
      resolved: "Resolved",
    };
    const controls = document.createElement("div");
    controls.className = "reviewStats";
    for (const [state, label] of Object.entries(states)) {
      const button = document.createElement("button");
      button.className = state === filter ? "primary" : "box";
      button.setAttribute("aria-pressed", String(state === filter));
      button.innerHTML = `<strong>${rows.filter((r) => r.status === state).length}</strong>${label}`;
      button.onclick = () => dashboard(state);
      controls.append(button);
    }
    list.append(controls);
    const date = (t) => new Date(t).toLocaleString();
    const shown = rows.filter((r) => r.status === filter);
    if (!shown.length) message.textContent = "No incidents in this category.";
    for (const row of shown) {
      const article = document.createElement("article");
      article.className = "reviewItem";
      article.innerHTML = `<small>${states[filter]} &middot; First reported ${date(row.time)}</small>
        <h3>${esc(row.title)}</h3><p>${esc(row.place)}</p>
        <details open><summary>Submissions (${row.submissions.length})</summary>
        ${row.submissions.map((s) => `<p><small>${esc(s.source)} &middot; ${date(s.time)}</small><br>${esc(s.description)}</p>`).join("")}</details>
        <details><summary>Review history (${row.history.length})</summary>
        ${row.history.map((h) => `<p>${esc(h.from)} &rarr; ${esc(h.to)}<br><small>${date(h.time)}<br>Reviewer ${esc(h.reviewer || "Account removed")}</small></p>`).join("") || "<p>No decisions yet.</p>"}</details>`;
      const actions =
        filter === "unverified"
          ? { verified: "Verify", disputed: "Dispute" }
          : filter === "verified"
            ? { resolved: "Resolve" }
            : {};
      const feedback = document.createElement("p");
      feedback.setAttribute("role", "status");
      for (const [decision, label] of Object.entries(actions)) {
        const button = document.createElement("button");
        button.className = decision === "disputed" ? "box" : "primary";
        button.textContent = label;
        button.onclick = async () => {
          if (
            !active() ||
            !confirm(
              label + " this sample incident? This decision will be recorded.",
            )
          )
            return;
          article
            .querySelectorAll("button")
            .forEach((b) => (b.disabled = true));
          try {
            const headers = await accountHeaders();
            if (!active()) return;
            const result = await fetch("/api/me/admin", {
              method: "POST",
              headers: { ...headers, "Content-Type": "application/json" },
              body: JSON.stringify({ id: row.id, previous: filter, decision }),
            });
            if (result.status === 409) {
              feedback.textContent =
                "Incident changed. Select the category again to reload.";
              return;
            }
            if (!result.ok) throw Error();
            refresh();
            if (active()) dashboard(decision);
          } catch {
            feedback.textContent =
              "Decision not confirmed. Reload the dashboard to check.";
          }
        };
        article.append(button);
      }
      article.append(feedback);
      list.append(article);
    }
  } catch {
    message.textContent =
      "Could not open reviews. Check your connection and admin access.";
  }
}
