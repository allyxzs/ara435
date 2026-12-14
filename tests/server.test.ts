import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import test from "node:test";
import { criarServidor } from "../src/server.ts";

async function comServidor(fn: (base: string) => Promise<void>): Promise<void> {
  const servidor = criarServidor();
  await new Promise<void>((resolve) => servidor.listen(0, "127.0.0.1", resolve));
  const porta = (servidor.address() as AddressInfo).port;
  try {
    await fn(`http://127.0.0.1:${porta}`);
  } finally {
    await new Promise<void>((resolve) => servidor.close(() => resolve()));
  }
}

test("GET / entrega a bancada de óptica", async () => {
  await comServidor(async (base) => {
    const res = await fetch(`${base}/`);
    assert.equal(res.status, 200);
    const html = await res.text();
    assert.ok(html.includes("ARA 435"));
    assert.ok(html.includes("A função, decomposta em cores."));
    assert.ok(html.includes("processarPedido"));
    assert.ok(html.includes("prisma"));
    assert.ok(!html.includes("https://cdn"));
  });
});

test("GET /api/demo e /api/saude respondem 200 em JSON", async () => {
  await comServidor(async (base) => {
    const demo = await fetch(`${base}/api/demo`);
    assert.equal(demo.status, 200);
    const corpo = await demo.json() as { resumo: { funcoes: number }; funcoes: Array<{ nome: string }> };
    assert.equal(corpo.resumo.funcoes, 8);
    assert.equal(corpo.funcoes[0].nome, "processarPedido");

    const saude = await fetch(`${base}/api/saude`);
    assert.equal(saude.status, 200);
    assert.deepEqual(await saude.json(), { ok: true, servico: "ara435", porta: 4350 });
  });
});

test("rota desconhecida é 404 JSON; método errado é 405 JSON", async () => {
  await comServidor(async (base) => {
    const naoAchou = await fetch(`${base}/api/nada`);
    assert.equal(naoAchou.status, 404);
    assert.ok(((await naoAchou.json()) as { erro: string }).erro.includes("não encontrada"));

    const metodo = await fetch(`${base}/api/demo`, { method: "DELETE" });
    assert.equal(metodo.status, 405);
    assert.ok((metodo.headers.get("allow") ?? "").includes("GET"));

    const postNaRaiz = await fetch(`${base}/`, { method: "POST", body: "{}" });
    assert.equal(postNaRaiz.status, 405);
  });
});

test("scan sem pasta e pasta inexistente são 400", async () => {
  await comServidor(async (base) => {
    assert.equal((await fetch(`${base}/api/scan`)).status, 400);
    assert.equal((await fetch(`${base}/api/scan?pasta=/nao/existe/mesmo`)).status, 400);
    const post = await fetch(`${base}/api/scan`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    assert.equal(post.status, 400);
  });
});

test("POST /api/analisar mede o trecho colado", async () => {
  await comServidor(async (base) => {
    const res = await fetch(`${base}/api/analisar`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        codigo: "function f(x: number): number {\n  if (x > 0 && x < 9) return x;\n  return 0;\n}\n",
        arquivo: "amostra.ts",
      }),
    });
    assert.equal(res.status, 200);
    const corpo = await res.json() as { funcoes: Array<{ nome: string; ciclomática: number }> };
    assert.equal(corpo.funcoes[0].nome, "f");
    assert.equal(corpo.funcoes[0].ciclomática, 3);
  });
});

test("POST /api/analisar rejeita JSON inválido, código vazio e extensão estranha", async () => {
  await comServidor(async (base) => {
    const invalido = await fetch(`${base}/api/analisar`, { method: "POST", body: "não é json" });
    assert.equal(invalido.status, 400);
    const vazio = await fetch(`${base}/api/analisar`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ codigo: "   " }),
    });
    assert.equal(vazio.status, 400);
    const extensao = await fetch(`${base}/api/analisar`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ codigo: "function f() {}", arquivo: "amostra.txt" }),
    });
    assert.equal(extensao.status, 400);
  });
});

test("HEAD / responde sem corpo", async () => {
  await comServidor(async (base) => {
    const res = await fetch(`${base}/`, { method: "HEAD" });
    assert.equal(res.status, 200);
    assert.equal(await res.text(), "");
  });
});
