// ARA 435 — Prisma. Núcleo de análise de complexidade de funções.
//
// Heurística textual deliberada, NÃO um parser AST completo: comentários e
// strings são apagados (preservando linhas), declarações de função são
// reconhecidas por padrões por linguagem e o corpo é delimitado por chaves
// balanceadas (ou indentação, em Python/Ruby). Nada do código analisado é
// executado, importado ou enviado para a rede.

import { readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, relative, sep } from "node:path";

export const LIMIARES = {
  ciclomática: 10,
  aninhamento: 3,
  linhas: 50,
  parametros: 4,
} as const;

export type Faixa = "urgente" | "refatorar" | "observar" | "tranquila";

export interface Decisoes {
  se: number;
  laco: number;
  caso: number;
  captura: number;
  logico: number;
  ternario: number;
  total: number;
}

export interface PartesPontuacao {
  ciclomática: number;
  aninhamento: number;
  linhas: number;
  parametros: number;
  retornos: number;
}

export interface FuncaoAnalisada {
  nome: string;
  arquivo: string;
  linhaInicio: number;
  linhaFim: number;
  linhas: number;
  linhasCodigo: number;
  parametros: number;
  nomesParametros: string[];
  ciclomática: number;
  decisoes: Decisoes;
  aninhamento: number;
  linhaAninhamento: number;
  retornos: number;
  pontuacao: number;
  partes: PartesPontuacao;
  faixa: Faixa;
  evidencias: string[];
  sugestoes: string[];
}

export interface Resumo {
  arquivos: number;
  funcoes: number;
  ciclomáticaMedia: number;
  ciclomáticaMaxima: number;
  aninhamentoMaximo: number;
  linhasMaximas: number;
  parametrosMaximos: number;
  acimaCiclomática: number;
  acimaAninhamento: number;
  acimaLinhas: number;
  acimaParametros: number;
  urgentes: number;
  paraRefatorar: number;
  pontuacaoMedia: number;
  nitidez: number;
}

export interface Resultado {
  pasta: string;
  arquivosLidos: number;
  arquivosIgnorados: number;
  limiares: typeof LIMIARES;
  resumo: Resumo;
  funcoes: FuncaoAnalisada[];
}

export const EXTENSOES = new Set([
  ".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs",
  ".py", ".go", ".rs", ".java", ".cs", ".php",
  ".rb", ".kt", ".kts", ".swift", ".scala",
]);

const PASTAS_IGNORADAS = new Set([
  "node_modules", ".git", "dist", "build", "out", "coverage",
  "vendor", "target", "__pycache__", ".next", ".venv", "venv",
]);

const TAMANHO_MAXIMO = 512 * 1024;

const PALAVRAS_RESERVADAS = new Set([
  "if", "for", "while", "switch", "catch", "return", "sizeof", "typeof",
  "new", "delete", "await", "yield", "else", "do", "case", "throw",
  "synchronized", "lock", "using", "foreach", "when", "match", "select",
]);

function arredondar1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function formatarNumero(n: number): string {
  return String(n).replace(".", ",");
}

// ---------------------------------------------------------------------------
// Limpeza: apaga comentários e strings, preservando quebras de linha e o
// comprimento do texto (índices continuam válidos para o original).
// ---------------------------------------------------------------------------

