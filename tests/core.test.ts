import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
  analisarCodigo,
  analisarPasta,
  limparCodigo,
  nomesDeParametros,
  resultadoDeCodigo,
} from "../src/core.ts";
import { scanExemplo } from "../src/server.ts";

test("função simples: ciclomática 1, aninhamento 0, faixa tranquila", () => {
  const [f] = analisarCodigo("function dobro(x: number): number {\n  return x * 2;\n}\n", "a.ts");
  assert.equal(f.nome, "dobro");
  assert.equal(f.ciclomática, 1);
  assert.equal(f.aninhamento, 0);
  assert.equal(f.linhas, 3);
  assert.equal(f.parametros, 1);
  assert.deepEqual(f.nomesParametros, ["x"]);
  assert.equal(f.pontuacao, 0);
  assert.equal(f.faixa, "tranquila");
});

test("decisões: if, &&, ||, laço e ternário somam na ciclomática", () => {
  const codigo = `function f(a: boolean, b: boolean, xs: number[]): number {
  let total = 0;
  if (a && b) total += 1;
  if (a || b) total += 2;
  for (const x of xs) total += x;
  return total > 10 ? total : 0;
}
`;
  const [f] = analisarCodigo(codigo, "a.ts");
  assert.equal(f.decisoes.se, 2);
  assert.equal(f.decisoes.logico, 2);
  assert.equal(f.decisoes.laco, 1);
  assert.equal(f.decisoes.ternario, 1);
  assert.equal(f.ciclomática, 7);
});

test("strings e comentários não contam como decisão", () => {
  const codigo = `function f(): string {
  // if (x && y) { for (;;) {} }
  const texto = "if (a || b) while (c) {}";
  /* case 1: catch {} */
  return texto;
}
`;
  const [f] = analisarCodigo(codigo, "a.ts");
  assert.equal(f.ciclomática, 1);
  assert.equal(f.aninhamento, 0);
});

test("template literal: texto some, ${...} aninhado continua código", () => {
  const codigo = "function f(xs: number[]): string {\n"
    + "  return `total ${xs.length ? `if (falso) {}` : \"zero\"} if (tambem falso)`;\n"
    + "}\n";
  const [f] = analisarCodigo(codigo, "a.ts");
  assert.equal(f.linhas, 3);
  assert.equal(f.decisoes.se, 0);
  assert.equal(f.decisoes.ternario, 1);
  assert.equal(f.ciclomática, 2);
});

test("aninhamento máximo e sua linha", () => {
  const codigo = `function f(xs: number[]): number {
  let total = 0;
  for (const x of xs) {
    if (x > 0) {
      if (x > 10) {
        total += x;
      }
    }
  }
  return total;
}
`;
  const [f] = analisarCodigo(codigo, "a.ts");
  assert.equal(f.aninhamento, 3);
  assert.equal(f.linhaAninhamento, 5);
});

test("arrow function com corpo de expressão e com bloco", () => {
  const codigo = `export const soma = (a: number, b: number): number => a + b;
export const maior = (a: number, b: number): number => {
  if (a > b) return a;
  return b;
};
const chamada = soma(1, 2);
`;
  const funcoes = analisarCodigo(codigo, "a.ts");
  assert.deepEqual(funcoes.map((f) => f.nome).sort(), ["maior", "soma"]);
  const soma = funcoes.find((f) => f.nome === "soma");
  assert.equal(soma?.linhas, 1);
  assert.equal(soma?.parametros, 2);
});

test("método de classe e interface sem corpo", () => {
  const codigo = `interface Servico {
  buscar(id: string): string;
}
class Loja {
  buscar(id: string): string {
    if (id === "") return "";
    return id;
  }
}
`;
  const funcoes = analisarCodigo(codigo, "a.ts");
  assert.equal(funcoes.length, 1);
  assert.equal(funcoes[0].nome, "buscar");
  assert.equal(funcoes[0].ciclomática, 2);
});

test("python: self fora dos parâmetros, and/or/elif contam", () => {
  const codigo = `class Relatorio:
    def gerar(self, ano, detalhado):
        if ano > 2020 and detalhado:
            return "novo"
        elif ano > 2010 or detalhado:
            return "médio"
        return "velho"
`;
  const [f] = analisarCodigo(codigo, "a.py");
  assert.equal(f.nome, "gerar");
  assert.deepEqual(f.nomesParametros, ["ano", "detalhado"]);
  assert.equal(f.decisoes.se, 2);
  assert.equal(f.decisoes.logico, 2);
  assert.equal(f.ciclomática, 5);
  assert.equal(f.aninhamento, 1);
  assert.equal(f.retornos, 3);
});

test("go: receptor, case e nome do parâmetro antes do tipo", () => {
  const codigo = `package precos

func (l Loja) Desconto(total float64, faixa string) float64 {
	switch faixa {
	case "ouro":
		return total * 0.85
	case "prata":
		return total * 0.9
	default:
		return total
	}
}
`;
  const [f] = analisarCodigo(codigo, "a.go");
  assert.equal(f.nome, "Desconto");
  assert.deepEqual(f.nomesParametros, ["total", "faixa"]);
  assert.equal(f.decisoes.caso, 2);
  assert.equal(f.ciclomática, 3);
});

