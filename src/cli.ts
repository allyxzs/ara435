// CLI do ARA 435 — Prisma.
//   bin/ara435 demo | scan <pasta> [--json] | serve [pasta] | grafico | help

import { existsSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { analisarPasta, formatarNumero } from "./core.ts";
import type { Resultado } from "./core.ts";
import { graficoSvg } from "./grafico.ts";
import { PORTA_PADRAO, scanExemplo, servir } from "./server.ts";

const AJUDA = `ARA 435 — Prisma
A função, decomposta em cores.

Analisador local de complexidade de funções: ciclomática aproximada,
aninhamento máximo, tamanho em linhas e número de parâmetros por função,
com ranking de refatoração e evidência de cada número. Heurística textual
(não é AST completo), 100% local, sem rede e sem executar o código lido.

Uso:
  bin/ara435 demo                 análise do exemplo embutido (determinística)
  bin/ara435 demo --json          idem, em JSON
  bin/ara435 scan <pasta>         analisa a sua pasta
  bin/ara435 scan <pasta> --json  idem, em JSON
  bin/ara435 serve [pasta]        bancada web em http://127.0.0.1:${PORTA_PADRAO}/
  bin/ara435 grafico              regenera assets/grafico.svg do exemplo
  bin/ara435 help                 esta ajuda
`;

const ICONE: Record<string, string> = {
  urgente: "🔴",
  refatorar: "🟠",
  observar: "🟡",
  tranquila: "🟢",
};

function imprimir(dados: Resultado): void {
  const r = dados.resumo;
  const maximo = Math.max(1, ...dados.funcoes.map((f) => f.pontuacao));
  console.log(`🔺 ARA 435 — Prisma · ${dados.pasta}`);
  console.log(`${dados.arquivosLidos} arquivo(s) lidos · ${r.funcoes} funções · nitidez do feixe ${r.nitidez}/100`);
  console.log(`Ciclomática média ${formatarNumero(r.ciclomáticaMedia)} · máx. ${r.ciclomáticaMaxima} · aninhamento máx. ${r.aninhamentoMaximo} · maior função ${r.linhasMaximas} linhas · mais parâmetros ${r.parametrosMaximos}`);
  console.log(`Acima dos limiares: ciclomática>${dados.limiares.ciclomática} ${r.acimaCiclomática} · aninhamento>${dados.limiares.aninhamento} ${r.acimaAninhamento} · linhas>${dados.limiares.linhas} ${r.acimaLinhas} · parâmetros>${dados.limiares.parametros} ${r.acimaParametros}`);
  console.log("");
  console.log("Ranking de refatoração (largura do feixe = pontuação):");
  dados.funcoes.forEach((f, i) => {
    const largura = f.pontuacao === 0 ? 1 : Math.max(1, Math.round((f.pontuacao / maximo) * 28));
    const feixe = f.pontuacao === 0 ? "─" : "█".repeat(largura);
    console.log(`${String(i + 1).padStart(2)}. ${ICONE[f.faixa]} ${f.nome} (${f.arquivo}:${f.linhaInicio}–${f.linhaFim}) ${feixe} ${formatarNumero(f.pontuacao)} pts · ${f.faixa}`);
    console.log(`    ciclo ${f.ciclomática} · aninh. ${f.aninhamento} · ${f.linhas} linhas · ${f.parametros} param. · ${f.retornos} ret.`);
    for (const evidencia of f.evidencias) console.log(`    · ${evidencia}`);
    for (const sugestao of f.sugestoes) console.log(`    → ${sugestao}`);
  });
  if (dados.funcoes.length === 0) {
    console.log("Nenhuma função reconhecida na amostra.");
  }
}

function pastaValida(pasta: string): boolean {
  const absoluta = resolve(pasta);
  return existsSync(absoluta) && statSync(absoluta).isDirectory();
}

function main(argv: string[]): number {
  const [comando, ...resto] = argv;
  switch (comando) {
    case undefined:
    case "help":
    case "--help":
    case "-h":
      console.log(AJUDA);
      return 0;
    case "demo": {
      const dados = scanExemplo();
      if (resto.includes("--json")) console.log(JSON.stringify(dados, null, 2));
      else imprimir(dados);
      return 0;
    }
    case "scan": {
      const pasta = resto.find((a) => !a.startsWith("--"));
      if (!pasta) {
        console.error("Erro: informe a pasta. Ex.: bin/ara435 scan /caminho/do/projeto");
        return 2;
      }
      if (!pastaValida(pasta)) {
        console.error(`Erro: pasta não encontrada: ${pasta}`);
        return 2;
      }
      const dados = analisarPasta(resolve(pasta));
      if (resto.includes("--json")) console.log(JSON.stringify(dados, null, 2));
      else imprimir(dados);
      return 0;
    }
    case "serve": {
      const pasta = resto.find((a) => !a.startsWith("--"));
      if (pasta && !pastaValida(pasta)) {
        console.error(`Erro: pasta não encontrada: ${pasta}`);
        return 2;
      }
      servir(pasta);
      return 0;
    }
    case "grafico": {
      const raiz = resolve(dirname(fileURLToPath(import.meta.url)), "..");
      const destino = join(raiz, "assets", "grafico.svg");
      writeFileSync(destino, graficoSvg(scanExemplo()));
      console.log("assets/grafico.svg regenerado a partir do exemplo embutido.");
      return 0;
    }
    default:
      console.error(`Erro: comando desconhecido: ${comando}\n`);
      console.error(AJUDA);
      return 2;
  }
}

process.exitCode = main(process.argv.slice(2));
