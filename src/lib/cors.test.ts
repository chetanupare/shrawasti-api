import assert from "node:assert/strict";
import test from "node:test";
import { allowedOrigin, corsHeaders } from "./cors";

test("allowedOrigin allows production domains and subdomains", () => {
  assert.equal(allowedOrigin("https://app.shrawasticare.com"), "https://app.shrawasticare.com");
  assert.equal(allowedOrigin("https://shrawasticare.com"), "https://shrawasticare.com");
  assert.equal(allowedOrigin("https://www.shrawasticare.com"), "https://www.shrawasticare.com");
  assert.equal(allowedOrigin("https://admin.shrawasticare.com"), "https://admin.shrawasticare.com");
  assert.equal(allowedOrigin("https://shrawasti.com"), "https://shrawasti.com");
  assert.equal(allowedOrigin("https://app.shrawasti.com"), "https://app.shrawasti.com");
});

test("allowedOrigin allows Vercel deployments and preview URLs", () => {
  assert.equal(allowedOrigin("https://shrawasti-pwa.vercel.app"), "https://shrawasti-pwa.vercel.app");
  assert.equal(allowedOrigin("https://shrawasti-pwa-git-main.vercel.app"), "https://shrawasti-pwa-git-main.vercel.app");
  assert.equal(allowedOrigin("https://shrawasti-car-care.vercel.app"), "https://shrawasti-car-care.vercel.app");
  assert.equal(allowedOrigin("https://shrawasti-api.vercel.app"), "https://shrawasti-api.vercel.app");
});

test("allowedOrigin allows localhost and capacitor", () => {
  assert.equal(allowedOrigin("http://localhost:3000"), "http://localhost:3000");
  assert.equal(allowedOrigin("http://localhost:5173"), "http://localhost:5173");
  assert.equal(allowedOrigin("http://127.0.0.1:8080"), "http://127.0.0.1:8080");
  assert.equal(allowedOrigin("capacitor://localhost"), "capacitor://localhost");
  assert.equal(allowedOrigin("ionic://localhost"), "ionic://localhost");
});

test("allowedOrigin rejects unauthorized domains", () => {
  assert.equal(allowedOrigin("https://evilshrawasticare.com"), null);
  assert.equal(allowedOrigin("https://shrawasticare.com.attacker.com"), null);
  assert.equal(allowedOrigin("http://app.shrawasticare.com"), null); // http not allowed for prod
  assert.equal(allowedOrigin(null), null);
  assert.equal(allowedOrigin(""), null);
});

test("corsHeaders includes credentials and origin when allowed", () => {
  const headers = corsHeaders("https://app.shrawasticare.com");
  assert.equal(headers["Access-Control-Allow-Origin"], "https://app.shrawasticare.com");
  assert.equal(headers["Access-Control-Allow-Credentials"], "true");
});

test("corsHeaders omits allow-origin when origin not allowed", () => {
  const headers = corsHeaders("https://malicious.com");
  assert.equal(headers["Access-Control-Allow-Origin"], undefined);
  assert.equal(headers["Access-Control-Allow-Credentials"], undefined);
});