test("parâmetros: padrão com vírgula, desestruturação e tipos", () => {
  assert.deepEqual(
    nomesDeParametros("a: number, b = [1, 2], { c, d }: Opcoes, ...resto: string[]", ".ts"),
    ["a", "b", "{…}", "resto"],
  );
  assert.deepEqual(nomesDeParametros("String nome, int idade", ".java"), ["nome", "idade"]);
  assert.deepEqual(nomesDeParametros("nome string, idade int", ".go"), ["nome", "idade"]);
  assert.deepEqual(nomesDeParametros("", ".ts"), []);
  assert.deepEqual(nomesDeParametros("self, ano, *args, **kwargs", ".py"), ["ano", "args", "kwargs"]);
});

test("pontuação, faixa e sugestões de uma função pesada", () => {
  const corpo = Array.from({ length: 40 }, (_, i) => `  if (x > ${i}) total += ${i};`).join("\n");
  const codigo = `function pesada(a: number, b: number, c: number, d: number, e: number): number {
  let total = a + b + c + d + e;
  const x = total;
${corpo}
  return total;
}
`;
  const [f] = analisarCodigo(codigo, "a.ts");
  assert.equal(f.ciclomática, 41);
  assert.equal(f.faixa, "urgente");
  assert.ok(f.partes.ciclomática > 0);
  assert.ok(f.sugestoes.some((s) => s.includes("tabela de decisão")));
  assert.ok(f.sugestoes.some((s) => s.includes("objeto de opções")));
  assert.ok(f.evidencias[0].includes("ciclomática 41"));
});

test("ranking ordena por pontuação e desempata de forma determinística", () => {
  const codigo = `function leve(): number { return 1; }
function media(x: number): number {
  if (x > 1) return 1;
  if (x > 2) return 2;
  if (x > 3) return 3;
  if (x > 4) return 4;
  if (x > 5) return 5;
  if (x > 6) return 6;
  return 0;
}
`;
  const resultado = resultadoDeCodigo(codigo, "a.ts");
  assert.equal(resultado.funcoes[0].nome, "media");
  assert.equal(resultado.funcoes[1].nome, "leve");
  assert.equal(resultado.resumo.funcoes, 2);
});

test("limparCodigo preserva linhas e comprimento", () => {
  const original = "const a = 'x\ny'; // if\nif (a) {}\n";
  const limpo = limparCodigo(original, ".ts");
  assert.equal(limpo.length, original.length);
  assert.equal(limpo.split("\n").length, original.split("\n").length);
  assert.ok(limpo.includes("if (a)"));
});

test("scan de pasta ignora node_modules e pastas ocultas", () => {
  const raiz = mkdtempSync(join(tmpdir(), "ara435-"));
  mkdirSync(join(raiz, "src"), { recursive: true });
  mkdirSync(join(raiz, "node_modules", "pacote"), { recursive: true });
  mkdirSync(join(raiz, ".git"), { recursive: true });
  writeFileSync(join(raiz, "src", "a.ts"), "export function a(): number { return 1; }\n");
  writeFileSync(join(raiz, "node_modules", "pacote", "b.ts"), "export function b(): number { return 2; }\n");
  writeFileSync(join(raiz, ".git", "c.ts"), "export function c(): number { return 3; }\n");
  writeFileSync(join(raiz, "src", "notas.txt"), "function d() {}\n");
  const resultado = analisarPasta(raiz);
  assert.equal(resultado.arquivosLidos, 1);
  assert.deepEqual(resultado.funcoes.map((f) => f.nome), ["a"]);
  assert.equal(resultado.funcoes[0].arquivo, "src/a.ts");
});

test("exemplo embutido: valores-âncora", () => {
  const resultado = scanExemplo();
  assert.equal(resultado.arquivosLidos, 3);
  assert.equal(resultado.resumo.funcoes, 8);
  assert.equal(resultado.resumo.ciclomáticaMaxima, 26);
  assert.equal(resultado.resumo.aninhamentoMaximo, 6);
  assert.equal(resultado.resumo.linhasMaximas, 66);
  assert.equal(resultado.resumo.parametrosMaximos, 6);
  assert.equal(resultado.resumo.nitidez, 19);
  const topo = resultado.funcoes[0];
  assert.equal(topo.nome, "processarPedido");
  assert.equal(topo.ciclomática, 26);
  assert.equal(topo.aninhamento, 5);
  assert.equal(topo.linhas, 66);
  assert.equal(topo.parametros, 6);
  assert.equal(topo.pontuacao, 91.2);
  assert.equal(topo.faixa, "urgente");
  const segunda = resultado.funcoes[1];
  assert.equal(segunda.nome, "gerar_relatorio");
  assert.equal(segunda.ciclomática, 15);
  assert.equal(segunda.aninhamento, 6);
  const limpa = resultado.funcoes[resultado.funcoes.length - 1];
  assert.equal(limpa.nome, "formatarPreco");
  assert.equal(limpa.ciclomática, 1);
  // Determinístico: duas leituras, mesmo resultado.
  assert.deepEqual(scanExemplo(), resultado);
});
