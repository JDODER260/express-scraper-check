"use strict";
/** For Express: app.use(scraperCheck({ ... })). All rules are in the package scraper-check. */
const { ScraperCheck, sendAnswer, visitOf } = require("scraper-check");

const POLICIES = ["content-security-policy", "content-security-policy-report-only"];

/** Passport and others put isAuthenticated() on a request. */
const passport = (req) => typeof req.isAuthenticated === "function" && req.isAuthenticated();

exports.scraperCheck = function scraperCheck(options) {
  const check = typeof options?.check === "function" ? options : new ScraperCheck({ signedIn: passport, ...options });
  const middleware = async (req, res, next) => {
    // They left. With nobody there, their address can't be asked for any more.
    if (req.socket.destroyed) return next();
    // req.ip and req.secure follow your "trust proxy" setting.
    const answer = await check.check({ ...visitOf(req), remote: req.ip ?? req.socket.remoteAddress ?? "", https: req.secure });
    if (!answer || res.headersSent) return next();
    if (answer.asking) {
      for (const name of POLICIES) {
        const policy = res.getHeader(name);
        if (policy !== undefined) res.setHeader(name, [policy].flat().map((one) => check.csp(String(one))));
      }
    }
    sendAnswer(res, answer);
  };
  return Object.assign(middleware, { check });
};
