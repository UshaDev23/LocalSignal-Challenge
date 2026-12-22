const test = require("node:test"),
  assert = require("node:assert/strict");
const { requireAccount } = require("./auth");
test("only confirmed Supabase identities can post", async () => {
  for (const [token, user, status] of [
    ["", null, 401],
    ["expired", null, 401],
    ["pending", { id: "a" }, 401],
    ["valid", { id: "a", email_confirmed_at: "confirmed" }, 200],
  ]) {
    let actual;
    const gate = requireAccount({
      getUser: async (t) => {
        assert.equal(t, token);
        return { data: { user }, error: user ? null : { status: 401 } };
      },
    });
    const req = { get: () => (token ? "Bearer " + token : "") };
    await gate(req, { sendStatus: (s) => (actual = s) }, () => {
      actual = 200;
      assert.equal(req.userId, "a");
    });
    assert.equal(actual, status);
  }
});
