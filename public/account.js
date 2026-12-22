const config = window.localSignalAuth;
const auth = config
  ? window.supabase.createClient(config.url, config.key).auth
  : null;
let member = null;
function updateAccount(user) {
  member = user;
  const button = $("account");
  button.hidden = false;
  button.textContent = user ? "Account" : "Log in";
}
if (auth) {
  auth.onAuthStateChange((event, session) =>
    updateAccount(session?.user || null),
  );
  if (new URLSearchParams(location.hash.slice(1)).has("error")) {
    history.replaceState(null, "", location.pathname);
    show(
      "Confirmation link unavailable",
      '<p>The link may have expired. Try logging in or requesting a new confirmation email.</p><button onclick="account()">Log in</button>',
    );
  }
}
function canPost(resume) {
  if (config === null || member) return true;
  if (!auth) {
    show("Account unavailable", "<p>Reconnect and reload before posting.</p>");
    return false;
  }
  account(false, resume);
  return false;
}
async function accountHeaders() {
  if (config === null) return {};
  const token = (await auth?.getSession())?.data.session?.access_token;
  if (!token) throw Error("Log in again to post.");
  return { Authorization: "Bearer " + token };
}
function account(register = false, resume = null) {
  if (member) {
    show(
      "Your account",
      '<p id="identity"></p><button id="logout" class="box">Log out</button><p role="alert" id="logoutError"></p>',
    );
    $("identity").textContent = member.email;
    $("logout").onclick = async () => {
      const { error } = await auth.signOut({ scope: "local" });
      if (error) {
        $("logoutError").textContent =
          "Could not log out. Check your connection and retry.";
        return;
      }
      modal.close();
    };
    return;
  }
  const title = register ? "Create account" : "Log in";
  const intro = register
    ? "Use your email to report incidents and coordinate help."
    : resume
      ? "Log in to post. You can browse the map without an account."
      : "Welcome back to LocalSignal.";
  form(
    title,
    `<div class="auth-intro"><img width="36" src="/icon.svg" alt=""><p>${intro}</p></div>
 <label>Email address<input type="email" name="email" required autocomplete="email" placeholder="you@example.com"></label>
 <label>Password<input name="password" type="password" required autocomplete="${register ? "new" : "current"}-password" ${register ? 'minlength="8" placeholder="At least 8 characters"' : ""}></label>
 ${register ? '<label>Confirm password<input type="password" name="repeat" autocomplete="new-password" required></label>' : ""}
 <label class="reveal"><input id="reveal" type="checkbox"> Show password</label>`,
    title,
    async ({ email, password, repeat }) => {
      const errorBox = $("error");
      errorBox.textContent = "";
      if (register && password !== repeat)
        throw Error("Passwords do not match.");
      const { data, error } = register
        ? await auth.signUp({
            email: email.trim(),
            password,
            options: { emailRedirectTo: location.origin + "/" },
          })
        : await auth.signInWithPassword({ email: email.trim(), password });
      if (!errorBox.isConnected || !modal.open) return;
      if (error) {
        if (error.code === "email_not_confirmed") return confirmation(email);
        if (error.status === 429)
          throw Error("Too many attempts. Please wait before trying again.");
        if (!navigator.onLine || !error.status)
          throw Error("Check your internet connection and try again.");
        throw Error(
          register
            ? error.code === "weak_password"
              ? "Choose a stronger password."
              : "Could not register. Check your email address and password or try logging in."
            : "Email or password is incorrect.",
        );
      }
      if (!data.session) return confirmation(email);
      updateAccount(data.session.user);
      modal.close();
      if (resume) resume();
    },
  );
  $("error").setAttribute("role", "alert");
  $("reveal").onchange = (e) =>
    document
      .querySelectorAll("dialog input[name=password],dialog input[name=repeat]")
      .forEach(
        (input) => (input.type = e.target.checked ? "text" : "password"),
      );
  $("panel").insertAdjacentHTML(
    "beforeend",
    `<button class="auth-switch" id="switchMode">${register ? "Already registered? Log in" : "New here? Create account"}</button>`,
  );
  $("switchMode").onclick = () => account(!register, resume);
  document.querySelector("dialog input").focus();
}
function confirmation(email) {
  show(
    "Check your email",
    '<p>Open the confirmation link on this computer, then return here to log in. If you already have an account, try logging in.</p><button class="primary" id="backLogin">Go to login</button><button class="auth-switch" id="resend">Resend confirmation</button><p role="status" id="sent"></p>',
  );
  $("backLogin").onclick = () => account();
  $("resend").onclick = async (e) => {
    e.target.disabled = true;
    const { error } = await auth.resend({
      type: "signup",
      email,
      options: { emailRedirectTo: location.origin + "/" },
    });
    if ($("sent"))
      $("sent").textContent = error
        ? "Please wait before requesting another email."
        : "Check your inbox and spam folder.";
  };
}