export function limparCodigo(texto: string, extensao: string): string {
  const saida = texto.split("");
  const apaga = (i: number): void => {
    if (saida[i] !== "\n") saida[i] = " ";
  };
  const hashComentario = [".py", ".rb", ".php"].includes(extensao);
  const barraComentario = extensao !== ".py" && extensao !== ".rb";
  // Pilha de template literals: dentro de `...` o texto some, mas ${...}
  // volta a ser código (e pode conter outro template aninhado).
  const pilha: Array<{ tipo: "template" } | { tipo: "expressao"; chaves: number }> = [];
  let i = 0;
  while (i < texto.length) {
    const c = texto[i];
    const d = texto[i + 1] ?? "";
    const topo = pilha[pilha.length - 1];
    if (topo?.tipo === "template") {
      if (c === "\\") { apaga(i++); if (i < texto.length) apaga(i++); continue; }
      if (c === "`") { apaga(i++); pilha.pop(); continue; }
      if (c === "$" && d === "{") {
        apaga(i++); apaga(i++);
        pilha.push({ tipo: "expressao", chaves: 1 });
        continue;
      }
      apaga(i++);
      continue;
    }
    if (topo?.tipo === "expressao") {
      if (c === "{") topo.chaves++;
      else if (c === "}") {
        topo.chaves--;
        if (topo.chaves === 0) { apaga(i++); pilha.pop(); continue; }
      }
    }
    // Comentário de linha.
    if ((barraComentario && c === "/" && d === "/") || (hashComentario && c === "#")) {
      while (i < texto.length && texto[i] !== "\n") apaga(i++);
      continue;
    }
    // Comentário de bloco.
    if (barraComentario && c === "/" && d === "*") {
      apaga(i++); apaga(i++);
      while (i < texto.length && !(texto[i] === "*" && texto[i + 1] === "/")) apaga(i++);
      if (i < texto.length) { apaga(i++); apaga(i++); }
      continue;
    }
    // Strings triplas do Python.
    if (extensao === ".py" && (texto.startsWith('"""', i) || texto.startsWith("'''", i))) {
      const fecha = texto.slice(i, i + 3);
      apaga(i++); apaga(i++); apaga(i++);
      while (i < texto.length && !texto.startsWith(fecha, i)) {
        if (texto[i] === "\\") apaga(i++);
        if (i < texto.length) apaga(i++);
      }
      for (let k = 0; k < 3 && i < texto.length; k++) apaga(i++);
      continue;
    }
    // Template literal JS/TS: entra na pilha (o ${...} é código de verdade).
    if (c === "`" && [".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs"].includes(extensao)) {
      apaga(i++);
      pilha.push({ tipo: "template" });
      continue;
    }
    // Strings comuns (inclui raw string do Go). Em Rust, ' é tempo de
    // vida/caractere: não abre string.
    const abreString = c === '"' || c === "`" || (c === "'" && extensao !== ".rs");
    if (abreString) {
      const fecha = c;
      apaga(i++);
      while (i < texto.length && texto[i] !== fecha) {
        if (texto[i] === "\\" && fecha !== "`") apaga(i++);
        if (i < texto.length) {
          if (texto[i] === "\n" && fecha !== "`") break;
          apaga(i++);
        }
      }
      if (i < texto.length && texto[i] === fecha) apaga(i++);
      continue;
    }
    i++;
  }
  return saida.join("");
}

// ---------------------------------------------------------------------------
// Declarações de função
// ---------------------------------------------------------------------------

interface Declaracao {
  nome: string;
  indice: number; // início da declaração
  abreParen: number; // índice do "(" dos parâmetros (-1 se não houver)
  tipo: "chaves" | "indentacao" | "ruby";
  seta: boolean; // arrow function: exige "=>" após os parâmetros
}

