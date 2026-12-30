import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { describe, test } from "node:test";

import express5 from "express";
import express4 from "express4";
import helmet from "helmet";

import { scraperCheck } from "express-scraper-check";
import { CLOUD, common, get, HOME, make, pass, testSettings } from "./common.mjs";

const listen = (app) => new Promise((done) => {
  const server = app.listen(0, "127.0.0.1", () => done({ url: `http://127.0.0.1:${server.address().port}`, close: () => server.close() }));
});

function pages(app) {
  app.get(["/item/:n", "/api/thing"], (req, res) => res.send("the page"));
  app.post("/item/:n", (req, res) => res.send("posted"));
  return app;
}

for (const [name, express] of [["Express 5", express5], ["Express 4", express4]]) {
  describe(name, () => {
    common(scraperCheck, (check, { policy, parsed }) => {
      const app = express();
      if (policy) app.use(helmet({ contentSecurityPolicy: { useDefaults: false, directives: { defaultSrc: ["'self'"] } } }));
      if (parsed) app.use(express.urlencoded({ extended: true }));
      app.use(scraperCheck(check));
      return listen(pages(app));
    });

    test("Passport, a proxy, and a path of its own", async (t) => {
      const app = express();
      app.set("trust proxy", "loopback");
      app.use((req, res, next) => {
        if (req.get("authorization")) req.isAuthenticated = () => true;
        next();
      });
      const shop = express();
      shop.use(scraperCheck(await testSettings({ addressHeader: "" })));
      app.use("/shop", pages(shop));
      const site = await listen(app);
      t.after(() => site.close());
      const from = (address, more) => get(site, "/shop/item/1", HOME, { "X-Forwarded-For": address, "X-Forwarded-Proto": "https", "X-Real-IP": "", ...more });
      assert.deepEqual([(await from(HOME)).status, (await from(CLOUD)).status, (await from(CLOUD, { authorization: "me" })).status], [200, 403, 200]);
      assert.match((await from(CLOUD)).text, /action="\/shop\/are-you-human\/"[^]*value="\/shop\/item\/1"/);
    });
  });
}

test("NestJS", async (t) => {
  const require = createRequire(import.meta.url);
  require("reflect-metadata");
  const { Controller, Get, Module } = await import("@nestjs/common");
  const { NestFactory } = await import("@nestjs/core");
  class Shop { item() { return "the page"; } }
  Get("item/:n")(Shop.prototype, "item", Object.getOwnPropertyDescriptor(Shop.prototype, "item"));
  Controller()(Shop);
  class App {}
  Module({ controllers: [Shop] })(App);
  const app = await NestFactory.create(App, { logger: false });
  app.use(scraperCheck(await make()));
  await app.listen(0, "127.0.0.1");
  t.after(() => app.close());
  const site = { url: await app.getUrl() };
  assert.deepEqual([(await get(site, "/item/1")).text, (await get(site, "/item/1", CLOUD)).status, (await pass(site)).status], ["the page", 403, 303]);
});

test("a mistake in the settings", () => assert.throws(() => scraperCheck({ exemptPath: [] }), /exemptPath/));
