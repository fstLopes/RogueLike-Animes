import assert from "node:assert/strict";
import test from "node:test";
import { contasOnlineNoSite } from "../src/online/api.ts";

test("no GitHub Pages o jogo não tenta a conta online", () => {
  assert.equal(contasOnlineNoSite("fstlopes.github.io"), false);
});

test("em outros endereços a conta online continua disponível", () => {
  assert.equal(contasOnlineNoSite("localhost"), true);
  assert.equal(contasOnlineNoSite("torre.exemplo.com.br"), true);
  assert.equal(contasOnlineNoSite(""), true);
});
