// Use small pages to exercise a real cursor on the isolated demo forum.
const { chromium } = require(process.env.PLAYWRIGHT || "playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM,
  });
  try {
    const p = await browser.newPage();
    p.setDefaultTimeout(15000);
    const requests = [];
    await p.route("**/forum/api/topic-summaries*", (route) => {
      const url = new URL(route.request().url());
      requests.push(url);
      if (!url.search) url.searchParams.set("page[size]", "6");
      return route.continue({ url: url.href });
    });
    await p.goto("http://localhost:5173/");
    const links = p.locator("article a.story");
    await links.nth(5).waitFor();
    assert.equal(requests.length, 1);
    await p.getByText("Show more", { exact: true }).click();
    await links.nth(6).waitFor();
    assert.equal(requests.length, 2);
    assert.ok(requests[1].searchParams.has("page[after]"));
    const ids = await links.evaluateAll((nodes) => nodes.map((n) => n.hash));
    assert.equal(new Set(ids).size, ids.length);
    await links.last().click();
    await p.waitForSelector("article:only-of-type");
    await p.goBack();
    await links.nth(6).waitFor();
    assert.equal(requests.length, 4);
    console.log("Cursor pagination and expanded feed restored", ids.length);
  } finally {
    await browser.close();
  }
})();
