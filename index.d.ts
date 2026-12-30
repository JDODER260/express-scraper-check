import type { ScraperCheck, Settings } from "scraper-check";
import type { Request, RequestHandler } from "express";

/** Every setting of scraper-check. The functions are given the request. */
export type Options = Partial<Omit<Settings, "signedIn" | "onAsked" | "onPassed">> & {
  /** true for people who are never asked. Left out: isAuthenticated(), if your sign-in has put that there (Passport does). */
  signedIn?: (about: Request) => boolean | Promise<boolean>;
  onAsked?: (about: Request, why: string) => unknown;
  onPassed?: (about: Request, why: string) => unknown;
};

/** Goes after your static files and your sign-in, and before your pages. */
export function scraperCheck(options: Options | ScraperCheck): RequestHandler & { check: ScraperCheck };
