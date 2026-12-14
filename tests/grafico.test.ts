import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { graficoSvg } from "../src/grafico.ts";
import { scanExemplo } from "../src/server.ts";

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), "..");

test("gráfico é determinístico e traz o topo do ranking", () => {
  const a = graficoSvg(scanExemplo());
  const b = graficoSvg(scanExemplo());
  assert.equal(a, b);
  assert.ok(a.startsWith("<svg"));
  assert.ok(a.includes("processarPedido"));
  assert.ok(a.includes("gerar_relatorio"));
  assert.ok(a.includes("nitidez 19/100"));
  assert.ok(a.endsWith("</svg>\n"));
});

test("assets/grafico.svg confere byte a byte com o gerado pelo código", () => {
  const emDisco = readFileSync(join(RAIZ, "assets", "grafico.svg"), "utf8");
  assert.equal(emDisco, graficoSvg(scanExemplo()));
});
