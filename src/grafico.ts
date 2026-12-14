// Gráfico SVG determinístico do ARA 435: o espectro das funções mais
// urgentes do exemplo embutido. Gerado pelo código, byte a byte —
// `bin/ara435 grafico` regenera assets/grafico.svg sem diferença.

import { formatarNumero } from "./core.ts";
import type { Resultado } from "./core.ts";

export const CORES = {
  ciclomática: "#ff5a4e",
  aninhamento: "#ff9f43",
  linhas: "#ffd166",
  parametros: "#3ddc84",
  retornos: "#4cc9f0",
} as const;

function escapar(texto: string): string {
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function n(valor: number): string {
  return valor.toFixed(1);
}

export function graficoSvg(resultado: Resultado): string {
  const topo = resultado.funcoes.slice(0, 8);
  const maximo = Math.max(1, ...topo.map((f) => f.pontuacao));
  const x0 = 218;
  const larguraMax = 470;
  const linhas: string[] = [];

  linhas.push(`<svg xmlns="http://www.w3.org/2000/svg" width="820" height="460" viewBox="0 0 820 460" role="img" aria-label="ARA 435 Prisma: espectro de refatoração das funções do exemplo">`);
  linhas.push(`  <rect width="820" height="460" fill="#0b0e13"/>`);
  linhas.push(`  <rect x="0" y="404" width="820" height="56" fill="#141a22"/>`);
  // Régua da bancada.
  for (let cm = 0; cm <= 40; cm++) {
    const x = 30 + cm * 19;
    const altura = cm % 5 === 0 ? 16 : 8;
    linhas.push(`  <line x1="${x}" y1="404" x2="${x}" y2="${404 + altura}" stroke="#5b6b7d" stroke-width="1"/>`);
    if (cm % 5 === 0) linhas.push(`  <text x="${x}" y="438" fill="#8fa3b8" font-family="ui-monospace, Menlo, Consolas, monospace" font-size="10" text-anchor="middle">${cm}</text>`);
  }
  linhas.push(`  <text x="36" y="44" fill="#f4f1e6" font-family="Georgia, 'Times New Roman', serif" font-size="27" font-weight="bold">ARA 435 — Prisma</text>`);
  linhas.push(`  <text x="36" y="68" fill="#c9d4e0" font-family="Georgia, 'Times New Roman', serif" font-size="15" font-style="italic">A função, decomposta em cores.</text>`);
  linhas.push(`  <text x="784" y="44" fill="#8fa3b8" font-family="ui-monospace, Menlo, Consolas, monospace" font-size="12" text-anchor="end">nitidez ${resultado.resumo.nitidez}/100</text>`);
  linhas.push(`  <text x="784" y="64" fill="#8fa3b8" font-family="ui-monospace, Menlo, Consolas, monospace" font-size="12" text-anchor="end">${resultado.resumo.funcoes} funções · ciclomática máx. ${resultado.resumo.ciclomáticaMaxima}</text>`);

  // Prisma miniatura com espectro.
  linhas.push(`  <polygon points="96,92 66,140 126,140" fill="#bfe9f5" fill-opacity="0.28" stroke="#dff6fd" stroke-width="1.5"/>`);
  linhas.push(`  <polygon points="36,118 78,116 78,124 36,128" fill="#ffffff" fill-opacity="0.85"/>`);
  const coresEspectro = [CORES.ciclomática, CORES.aninhamento, CORES.linhas, CORES.parametros, CORES.retornos];
  coresEspectro.forEach((cor, i) => {
    linhas.push(`  <polygon points="112,${118 + i * 3} 196,${104 + i * 11} 196,${110 + i * 11} 112,${121 + i * 3}" fill="${cor}" fill-opacity="0.75"/>`);
  });

  // Legenda das cores.
  const legenda: Array<[string, string]> = [
    [CORES.ciclomática, "ciclomática"],
    [CORES.aninhamento, "aninhamento"],
    [CORES.linhas, "linhas"],
    [CORES.parametros, "parâmetros"],
    [CORES.retornos, "retornos"],
  ];
  legenda.forEach(([cor, rotulo], i) => {
    const x = 250 + i * 112;
    linhas.push(`  <rect x="${x}" y="96" width="14" height="9" fill="${cor}"/>`);
    linhas.push(`  <text x="${x + 19}" y="104" fill="#c9d4e0" font-family="ui-monospace, Menlo, Consolas, monospace" font-size="11">${rotulo}</text>`);
  });

  topo.forEach((f, i) => {
    const y = 138 + i * 32;
    linhas.push(`  <text x="${x0 - 10}" y="${y + 13}" fill="#f4f1e6" font-family="ui-monospace, Menlo, Consolas, monospace" font-size="12" text-anchor="end">${escapar(f.nome)}</text>`);
    let x = x0;
    const partes: Array<[number, string]> = [
      [f.partes.ciclomática, CORES.ciclomática],
      [f.partes.aninhamento, CORES.aninhamento],
      [f.partes.linhas, CORES.linhas],
      [f.partes.parametros, CORES.parametros],
      [f.partes.retornos, CORES.retornos],
    ];
    const total = Math.max(f.pontuacao, 0.001);
    const larguraFeixe = Math.max(6, (f.pontuacao / maximo) * larguraMax);
    for (const [valor, cor] of partes) {
      if (valor <= 0) continue;
      const w = (valor / total) * larguraFeixe;
      linhas.push(`  <rect x="${n(x)}" y="${y}" width="${n(w)}" height="15" fill="${cor}"/>`);
      x += w;
    }
    if (f.pontuacao === 0) {
      linhas.push(`  <rect x="${x0}" y="${y + 6}" width="26" height="3" fill="#ffffff" fill-opacity="0.8"/>`);
      x = x0 + 26;
    }
    linhas.push(`  <text x="${n(x + 9)}" y="${y + 13}" fill="#c9d4e0" font-family="ui-monospace, Menlo, Consolas, monospace" font-size="11.5">${formatarNumero(f.pontuacao)} pts · ciclo ${f.ciclomática} · aninh. ${f.aninhamento} · ${f.linhas} linhas · ${f.parametros} param.</text>`);
  });

  linhas.push(`  <text x="36" y="392" fill="#8fa3b8" font-family="ui-monospace, Menlo, Consolas, monospace" font-size="11">largura do feixe = pontuação de refatoração · exemplo embutido, determinístico</text>`);
  linhas.push(`</svg>`);
  return linhas.join("\n") + "\n";
}
