// Bancada de óptica do ARA 435 — página única, fontes do sistema, sem CDN.
// O objeto é a bancada: fonte de luz, prisma triangular de vidro, espectro
// no anteparo, régua de centímetros na borda e cada função como um feixe
// cuja largura é a pontuação de refatoração, segmentado pelas cores das
// métricas. Etiquetas de laboratório identificam cada amostra.

import { formatarNumero } from "./core.ts";
import type { FuncaoAnalisada, Resultado } from "./core.ts";
import { CORES } from "./grafico.ts";

function escapar(texto: string): string {
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const ROTULO_FAIXA: Record<string, string> = {
  urgente: "urgente",
  refatorar: "refatorar",
  observar: "observar",
  tranquila: "tranquila",
};

function segmentos(f: FuncaoAnalisada, maximo: number): string {
  if (f.pontuacao === 0) {
    return `<span class="feixe-limpo" title="feixe limpo: pontuação 0"></span>`;
  }
  const largura = Math.max(4, (f.pontuacao / maximo) * 100);
  const partes: Array<[number, string, string]> = [
    [f.partes.ciclomática, CORES.ciclomática, "ciclomática"],
    [f.partes.aninhamento, CORES.aninhamento, "aninhamento"],
    [f.partes.linhas, CORES.linhas, "linhas"],
    [f.partes.parametros, CORES.parametros, "parâmetros"],
    [f.partes.retornos, CORES.retornos, "retornos"],
  ];
  const dentro = partes
    .filter(([valor]) => valor > 0)
    .map(([valor, cor, rotulo]) =>
      `<span style="width:${((valor / f.pontuacao) * 100).toFixed(1)}%;background:${cor}" title="${rotulo}: ${formatarNumero(valor)} pts"></span>`)
    .join("");
  return `<span class="feixe" style="width:${largura.toFixed(1)}%">${dentro}</span>`;
}

function linhaFuncao(f: FuncaoAnalisada, indice: number, maximo: number): string {
  return `<li class="amostra faixa-${f.faixa}" data-indice="${indice}" data-faixa="${f.faixa}">
    <button type="button" class="amostra-botao" data-selecionar="${indice}" aria-label="Inspecionar ${escapar(f.nome)}">
      <span class="etiqueta"><span class="furo" aria-hidden="true"></span><strong>${escapar(f.nome)}</strong><small>${escapar(f.arquivo)}:${f.linhaInicio}–${f.linhaFim}</small></span>
      <span class="trilho">${segmentos(f, maximo)}</span>
      <span class="leitura">${formatarNumero(f.pontuacao)} pts</span>
      <span class="selo selo-${f.faixa}">${ROTULO_FAIXA[f.faixa]}</span>
      <span class="metricas">ciclo ${f.ciclomática} · aninh. ${f.aninhamento} · ${f.linhas} linhas · ${f.parametros} param. · ${f.retornos} ret.</span>
    </button>
  </li>`;
}

function prismaSvg(): string {
  const cores = [CORES.ciclomática, CORES.aninhamento, CORES.linhas, CORES.parametros, CORES.retornos];
  const rotulos = ["ciclomática", "aninhamento", "linhas", "parâmetros", "retornos"];
  const faixas = cores.map((cor, i) => {
    const y1 = 96 + i * 34;
    return `<polygon class="banda banda-${i}" points="352,${168 + i * 7} 668,${y1} 668,${y1 + 24} 352,${176 + i * 7}" fill="${cor}" opacity="0.72"/>
      <text x="680" y="${y1 + 17}" class="rotulo-banda">${rotulos[i]}</text>`;
  }).join("\n      ");
  return `<svg class="prisma" viewBox="0 0 820 300" role="img" aria-label="Prisma triangular sobre a bancada: um feixe branco entra pela esquerda e sai decomposto em cinco cores, uma para cada métrica">
      <defs>
        <linearGradient id="vidro" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#dff6fd" stop-opacity="0.5"/>
          <stop offset="0.55" stop-color="#9fd8ea" stop-opacity="0.18"/>
          <stop offset="1" stop-color="#eafcff" stop-opacity="0.42"/>
        </linearGradient>
      </defs>
      <!-- fonte de luz -->
      <g>
        <rect x="18" y="128" width="86" height="74" rx="6" class="caixa-fonte"/>
        <circle cx="104" cy="165" r="13" class="lente"/>
        <circle cx="104" cy="165" r="6" fill="#fff8dc"/>
        <text x="61" y="222" class="rotulo-banda" text-anchor="middle">fonte</text>
        <text x="61" y="238" class="rotulo-miudo" text-anchor="middle">sua função</text>
        <rect x="46" y="202" width="30" height="26" class="pe"/>
      </g>
      <!-- feixe branco -->
      <polygon class="feixe-branco" points="117,158 292,158 292,176 117,174" fill="#ffffff" opacity="0.92"/>
      <!-- prisma -->
      <g>
        <polygon points="330,58 252,238 408,238" fill="url(#vidro)" stroke="#eafcff" stroke-width="2" stroke-linejoin="round"/>
        <line x1="330" y1="58" x2="316" y2="238" stroke="#ffffff" stroke-opacity="0.35"/>
        <rect x="306" y="238" width="48" height="14" class="pe"/>
        <text x="330" y="274" class="rotulo-banda" text-anchor="middle">prisma ARA 435</text>
      </g>
      <!-- espectro -->
      ${faixas}
      <!-- anteparo -->
      <rect x="662" y="78" width="7" height="196" class="anteparo"/>
      <text x="665" y="292" class="rotulo-miudo" text-anchor="middle">anteparo</text>
    </svg>`;
}

function regua(): string {
  let marcas = "";
  for (let cm = 0; cm <= 40; cm++) {
    const altura = cm % 5 === 0 ? 15 : 8;
    marcas += `<span class="marca" style="left:${(cm / 40) * 100}%"><i style="height:${altura}px"></i>${cm % 5 === 0 ? `<b>${cm}</b>` : ""}</span>`;
  }
  return `<div class="regua" aria-hidden="true">${marcas}<span class="regua-unidade">cm</span></div>`;
}

export function paginaHtml(resultado: Resultado): string {
  const r = resultado.resumo;
  const maximo = Math.max(1, ...resultado.funcoes.map((f) => f.pontuacao));
  const lista = resultado.funcoes.map((f, i) => linhaFuncao(f, i, maximo)).join("\n");
  const primeira = resultado.funcoes[0];
  const dadosJson = JSON.stringify(resultado).replace(/</g, "\\u003c");

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>ARA 435 — Prisma · A função, decomposta em cores</title>
<style>
  :root{
    --fundo:#07090d; --bancada:#10151d; --bancada2:#161e29; --borda:#2a3646;
    --texto:#f4f1e6; --suave:#aebdcb; --fraco:#7e90a4;
    --etiqueta:#f2ead2; --etiqueta-texto:#2c2620;
    --vermelho:${CORES.ciclomática}; --laranja:${CORES.aninhamento};
    --amarelo:${CORES.linhas}; --verde:${CORES.parametros}; --azul:${CORES.retornos};
  }
  *{box-sizing:border-box}
  body{margin:0;background:radial-gradient(1100px 520px at 50% -120px,#1a2432 0,var(--fundo) 62%);color:var(--texto);
    font-family:"Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif;padding:26px 16px 44px}
  .sala{max-width:1020px;margin:0 auto}
  /* placa do laboratório */
  .placa{display:flex;flex-wrap:wrap;gap:14px;align-items:flex-end;justify-content:space-between;margin-bottom:14px}
  .placa h1{font-size:clamp(30px,5vw,46px);margin:0;letter-spacing:.01em}
  .placa h1 .num{color:var(--amarelo)}
  .slogan{font-style:italic;color:var(--suave);font-size:clamp(16px,2.4vw,20px);margin:4px 0 0}
  .fita{display:inline-block;background:var(--etiqueta);color:var(--etiqueta-texto);transform:rotate(-1.4deg);
    padding:7px 14px 6px;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12.5px;
    box-shadow:0 2px 0 rgba(0,0,0,.45);border-left:3px dashed rgba(44,38,32,.35);border-right:3px dashed rgba(44,38,32,.35)}
  /* a bancada */
  .bancada{background:linear-gradient(180deg,var(--bancada2),var(--bancada) 68%);border:1px solid var(--borda);
    border-radius:10px;padding:18px 20px 0;box-shadow:0 22px 44px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,255,255,.06);position:relative}
  .bancada::before,.bancada::after{content:"";position:absolute;top:10px;width:11px;height:11px;border-radius:50%;
    background:radial-gradient(circle at 35% 35%,#cfd9e4,#5b6b7d 65%,#2a3646)}
  .bancada::before{left:10px}.bancada::after{right:10px}
  .prisma{width:100%;height:auto;display:block}
  .caixa-fonte{fill:#232f3f;stroke:#46586e;stroke-width:1.5}
  .lente{fill:#fff3c4;stroke:#c9a94e;stroke-width:2}
  .pe{fill:#2a3646}
  .anteparo{fill:#e8e2cf}
  .rotulo-banda{fill:var(--suave);font-family:ui-monospace,Menlo,Consolas,monospace;font-size:13px}
  .rotulo-miudo{fill:var(--fraco);font-family:ui-monospace,Menlo,Consolas,monospace;font-size:11px}
  .regua{position:relative;height:34px;border-top:2px solid #3a4a5e;margin-top:6px}
  .regua .marca{position:absolute;top:0;transform:translateX(-50%);text-align:center}
  .regua .marca i{display:block;width:1px;background:#6d8199;margin:0 auto}
  .regua .marca b{font-family:ui-monospace,Menlo,Consolas,monospace;font-weight:400;font-size:10px;color:var(--fraco)}
  .regua-unidade{position:absolute;right:0;top:14px;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:10px;color:var(--fraco)}
  /* leituras do instrumento */
  .leituras{display:flex;flex-wrap:wrap;gap:10px 26px;padding:14px 4px 16px;border-top:1px dashed var(--borda);
    font-family:ui-monospace,Menlo,Consolas,monospace;font-size:13.5px;color:var(--suave)}
  .leituras strong{color:var(--texto);font-size:17px}
  .nitidez strong{color:var(--verde)}
  /* amostras: funções como feixes */
  .secao{margin-top:30px}
  .secao h2{font-size:23px;margin:0 0 4px}
  .secao .nota{color:var(--suave);margin:0 0 14px;font-size:15.5px}
  .controles{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:0 0 12px;
    font-family:ui-monospace,Menlo,Consolas,monospace;font-size:13px;color:var(--suave)}
  select,button.acao,textarea{font:inherit}
  select{background:var(--bancada2);color:var(--texto);border:1px solid var(--borda);border-radius:6px;padding:7px 9px}
  ol.amostras{list-style:none;margin:0;padding:0;display:grid;gap:9px}
  .amostra-botao{width:100%;display:grid;grid-template-columns:230px 1fr 74px 92px;gap:6px 14px;align-items:center;
    background:linear-gradient(180deg,#141c27,#0e141d);border:1px solid var(--borda);border-radius:8px;
    padding:10px 14px 10px 10px;color:var(--texto);cursor:pointer;text-align:left;font-family:inherit}
  .amostra-botao:hover{border-color:#46586e}
  .amostra.selecionada .amostra-botao{border-color:var(--amarelo);box-shadow:0 0 0 1px var(--amarelo)}
  .etiqueta{background:var(--etiqueta);color:var(--etiqueta-texto);border-radius:3px;padding:6px 10px 6px 22px;
    position:relative;transform:rotate(-.6deg);box-shadow:0 2px 5px rgba(0,0,0,.4);min-width:0}
  .etiqueta .furo{position:absolute;left:7px;top:50%;width:8px;height:8px;margin-top:-4px;border-radius:50%;
    background:var(--fundo);box-shadow:inset 0 0 0 1.5px #b7a77f}
  .etiqueta strong{display:block;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:14.5px;
    white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .etiqueta small{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:11px;color:#6a5f4a;
    white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block}
  .trilho{height:17px;background:#0a0f16;border:1px solid #223044;border-radius:3px;overflow:hidden;display:flex;align-items:stretch}
  .feixe{display:flex;height:100%}
  .feixe span{display:block;height:100%}
  .feixe-limpo{display:block;width:34px;height:3px;background:#fff;align-self:center;margin-left:2px;border-radius:2px}
  .leitura{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:14px;text-align:right}
  .selo{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:11.5px;text-align:center;
    border:1.5px solid;border-radius:20px;padding:3px 6px;text-transform:uppercase;letter-spacing:.06em}
  .selo-urgente{color:var(--vermelho);border-color:var(--vermelho)}
  .selo-refatorar{color:var(--laranja);border-color:var(--laranja)}
  .selo-observar{color:var(--amarelo);border-color:var(--amarelo)}
  .selo-tranquila{color:var(--verde);border-color:var(--verde)}
  .metricas{grid-column:2/5;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12px;color:var(--fraco)}
  /* caderno de laboratório */
  .caderno{background:repeating-linear-gradient(180deg,#f6efdb 0 27px,#e9dfc4 27px 28px);color:#2c2620;
    border-radius:4px 10px 10px 4px;border-left:7px solid #b3543f;padding:18px 22px 16px;margin-top:18px;
    box-shadow:0 14px 30px rgba(0,0,0,.45)}
  .caderno h3{margin:0 0 2px;font-size:21px}
  .caderno .onde{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12.5px;color:#6a5f4a;margin:0 0 10px}
  .caderno ul{margin:6px 0;padding-left:20px;line-height:1.55}
  .caderno .rotulo{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:11px;text-transform:uppercase;
    letter-spacing:.09em;color:#8a4a38;margin:12px 0 2px}
  /* lâmina de amostra */
  .lamina{background:var(--bancada);border:1px solid var(--borda);border-radius:10px;padding:16px 18px;margin-top:26px}
  .lamina h2{margin:0 0 4px;font-size:21px}
  .lamina p{color:var(--suave);margin:0 0 12px;font-size:15px}
  textarea{width:100%;min-height:130px;background:#0a0f16;color:#e8f2e4;border:1px solid #2c4632;border-radius:6px;
    padding:11px 13px;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:13px;line-height:1.5}
  .linha-acoes{display:flex;flex-wrap:wrap;gap:10px;margin-top:11px;align-items:center}
  button.acao{background:#f2ead2;color:#2c2620;border:0;border-radius:6px;padding:9px 16px;cursor:pointer;
    font-family:ui-monospace,Menlo,Consolas,monospace;font-size:13.5px;box-shadow:0 2px 0 #8a7c58}
  button.acao:active{transform:translateY(1px);box-shadow:none}
  button.acao.secundaria{background:transparent;color:var(--suave);border:1px solid var(--borda);box-shadow:none}
  .aviso{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12.5px;color:var(--laranja)}
  footer{margin-top:34px;color:var(--fraco);font-size:14px;line-height:1.6;border-top:1px dashed var(--borda);padding-top:16px}
  footer code{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12.5px;color:var(--suave)}
  @media (max-width:720px){
    .amostra-botao{grid-template-columns:1fr 74px}
    .trilho{grid-column:1/3;order:3}.metricas{grid-column:1/3;order:4}
    .selo{order:2}.leitura{order:1}
  }
</style>
</head>
<body>
<div class="sala">
  <header class="placa">
    <div>
      <h1><span class="num">ARA 435</span> — Prisma</h1>
      <p class="slogan">A função, decomposta em cores.</p>
    </div>
    <span class="fita">amostra: ${escapar(resultado.pasta)} · 100% local</span>
  </header>

  <section class="bancada" aria-label="Bancada de óptica">
    ${prismaSvg()}
    ${regua()}
    <div class="leituras" id="leituras">
      <span class="nitidez">nitidez do feixe <strong>${r.nitidez}/100</strong></span>
      <span><strong>${r.funcoes}</strong> funções em <strong>${r.arquivos}</strong> arquivo(s)</span>
      <span>ciclomática média <strong>${formatarNumero(r.ciclomáticaMedia)}</strong> · máx. <strong>${r.ciclomáticaMaxima}</strong></span>
      <span>aninhamento máx. <strong>${r.aninhamentoMaximo}</strong></span>
      <span><strong>${r.urgentes}</strong> urgente(s) · <strong>${r.paraRefatorar}</strong> para refatorar</span>
    </div>
  </section>

  <section class="secao" aria-label="Ranking de refatoração">
    <h2>Feixes no anteparo — ranking de refatoração</h2>
    <p class="nota">A largura do feixe é a pontuação; cada cor é a parte de uma métrica.
    Clique numa amostra para ler as evidências no caderno. Feixe branco e fino = função tranquila.</p>
    <div class="controles">
      <label for="filtro">faixa:</label>
      <select id="filtro">
        <option value="">todas</option>
        <option value="urgente">urgente</option>
        <option value="refatorar">refatorar</option>
        <option value="observar">observar</option>
        <option value="tranquila">tranquila</option>
      </select>
      <span id="contagem">${r.funcoes} amostra(s)</span>
    </div>
    <ol class="amostras" id="amostras">
${lista}
    </ol>
    <article class="caderno" id="caderno" aria-live="polite">
      ${primeira ? `<h3>${escapar(primeira.nome)}</h3>
      <p class="onde">${escapar(primeira.arquivo)} · linhas ${primeira.linhaInicio}–${primeira.linhaFim} · ${formatarNumero(primeira.pontuacao)} pts · faixa ${ROTULO_FAIXA[primeira.faixa]}</p>
      <p class="rotulo">evidências</p>
      <ul>${primeira.evidencias.map((e) => `<li>${escapar(e)}</li>`).join("")}</ul>
      <p class="rotulo">o que fazer</p>
      <ul>${primeira.sugestoes.map((s) => `<li>${escapar(s)}</li>`).join("")}</ul>`
      : `<h3>Nenhuma função encontrada</h3><p class="onde">a amostra não tinha declarações reconhecíveis</p>`}
    </article>
  </section>

  <section class="lamina" aria-label="Analisar um trecho">
    <h2>Lâmina de amostra</h2>
    <p>Cole um trecho de código e passe pelo prisma. O trecho vai só até este servidor
    local (<code>127.0.0.1:4350</code>), não é gravado nem executado.</p>
    <label for="arquivo-amostra" style="font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12.5px;color:var(--suave)">nome do arquivo (define a linguagem):</label>
    <input id="arquivo-amostra" value="amostra.ts" size="18"
      style="background:#0a0f16;color:var(--texto);border:1px solid var(--borda);border-radius:6px;padding:6px 9px;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:13px"/>
    <textarea id="codigo" spellcheck="false" placeholder="function exemplo(x) { if (x &gt; 0) { return x; } return 0; }"></textarea>
    <div class="linha-acoes">
      <button type="button" class="acao" id="analisar">passar pelo prisma</button>
      <button type="button" class="acao secundaria" id="voltar">voltar ao exemplo embutido</button>
      <span class="aviso" id="aviso" role="status"></span>
    </div>
  </section>

  <footer>
    <p><strong>Como ler:</strong> pontuação = 3·max(0, ciclomática−5) + 5·max(0, aninhamento−2)
    + max(0, linhas−30)/5 + 2·max(0, parâmetros−3) + 0,5·max(0, retornos−4).
    Faixas: urgente ≥ 25 · refatorar ≥ 12 · observar ≥ 5 · tranquila &lt; 5.
    Nitidez = 100 − 4 × pontuação média (mínimo 0).</p>
    <p><strong>Privacidade:</strong> tudo roda nesta máquina, sem rede e sem executar o código analisado.
    <strong>Limitação honesta:</strong> é heurística textual, não AST completo — funções anônimas,
    macros e sintaxes exóticas podem escapar ou contar a mais. Use o ranking como triagem, não como veredito.</p>
    <p>API local: <code>GET /api/demo</code> · <code>GET /api/scan?pasta=/caminho</code> ·
    <code>POST /api/analisar</code> · <code>GET /api/saude</code></p>
  </footer>
</div>
<script>
"use strict";
var dados = ${dadosJson};
var CORES = {ciclomática:"#ff5a4e",aninhamento:"#ff9f43",linhas:"#ffd166",parametros:"#3ddc84",retornos:"#4cc9f0"};
var ROTULO = {urgente:"urgente",refatorar:"refatorar",observar:"observar",tranquila:"tranquila"};
function fmt(n){ return String(n).replace(".", ","); }
function el(tag, classe, texto){
  var e = document.createElement(tag);
  if (classe) e.className = classe;
  if (texto != null) e.textContent = texto;
  return e;
}
function mostrarCaderno(f){
  var c = document.getElementById("caderno");
  c.textContent = "";
  if (!f){
    c.appendChild(el("h3", null, "Nenhuma função encontrada"));
    c.appendChild(el("p", "onde", "a amostra não tinha declarações reconhecíveis"));
    return;
  }
  c.appendChild(el("h3", null, f.nome));
  c.appendChild(el("p", "onde", f.arquivo + " · linhas " + f.linhaInicio + "–" + f.linhaFim +
    " · " + fmt(f.pontuacao) + " pts · faixa " + ROTULO[f.faixa]));
  c.appendChild(el("p", "rotulo", "evidências"));
  var ul = el("ul");
  f.evidencias.forEach(function(e){ ul.appendChild(el("li", null, e)); });
  c.appendChild(ul);
  c.appendChild(el("p", "rotulo", "o que fazer"));
  var ul2 = el("ul");
  f.sugestoes.forEach(function(s){ ul2.appendChild(el("li", null, s)); });
  c.appendChild(ul2);
}
function selecionar(indice){
  var itens = document.querySelectorAll(".amostra");
  itens.forEach(function(li){ li.classList.toggle("selecionada", Number(li.dataset.indice) === indice); });
  mostrarCaderno(dados.funcoes[indice]);
}
function ligarBotoes(){
  document.querySelectorAll("[data-selecionar]").forEach(function(b){
    b.addEventListener("click", function(){ selecionar(Number(b.dataset.selecionar)); });
  });
}
function renderizar(resultado){
  dados = resultado;
  var r = resultado.resumo;
  var maximo = Math.max.apply(null, [1].concat(resultado.funcoes.map(function(f){ return f.pontuacao; })));
  var ol = document.getElementById("amostras");
  ol.textContent = "";
  resultado.funcoes.forEach(function(f, indice){
    var li = el("li", "amostra faixa-" + f.faixa);
    li.dataset.indice = indice; li.dataset.faixa = f.faixa;
    var botao = el("button", "amostra-botao");
    botao.type = "button"; botao.dataset.selecionar = indice;
    botao.setAttribute("aria-label", "Inspecionar " + f.nome);
    var etiqueta = el("span", "etiqueta");
    etiqueta.appendChild(el("span", "furo"));
    etiqueta.appendChild(el("strong", null, f.nome));
    etiqueta.appendChild(el("small", null, f.arquivo + ":" + f.linhaInicio + "–" + f.linhaFim));
    botao.appendChild(etiqueta);
    var trilho = el("span", "trilho");
    if (f.pontuacao === 0){
      trilho.appendChild(el("span", "feixe-limpo"));
    } else {
      var feixe = el("span", "feixe");
      feixe.style.width = Math.max(4, f.pontuacao / maximo * 100) + "%";
      ["ciclomática","aninhamento","linhas","parametros","retornos"].forEach(function(chave){
        var valor = f.partes[chave];
        if (valor > 0){
          var seg = el("span");
          seg.style.width = (valor / f.pontuacao * 100) + "%";
          seg.style.background = CORES[chave];
          seg.title = chave + ": " + fmt(valor) + " pts";
          feixe.appendChild(seg);
        }
      });
      trilho.appendChild(feixe);
    }
    botao.appendChild(trilho);
    botao.appendChild(el("span", "leitura", fmt(f.pontuacao) + " pts"));
    botao.appendChild(el("span", "selo selo-" + f.faixa, ROTULO[f.faixa]));
    botao.appendChild(el("span", "metricas", "ciclo " + f.ciclomática + " · aninh. " + f.aninhamento +
      " · " + f.linhas + " linhas · " + f.parametros + " param. · " + f.retornos + " ret."));
    li.appendChild(botao);
    ol.appendChild(li);
  });
  var leituras = document.getElementById("leituras");
  leituras.textContent = "";
  function leitura(rotulo, valor, classe){
    var s = el("span", classe || null);
    s.appendChild(document.createTextNode(rotulo + " "));
    s.appendChild(el("strong", null, valor));
    leituras.appendChild(s);
  }
  leitura("nitidez do feixe", r.nitidez + "/100", "nitidez");
  leitura("funções", String(r.funcoes));
  leitura("ciclomática máx.", String(r.ciclomáticaMaxima));
  leitura("aninhamento máx.", String(r.aninhamentoMaximo));
  leitura("urgentes", String(r.urgentes));
  document.getElementById("filtro").value = "";
  document.getElementById("contagem").textContent = r.funcoes + " amostra(s)";
  ligarBotoes();
  if (resultado.funcoes.length) selecionar(0); else mostrarCaderno(null);
}
document.getElementById("filtro").addEventListener("change", function(ev){
  var faixa = ev.target.value;
  var visiveis = 0;
  document.querySelectorAll(".amostra").forEach(function(li){
    var mostra = !faixa || li.dataset.faixa === faixa;
    li.style.display = mostra ? "" : "none";
    if (mostra) visiveis++;
  });
  document.getElementById("contagem").textContent = visiveis + " amostra(s)";
});
document.getElementById("analisar").addEventListener("click", function(){
  var codigo = document.getElementById("codigo").value;
  var arquivo = document.getElementById("arquivo-amostra").value || "amostra.ts";
  var aviso = document.getElementById("aviso");
  aviso.textContent = "";
  fetch("/api/analisar", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({codigo: codigo, arquivo: arquivo})
  }).then(function(res){
    return res.json().then(function(corpo){
      if (!res.ok) throw new Error(corpo.erro || ("HTTP " + res.status));
      renderizar(corpo);
    });
  }).catch(function(erro){ aviso.textContent = erro.message; });
});
document.getElementById("voltar").addEventListener("click", function(){
  fetch("/api/demo").then(function(res){ return res.json(); }).then(renderizar);
});
ligarBotoes();
if (dados.funcoes.length) selecionar(0);
</script>
</body>
</html>
`;
}