const PADROES: Array<{ re: RegExp; exts: string[] | null; tipo: Declaracao["tipo"]; seta?: boolean }> = [
  { re: /\bdef[ \t]+([A-Za-z_]\w*)[ \t]*\(/g, exts: [".py"], tipo: "indentacao" },
  { re: /^[ \t]*def[ \t]+([A-Za-z_]\w*)[ \t]*\(/gm, exts: [".rb"], tipo: "ruby" },
  { re: /\bfunc[ \t]+(?:\([^)]*\)[ \t]*)?([A-Za-z_]\w*)[ \t]*(?:\[[^\]]*\][ \t]*)?\(/g, exts: [".go"], tipo: "chaves" },
  { re: /\bfn[ \t]+([A-Za-z_]\w*)[ \t]*(?:<[^>]*>)?[ \t]*\(/g, exts: [".rs"], tipo: "chaves" },
  { re: /\bfun[ \t]+(?:<[^>]*>[ \t]*)?(?:[\w.]+\.)?([A-Za-z_]\w*)[ \t]*\(/g, exts: [".kt", ".kts"], tipo: "chaves" },
  { re: /\bfunc[ \t]+([A-Za-z_]\w*)[ \t]*(?:<[^>]*>)?[ \t]*\(/g, exts: [".swift"], tipo: "chaves" },
  { re: /\bdef[ \t]+([A-Za-z_]\w*)[ \t]*(?:\[[^\]]*\])?[ \t]*\(/g, exts: [".scala"], tipo: "chaves" },
  // function nome(...) — JS/TS/PHP
  { re: /\bfunction[ \t]*\*?[ \t]*([A-Za-z_$][\w$]*)[ \t]*\(/g, exts: null, tipo: "chaves" },
  // const nome = (params) => ... / const nome = async (params) =>
  { re: /\b(?:const|let|var)[ \t]+([A-Za-z_$][\w$]*)[ \t]*(?::[^=\n]+)?=[ \t]*(?:async[ \t]*)?(?:<[^>\n]+>[ \t]*)?\(/g, exts: [".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs"], tipo: "chaves", seta: true },
  // método: início de linha, modificadores opcionais, nome(params)
  { re: /^[ \t]*(?:(?:public|private|protected|static|async|final|override|abstract|virtual|sealed|internal|export|readonly|get|set|pub|open|suspend)[ \t]+)*([A-Za-z_$][\w$]*)[ \t]*\(/gm, exts: [".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".java", ".cs", ".php", ".kt", ".kts", ".swift", ".scala"], tipo: "chaves" },
];

function fecharParen(texto: string, abre: number): number {
  let profundidade = 0;
  for (let i = abre; i < texto.length; i++) {
    if (texto[i] === "(") profundidade++;
    else if (texto[i] === ")") {
      profundidade--;
      if (profundidade === 0) return i;
    }
  }
  return -1;
}

function encontrarDeclaracoes(limpo: string, extensao: string): Declaracao[] {
  const achadas: Declaracao[] = [];
  const vistos = new Set<string>();
  for (const padrao of PADROES) {
    if (padrao.exts && !padrao.exts.includes(extensao)) continue;
    padrao.re.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = padrao.re.exec(limpo)) !== null) {
      const nome = m[1];
      if (!nome || PALAVRAS_RESERVADAS.has(nome)) continue;
      const abreParen = m.index + m[0].length - 1;
      const chave = `${nome}@${abreParen}`;
      if (vistos.has(chave)) continue;
      vistos.add(chave);
      achadas.push({ nome, indice: m.index, abreParen, tipo: padrao.tipo, seta: padrao.seta ?? false });
    }
  }
  // Ruby: def nome sem parênteses.
  if (extensao === ".rb") {
    const re = /^[ \t]*def[ \t]+([A-Za-z_]\w*)[ \t]*$/gm;
    let m: RegExpExecArray | null;
    while ((m = re.exec(limpo)) !== null) {
      achadas.push({ nome: m[1], indice: m.index, abreParen: -1, tipo: "ruby", seta: false });
    }
  }
  return achadas.sort((a, b) => a.indice - b.indice);
}

// ---------------------------------------------------------------------------
// Corpo da função
// ---------------------------------------------------------------------------

interface Corpo {
  inicio: number; // índice onde o corpo começa (após "{" ou ":")
  fim: number; // índice exclusivo do fim do corpo
  linhaFim: number; // 1-based
  aninhamento: number;
  linhaAninhamento: number;
}

function linhaDe(texto: string, indice: number): number {
  let linha = 1;
  for (let i = 0; i < indice && i < texto.length; i++) if (texto[i] === "\n") linha++;
  return linha;
}

function corpoChaves(limpo: string, decl: Declaracao, fechaParen: number): Corpo | null {
  // Procura o "{" do corpo. Um ";" antes significa declaração sem corpo
  // (interface/abstrato). Um bloco de tipo de retorno { ... } seguido de
  // outro "{" é pulado.
  let i = fechaParen + 1;
  let abre = -1;
  while (i < limpo.length) {
    const c = limpo[i];
    if (c === ";") break;
    if (c === "{") { abre = i; break; }
    if (c === "\n" && i - fechaParen > 400) break;
    i++;
  }
  if (abre === -1) {
    // Arrow de expressão: const f = (x) => x + 1;
    if (decl.seta) {
      const resto = limpo.slice(fechaParen + 1, fechaParen + 600);
      const fimLinha = resto.indexOf("\n");
      const trecho = fimLinha === -1 ? resto : resto.slice(0, fimLinha);
      const seta = trecho.indexOf("=>");
      if (seta === -1) return null;
      const inicio = fechaParen + 1 + seta + 2;
      const fim = fechaParen + 1 + trecho.length;
      return { inicio, fim, linhaFim: linhaDe(limpo, fim), aninhamento: 0, linhaAninhamento: linhaDe(limpo, decl.indice) };
    }
    return null;
  }
  if (decl.seta) {
    const entre = limpo.slice(fechaParen + 1, abre);
    if (!entre.includes("=>")) return null;
  }
  // Balanceia as chaves; se logo após fechar vier outro "{", o primeiro era
  // tipo de retorno (ex.: function f(): { a: number } { ... }).
  for (let tentativa = 0; tentativa < 2; tentativa++) {
    let profundidade = 0;
    let maximo = 0;
    let linhaMaximo = linhaDe(limpo, abre);
    let j = abre;
    for (; j < limpo.length; j++) {
      if (limpo[j] === "{") {
        profundidade++;
        if (profundidade > maximo) {
          maximo = profundidade;
          linhaMaximo = linhaDe(limpo, j);
        }
      } else if (limpo[j] === "}") {
        profundidade--;
        if (profundidade === 0) break;
      }
    }
    if (j >= limpo.length) return null;
    let k = j + 1;
    while (k < limpo.length && /[ \t]/.test(limpo[k])) k++;
    if (tentativa === 0 && limpo[k] === "{" && !decl.seta) {
      abre = k;
      continue;
    }
    return {
      inicio: abre + 1,
      fim: j,
      linhaFim: linhaDe(limpo, j),
      aninhamento: Math.max(0, maximo - 1),
      linhaAninhamento: linhaMaximo,
    };
  }
  return null;
}

function corpoIndentacao(limpo: string, decl: Declaracao, fechaParen: number): Corpo | null {
  const linhas = limpo.split("\n");
  const linhaInicio = linhaDe(limpo, decl.indice);
  const linhaDecl = linhas[linhaInicio - 1] ?? "";
  const recuoBase = (linhaDecl.match(/^[ \t]*/) ?? [""])[0].replace(/\t/g, "    ").length;
  // Dois-pontos que fecha a assinatura (pode estar em linha seguinte).
  let pos = fechaParen === -1 ? decl.indice : fechaParen;
  if (decl.tipo === "indentacao") {
    const doisPontos = limpo.indexOf(":", pos);
    if (doisPontos === -1) return null;
    pos = doisPontos;
    // def f(): return 1  (corpo na mesma linha)
    const restoLinha = limpo.slice(pos + 1, limpo.indexOf("\n", pos + 1) === -1 ? limpo.length : limpo.indexOf("\n", pos + 1));
    if (restoLinha.trim() !== "") {
      return { inicio: pos + 1, fim: pos + 1 + restoLinha.length, linhaFim: linhaInicio, aninhamento: 0, linhaAninhamento: linhaInicio };
    }
  }
  let ultima = linhaInicio;
  let recuoMaximo = recuoBase;
  let linhaRecuoMaximo = linhaInicio;
  const recuos: number[] = [];
  for (let n = linhaInicio + 1; n <= linhas.length; n++) {
    const linha = linhas[n - 1];
    if (linha.trim() === "") continue;
    const recuo = (linha.match(/^[ \t]*/) ?? [""])[0].replace(/\t/g, "    ").length;
    if (decl.tipo === "ruby" && recuo === recuoBase && /^end\b/.test(linha.trim())) {
      ultima = n;
      break;
    }
    if (recuo <= recuoBase) break;
    ultima = n;
    recuos.push(recuo);
    if (recuo > recuoMaximo) {
      recuoMaximo = recuo;
      linhaRecuoMaximo = n;
    }
  }
  if (ultima === linhaInicio) return null;
  const unidade = recuos.length ? Math.min(...recuos) - recuoBase : 4;
  const nivelMaximo = unidade > 0 ? Math.round((recuoMaximo - recuoBase) / unidade) : 1;
  const inicio = limpo.indexOf("\n", pos) + 1;
  let fim = 0;
  for (let n = 0; n < ultima; n++) fim += (linhas[n]?.length ?? 0) + 1;
  return {
    inicio,
    fim: Math.min(fim, limpo.length),
    linhaFim: ultima,
    aninhamento: Math.max(0, nivelMaximo - 1),
    linhaAninhamento: linhaRecuoMaximo,
  };
}

// ---------------------------------------------------------------------------
// Métricas
// ---------------------------------------------------------------------------

function contar(corpo: string, re: RegExp): number {
  return (corpo.match(re) ?? []).length;
}

function decisoesDe(corpo: string, extensao: string): Decisoes {
  const python = extensao === ".py";
  const se = contar(corpo, /\bif\b/g) + contar(corpo, /\belif\b/g);
  const laco = contar(corpo, /\bfor\b/g) + contar(corpo, /\bwhile\b/g);
  const caso = contar(corpo, /\bcase\b/g);
  const captura = contar(corpo, /\bcatch\b/g) + contar(corpo, /\bexcept\b/g);
  const logico = contar(corpo, /&&/g) + contar(corpo, /\|\|/g) + contar(corpo, /\?\?/g)
    + (python || extensao === ".rb" ? contar(corpo, /\band\b/g) + contar(corpo, /\bor\b/g) : 0);
  const ternario = python ? contar(corpo, /\bif\b[^:\n]*\belse\b/g) : contar(corpo, /\?(?![?.])/g);
  // Em Python, "x if c else y" já contou o if em `se`; não soma de novo.
  const total = se + laco + caso + captura + logico + (python ? 0 : ternario);
  return { se, laco, caso, captura, logico, ternario: python ? 0 : ternario, total };
}

export function nomesDeParametros(bruto: string, extensao: string): string[] {
  const texto = bruto.trim();
  if (texto === "" || texto === "void") return [];
  const partes: string[] = [];
  let profundidade = 0;
  let atual = "";
  for (const c of texto) {
    if ("([{<".includes(c)) profundidade++;
    if (")]}>".includes(c)) profundidade = Math.max(0, profundidade - 1);
    if (c === "," && profundidade === 0) {
      partes.push(atual);
      atual = "";
    } else atual += c;
  }
  if (atual.trim() !== "") partes.push(atual);
  const nomes: string[] = [];
  for (const parte of partes) {
    let p = parte.trim();
    if (p === "" || p === "/" || p === "*") continue; // marcadores do Python
    p = p.replace(/@\w+(\([^)]*\))?/g, "").trim(); // anotações
    const semPadrao = p.split("=")[0].trim();
    const antesDoisPontos = semPadrao.split(":")[0].trim();
    let nome: string;
    if (antesDoisPontos.startsWith("{") || antesDoisPontos.startsWith("[")) {
      nome = "{…}";
    } else {
      const tokens = antesDoisPontos.replace(/^[.*&]+/, "").split(/\s+/).filter(Boolean);
      // Go escreve "nome tipo"; Java/C# escrevem "Tipo nome".
      const escolhido = extensao === ".go" ? tokens[0] : tokens[tokens.length - 1];
      nome = (escolhido ?? antesDoisPontos).replace(/^[.*&]+/, "").replace(/\[\]$/, "").replace(/\?$/, "");
    }
    if ((extensao === ".py" && (nome === "self" || nome === "cls"))) continue;
    if (nome !== "") nomes.push(nome);
  }
  return nomes;
}

function faixaDe(pontuacao: number): Faixa {
  if (pontuacao >= 25) return "urgente";
  if (pontuacao >= 12) return "refatorar";
  if (pontuacao >= 5) return "observar";
  return "tranquila";
}

export function analisarCodigo(codigo: string, arquivo: string): FuncaoAnalisada[] {
  const extensao = extname(arquivo).toLowerCase() || ".ts";
  const limpo = limparCodigo(codigo, extensao);
  const linhasLimpas = limpo.split("\n");
  const funcoes: FuncaoAnalisada[] = [];

  for (const decl of encontrarDeclaracoes(limpo, extensao)) {
    const fechaParen = decl.abreParen === -1 ? -1 : fecharParen(limpo, decl.abreParen);
    if (decl.abreParen !== -1 && fechaParen === -1) continue;
    const corpo = decl.tipo === "chaves"
      ? corpoChaves(limpo, decl, fechaParen)
      : corpoIndentacao(limpo, decl, fechaParen);
    if (!corpo) continue;

    const linhaInicio = linhaDe(limpo, decl.indice);
    const textoCorpo = limpo.slice(corpo.inicio, corpo.fim);
    const decisoes = decisoesDe(textoCorpo, extensao);
    const ciclomática = 1 + decisoes.total;
    const parametrosBrutos = decl.abreParen === -1 ? "" : limpo.slice(decl.abreParen + 1, fechaParen);
    const nomesParametros = nomesDeParametros(parametrosBrutos, extensao);
    const linhas = corpo.linhaFim - linhaInicio + 1;
    let linhasCodigo = 0;
    for (let n = linhaInicio; n <= corpo.linhaFim; n++) {
      if ((linhasLimpas[n - 1] ?? "").trim() !== "") linhasCodigo++;
    }
    const retornos = contar(textoCorpo, /\breturn\b/g);

    const partes: PartesPontuacao = {
      ciclomática: arredondar1(Math.max(0, ciclomática - 5) * 3),
      aninhamento: arredondar1(Math.max(0, corpo.aninhamento - 2) * 5),
      linhas: arredondar1(Math.max(0, linhas - 30) / 5),
      parametros: arredondar1(Math.max(0, nomesParametros.length - 3) * 2),
      retornos: arredondar1(Math.max(0, retornos - 4) * 0.5),
    };
    const pontuacao = arredondar1(
      partes.ciclomática + partes.aninhamento + partes.linhas + partes.parametros + partes.retornos,
    );

    const detalheDecisoes = [
      decisoes.se ? `if×${decisoes.se}` : "",
      decisoes.laco ? `laço×${decisoes.laco}` : "",
      decisoes.caso ? `case×${decisoes.caso}` : "",
      decisoes.captura ? `catch/except×${decisoes.captura}` : "",
      decisoes.logico ? `lógico×${decisoes.logico}` : "",
      decisoes.ternario ? `ternário×${decisoes.ternario}` : "",
    ].filter(Boolean).join(", ") || "nenhum ponto de decisão";

    const evidencias = [
      `ciclomática ${ciclomática} = 1 + ${decisoes.total} ${decisoes.total === 1 ? "decisão" : "decisões"} (${detalheDecisoes})`,
      `aninhamento máximo ${corpo.aninhamento} (linha ${corpo.linhaAninhamento})`,
      `${linhas} linhas (${linhaInicio}–${corpo.linhaFim}), ${linhasCodigo} de código`,
      `${nomesParametros.length} parâmetro(s)${nomesParametros.length ? `: ${nomesParametros.join(", ")}` : ""}`,
      `${retornos} return(s)`,
    ];

    const sugestoes: string[] = [];
    if (ciclomática > LIMIARES.ciclomática) sugestoes.push("extrair condições para funções nomeadas ou trocar a cadeia de ifs por tabela de decisão");
    if (corpo.aninhamento > LIMIARES.aninhamento) sugestoes.push("achatar com guard clauses (retorno antecipado) antes de aninhar mais um nível");
    if (linhas > LIMIARES.linhas) sugestoes.push("dividir em etapas nomeadas: validar, transformar, persistir");
    if (nomesParametros.length > LIMIARES.parametros) sugestoes.push("agrupar parâmetros num objeto de opções com nome próprio");
    if (retornos > 6) sugestoes.push("conferir se os muitos returns são guard clauses ou fluxo escondido");
    if (sugestoes.length === 0 && pontuacao >= 5) {
      const maior = (Object.entries(partes) as Array<[string, number]>)
        .sort((a, b) => b[1] - a[1])[0];
      sugestoes.push(`nenhum limiar estourado, mas a soma pesa: atacar primeiro a maior cor do feixe (${maior[0]}, ${formatarNumero(maior[1])} pts)`);
    }
    if (sugestoes.length === 0) sugestoes.push("manter como está; o feixe sai limpo do prisma");

    funcoes.push({
      nome: decl.nome,
      arquivo,
      linhaInicio,
      linhaFim: corpo.linhaFim,
      linhas,
      linhasCodigo,
      parametros: nomesParametros.length,
      nomesParametros,
      ciclomática,
      decisoes,
      aninhamento: corpo.aninhamento,
      linhaAninhamento: corpo.linhaAninhamento,
      retornos,
      pontuacao,
      partes,
      faixa: faixaDe(pontuacao),
      evidencias,
      sugestoes,
    });
  }
  return ordenar(funcoes);
}

export function ordenar(funcoes: FuncaoAnalisada[]): FuncaoAnalisada[] {
  return [...funcoes].sort((a, b) =>
    b.pontuacao - a.pontuacao
    || b.ciclomática - a.ciclomática
    || b.linhas - a.linhas
    || a.arquivo.localeCompare(b.arquivo)
    || a.linhaInicio - b.linhaInicio
    || a.nome.localeCompare(b.nome));
}

export function resumir(funcoes: FuncaoAnalisada[], arquivos: number): Resumo {
  const n = funcoes.length;
  const soma = (f: (x: FuncaoAnalisada) => number): number => funcoes.reduce((s, x) => s + f(x), 0);
  const pontuacaoMedia = n ? arredondar1(soma((f) => f.pontuacao) / n) : 0;
  return {
    arquivos,
    funcoes: n,
    ciclomáticaMedia: n ? arredondar1(soma((f) => f.ciclomática) / n) : 0,
    ciclomáticaMaxima: n ? Math.max(...funcoes.map((f) => f.ciclomática)) : 0,
    aninhamentoMaximo: n ? Math.max(...funcoes.map((f) => f.aninhamento)) : 0,
    linhasMaximas: n ? Math.max(...funcoes.map((f) => f.linhas)) : 0,
    parametrosMaximos: n ? Math.max(...funcoes.map((f) => f.parametros)) : 0,
    acimaCiclomática: funcoes.filter((f) => f.ciclomática > LIMIARES.ciclomática).length,
    acimaAninhamento: funcoes.filter((f) => f.aninhamento > LIMIARES.aninhamento).length,
    acimaLinhas: funcoes.filter((f) => f.linhas > LIMIARES.linhas).length,
    acimaParametros: funcoes.filter((f) => f.parametros > LIMIARES.parametros).length,
    urgentes: funcoes.filter((f) => f.faixa === "urgente").length,
    paraRefatorar: funcoes.filter((f) => f.faixa === "refatorar").length,
    pontuacaoMedia,
    nitidez: Math.max(0, 100 - Math.round(4 * pontuacaoMedia)),
  };
}

export function analisarPasta(pasta: string, rotulo?: string): Resultado {
  const funcoes: FuncaoAnalisada[] = [];
  let arquivosLidos = 0;
  let arquivosIgnorados = 0;

  const andar = (dir: string): void => {
    let entradas: string[];
    try {
      entradas = readdirSync(dir).sort();
    } catch {
      return;
    }
    for (const nome of entradas) {
      const caminho = join(dir, nome);
      let info;
      try {
        info = statSync(caminho);
      } catch {
        continue;
      }
      if (info.isDirectory()) {
        if (!PASTAS_IGNORADAS.has(nome) && !nome.startsWith(".")) andar(caminho);
        continue;
      }
      if (!EXTENSOES.has(extname(nome).toLowerCase())) continue;
      if (info.size > TAMANHO_MAXIMO) {
        arquivosIgnorados++;
        continue;
      }
      const rel = relative(pasta, caminho).split(sep).join("/");
      arquivosLidos++;
      funcoes.push(...analisarCodigo(readFileSync(caminho, "utf8"), rel));
    }
  };
  andar(pasta);

  const ordenadas = ordenar(funcoes);
  return {
    pasta: rotulo ?? pasta,
    arquivosLidos,
    arquivosIgnorados,
    limiares: LIMIARES,
    resumo: resumir(ordenadas, arquivosLidos),
    funcoes: ordenadas,
  };
}

export function resultadoDeCodigo(codigo: string, arquivo: string): Resultado {
  const funcoes = analisarCodigo(codigo, arquivo);
  return {
    pasta: arquivo,
    arquivosLidos: 1,
    arquivosIgnorados: 0,
    limiares: LIMIARES,
    resumo: resumir(funcoes, 1),
    funcoes,
  };
}
