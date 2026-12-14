// Servidor local do ARA 435 — só 127.0.0.1:4350, JSON com 200/400/404/405.
// Nada sai da máquina; nenhum código analisado é executado ou gravado.

import { createServer } from "node:http";
import type { IncomingMessage, Server, ServerResponse } from "node:http";
import { existsSync, statSync } from "node:fs";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { EXTENSOES, analisarPasta, resultadoDeCodigo } from "./core.ts";
import type { Resultado } from "./core.ts";
import { paginaHtml } from "./html.ts";

export const PORTA_PADRAO = 4350;
export const HOST_PADRAO = "127.0.0.1";

const RAIZ_PROJETO = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const PASTA_EXEMPLO = join(RAIZ_PROJETO, "exemplo");
const CORPO_MAXIMO = 1024 * 1024;

export function scanExemplo(): Resultado {
  return analisarPasta(PASTA_EXEMPLO, "exemplo embutido");
}

function responderJson(res: ServerResponse, status: number, corpo: unknown, head: boolean): void {
  const texto = JSON.stringify(corpo);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(texto),
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
  res.end(head ? undefined : texto);
}

function responderHtml(res: ServerResponse, corpo: string, head: boolean): void {
  res.writeHead(200, {
    "Content-Type": "text/html; charset=utf-8",
    "Content-Length": Buffer.byteLength(corpo),
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src 'self' data:",
  });
  res.end(head ? undefined : corpo);
}

function lerCorpo(req: IncomingMessage): Promise<string> {
  return new Promise((resolvePromise, reject) => {
    const pedacos: Buffer[] = [];
    let total = 0;
    req.on("data", (pedaco: Buffer) => {
      total += pedaco.length;
      if (total > CORPO_MAXIMO) {
        reject(new Error("corpo maior que 1 MB"));
        req.destroy();
        return;
      }
      pedacos.push(pedaco);
    });
    req.on("end", () => resolvePromise(Buffer.concat(pedacos).toString("utf8")));
    req.on("error", reject);
  });
}

function erroPasta(pasta: string): string | null {
  const absoluta = resolve(pasta);
  if (!existsSync(absoluta)) return `Pasta não encontrada: ${pasta}`;
  let ehPasta = false;
  try { ehPasta = statSync(absoluta).isDirectory(); } catch { ehPasta = false; }
  if (!ehPasta) return `Não é uma pasta: ${pasta}`;
  return null;
}

const ROTAS_GET = new Set(["/", "/index.html", "/api/demo", "/api/saude", "/api/health", "/api/scan"]);
const ROTAS_POST = new Set(["/api/analisar", "/api/scan"]);

export function criarServidor(inicial?: Resultado): Server {
  const resultadoInicial = inicial ?? scanExemplo();
  return createServer((req: IncomingMessage, res: ServerResponse) => {
    const metodo = req.method ?? "GET";
    const head = metodo === "HEAD";
    let url: URL;
    try {
      url = new URL(req.url ?? "/", "http://127.0.0.1");
    } catch {
      responderJson(res, 400, { erro: "URL inválida." }, head);
      return;
    }
    const rota = url.pathname;
    const conhecida = ROTAS_GET.has(rota) || ROTAS_POST.has(rota);
    if (!conhecida) {
      responderJson(res, 404, { erro: `Rota não encontrada: ${rota}` }, head);
      return;
    }
    const permiteGet = ROTAS_GET.has(rota) && (metodo === "GET" || head);
    const permitePost = ROTAS_POST.has(rota) && metodo === "POST";
    if (!permiteGet && !permitePost) {
      const permitidos = [
        ...(ROTAS_GET.has(rota) ? ["GET", "HEAD"] : []),
        ...(ROTAS_POST.has(rota) ? ["POST"] : []),
      ].join(", ");
      res.setHeader("Allow", permitidos);
      responderJson(res, 405, { erro: `Método não permitido. Use ${permitidos}.` }, false);
      return;
    }

    if (permiteGet) {
      if (rota === "/" || rota === "/index.html") {
        responderHtml(res, paginaHtml(resultadoInicial), head);
        return;
      }
      if (rota === "/api/saude" || rota === "/api/health") {
        responderJson(res, 200, { ok: true, servico: "ara435", porta: PORTA_PADRAO }, head);
        return;
      }
      if (rota === "/api/demo") {
        responderJson(res, 200, scanExemplo(), head);
        return;
      }
      // GET /api/scan?pasta=...
      const pasta = url.searchParams.get("pasta") ?? url.searchParams.get("path");
      if (!pasta || pasta.trim() === "") {
        responderJson(res, 400, { erro: "Informe ?pasta=<pasta> para analisar." }, head);
        return;
      }
      const problema = erroPasta(pasta);
      if (problema) {
        responderJson(res, 400, { erro: problema }, head);
        return;
      }
      responderJson(res, 200, analisarPasta(resolve(pasta)), head);
      return;
    }

    // POST /api/analisar | /api/scan
    lerCorpo(req).then((texto) => {
      let corpo: Record<string, unknown>;
      try {
        corpo = JSON.parse(texto) as Record<string, unknown>;
      } catch {
        responderJson(res, 400, { erro: "Corpo deve ser JSON válido." }, false);
        return;
      }
      if (rota === "/api/scan") {
        const pasta = corpo.pasta;
        if (typeof pasta !== "string" || pasta.trim() === "") {
          responderJson(res, 400, { erro: "Informe {\"pasta\": \"/caminho/do/projeto\"}." }, false);
          return;
        }
        const problema = erroPasta(pasta);
        if (problema) {
          responderJson(res, 400, { erro: problema }, false);
          return;
        }
        responderJson(res, 200, analisarPasta(resolve(pasta)), false);
        return;
      }
      const codigo = corpo.codigo;
      if (typeof codigo !== "string" || codigo.trim() === "") {
        responderJson(res, 400, { erro: "Informe {\"codigo\": \"...\", \"arquivo\": \"amostra.ts\"}." }, false);
        return;
      }
      const arquivo = typeof corpo.arquivo === "string" && corpo.arquivo.trim() !== ""
        ? corpo.arquivo.trim()
        : "amostra.ts";
      if (!EXTENSOES.has(extname(arquivo).toLowerCase())) {
        responderJson(res, 400, {
          erro: `Extensão não suportada em "${arquivo}". Use uma de: ${[...EXTENSOES].sort().join(" ")}`,
        }, false);
        return;
      }
      responderJson(res, 200, resultadoDeCodigo(codigo, arquivo), false);
    }).catch((erro: Error) => {
      if (!res.headersSent) responderJson(res, 400, { erro: erro.message }, false);
    });
  });
}

export function servir(pasta?: string, porta: number = PORTA_PADRAO): Server {
  const inicial = pasta ? analisarPasta(resolve(pasta)) : scanExemplo();
  const servidor = criarServidor(inicial);
  servidor.listen(porta, HOST_PADRAO, () => {
    console.log(`ARA 435 Prisma em http://${HOST_PADRAO}:${porta}/ (Ctrl+C para desligar)`);
    console.log(`Amostra na bancada: ${inicial.pasta} · ${inicial.resumo.funcoes} funções · nitidez ${inicial.resumo.nitidez}/100`);
  });
  return servidor;
}
