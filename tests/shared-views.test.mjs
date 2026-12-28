import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");

test("C04 404 page uses the guest shell and valid local assets", () => {
  const html = read("404.html");
  assert.match(html, /data-page="not-found"/);
  assert.match(html, /data-role="guest"/);
  for (const match of html.matchAll(/(?:href|src)="([^"]+\.(?:css|js))"/g))
    assert.ok(existsSync(new URL(match[1], root)), match[1]);
});

test("C08 gallery page covers every shared state and is dispatched", () => {
  const html = read("pages/state-gallery.html");
  assert.match(html, /data-page="state-gallery"/);
  assert.match(html, /data-role="guest"/);
  const module = read("js/modules/shared-views.js");
  for (const label of [
    "Loading",
    "Empty",
    "Success",
    "Error",
    "Pending",
    "Rejected",
    "Completed",
    "Archived",
    "Disabled",
  ])
    assert.ok(module.includes(`<h2>${label}</h2>`), label);
  const guest = read("js/modules/guest.js");
  assert.match(guest, /page === "not-found"/);
  assert.match(guest, /page === "state-gallery"/);
});

test("Shared views never write to the database or LocalStorage", () => {
  const module = read("js/modules/shared-views.js");
  assert.doesNotMatch(module, /localStorage\.setItem/);
  assert.doesNotMatch(module, /api\.(save|remove|transaction|reset)/);
});
