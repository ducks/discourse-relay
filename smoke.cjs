// Reads the isolated forum's test credentials from stdin. Creates a real topic and reply.
const { chromium } = require(process.env.PLAYWRIGHT || "playwright");
const { login, password } = JSON.parse(
  require("node:fs").readFileSync(0, "utf8"),
);
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM });
  try {
    const p = await b.newPage(),
      watch = await b.newPage();
    p.setDefaultTimeout(15000);
    p.on("pageerror", (e) => console.error(e.message));
    p.on("response", (r) => {
      if (r.status() >= 400 && r.url().includes("/forum/api/"))
        r.json().then((body) => console.error(body.errors));
      if (r.status() >= 400) console.log(r.status(), new URL(r.url()).pathname);
    });
    const home = "http://localhost:5173/";
    const assert = require("node:assert/strict");
    const requests = [];
    p.on("request", (r) => requests.push(r));
    await p.goto(home);
    await p.locator("article").nth(5).waitFor();
    const sessions = () =>
      requests.filter(
        (r) => new URL(r.url()).pathname === "/forum/api/sessions/current",
      );
    assert.equal(sessions().length, 1);
    assert.equal(sessions()[0].headers()["api-version"], "2026-08-31");
    const feed = requests.filter(
      (r) => new URL(r.url()).pathname === "/forum/api/topic-summaries",
    );
    assert.equal(feed.length, 1);
    assert.equal(feed[0].headers()["api-version"], "2026-08-31");
    assert.ok(
      !requests.some((r) =>
        /^\/forum\/(latest\.json|t\/)/.test(new URL(r.url()).pathname),
      ),
    );
    console.log("Six cards in one JSON:API request");
    await p
      .locator("article")
      .filter({ hasText: /[1-9]\d*\s*comments/ })
      .first()
      .locator(".save")
      .click();
    await p.getByText("Saved", { exact: true }).click();
    await p.locator("article h2").first().click();
    await p.waitForSelector(".comment");
    const discussions = requests.filter((r) =>
      /^\/forum\/api\/discussions\/\d+$/.test(new URL(r.url()).pathname),
    );
    assert.equal(discussions.length, 1);
    assert.equal(
      new URL(discussions[0].url()).searchParams.get("include"),
      "posts",
    );
    assert.ok(
      !requests.some((r) => new URL(r.url()).pathname.startsWith("/forum/t/")),
    );
    console.log("Discussion and posts in one JSON:API request");
    await p.locator("header .primary").click();
    await p.locator("[autocomplete=username]").fill(login);
    await p.locator("[type=password]").fill(password);
    await p.locator("dialog .primary").click();
    await p.waitForSelector("#comment");
    console.log("Saved, opened and authenticated");
    await p.locator("header .create").click();
    const title = "Route planning test " + Date.now();
    await p.locator("dialog select").selectOption({ label: "Outdoors" });
    await p.fill("dialog input", title);
    await p.fill(
      "dialog textarea",
      "I have a short loop and a high ridge in mind for the weekend. How do you decide when to turn around? Trip ID " +
        Date.now(),
    );
    await p.locator("dialog .primary").click();
    await p.getByRole("heading", { name: title }).waitFor();
    console.log("Post creation passed");
    const createdAt = Date.now();
    const url = p.url();
    await p.goBack();
    await p.waitForSelector(".comment");
    const like = p.locator("article button[title=Like]");
    const before = await like.textContent();
    await like.click();
    await p.waitForFunction(
      (v) =>
        document
          .querySelector("article button[title=Like]")
          ?.textContent?.trim() !== v.trim(),
      before,
    );
    console.log("Vote changed");
    await like.click();
    await p.waitForFunction(
      (v) =>
        document
          .querySelector("article button[title=Like]")
          ?.textContent?.trim() === v.trim(),
      before,
    );
    await watch.goto(url);
    await watch.waitForSelector("article");
    await p.goto(url);
    const message =
      "I am leaning toward the low loop if we get another storm this afternoon. " +
      Date.now();
    // The isolated forum allows new users one post every 30 seconds.
    const remaining = createdAt + 31000 - Date.now();
    if (remaining > 0)
      await new Promise((resolve) => setTimeout(resolve, remaining));
    await p.fill("#comment", message);
    await p.getByRole("button", { name: "Comment", exact: true }).click();
    await watch.getByText(message, { exact: true }).waitFor({ timeout: 30000 });
    console.log("Comment received in another session");
    const writes = requests.filter(
      (r) =>
        r.method() !== "GET" &&
        /^\/forum\/api\/discussion/.test(new URL(r.url()).pathname),
    );
    assert.deepEqual(
      writes.map(
        (r) =>
          r.method() +
          " " +
          new URL(r.url()).pathname.replace(/\/\d+\/like$/, "/:id/like"),
      ),
      [
        "POST /forum/api/discussions",
        "POST /forum/api/discussion-posts/:id/like",
        "DELETE /forum/api/discussion-posts/:id/like",
        "POST /forum/api/discussion-posts",
      ],
    );
    for (const r of writes) {
      assert.equal(r.headers()["api-version"], "2026-08-31");
      assert.ok(r.headers()["x-csrf-token"]);
    }
    assert.ok(
      !requests.some((r) =>
        /^\/forum\/(posts|post_actions)(\/|\.json)/.test(
          new URL(r.url()).pathname,
        ),
      ),
    );
    console.log("All four discussion writes used JSON:API and CSRF");
    await p.getByText("Behind the feed").click();
    const opening = p.waitForEvent("popup");
    await p.locator("dialog a").click();
    const ember = await opening;
    await ember
      .locator(".topic-post")
      .getByText(message, { exact: true })
      .waitFor();
    console.log("Same reply in Ember");
    await p.keyboard.press("Escape");
    await p.locator("header .primary").click();
    await p.getByText("Log out", { exact: true }).click();
    await p.getByText("Log in to comment").waitFor();
    assert.ok(
      sessions().some(
        (r) =>
          new URL(r.url()).searchParams.get("fields[sessions]") === "csrfToken",
      ),
    );
    assert.ok(
      !requests.some((r) =>
        ["/forum/site/bootstrap.json", "/forum/session/csrf.json"].includes(
          new URL(r.url()).pathname,
        ),
      ),
    );
    const endpoints = requests
      .filter((r) => new URL(r.url()).pathname.startsWith("/forum/"))
      .map((r) => r.method() + " " + new URL(r.url()).pathname);
    for (const endpoint of [
      "POST /forum/api/sessions",
      "DELETE /forum/api/sessions/current",
      "POST /forum/api/event-polls",
    ])
      assert.ok(endpoints.includes(endpoint), endpoint);
    assert.deepEqual(
      endpoints.filter((path) => !path.includes(" /forum/api/")),
      [],
    );
    console.log("Every Relay forum request used JSON:API");
  } finally {
    await b.close();
  }
})();
