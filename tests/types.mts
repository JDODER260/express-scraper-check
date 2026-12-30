import express from "express";
import { scraperCheck } from "express-scraper-check";
const guard = scraperCheck({ siteKey: "a", signedIn: (req) => req.path === "/", onAsked: (req, why) => console.log(req.ip, why.length) });
express().use(guard);
void guard.check.updateLists();
