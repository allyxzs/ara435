<div align="center">
  <img src="assets/demo.gif" alt="ARA 435 Prisma: bancada de óptica escura onde um feixe branco sai da fonte, atravessa um prisma triangular de vidro e se decompõe num espectro de cinco cores rotuladas ciclomática, aninhamento, linhas, parâmetros e retornos, enquanto os feixes das funções do exemplo crescem no ranking de refatoração" width="820" />
</div>

<div align="center">
  <img src="assets/logo.svg" alt="ARA 435 Prisma" width="620" />
  <br /><br />
  <strong>A função, decomposta em cores.</strong>
  <p>Analisador local de complexidade de funções: ciclomática aproximada, aninhamento máximo, tamanho em linhas e número de parâmetros por função, com ranking de refatoração e a evidência de cada número.</p>
</div>

---

## O que é o Prisma?

**ARA 435 — Prisma** é um agente local e privado da família 4xx. Toda função difícil é um feixe branco: por fora parece uma coisa só, mas dentro dela moram decisões, níveis de aninhamento, linhas demais e parâmetros de sobra. O Prisma coloca a função na **bancada de óptica** — sala escura de laboratório, fonte de luz, prisma triangular de vidro, anteparo e régua de centímetros na borda da bancada — e decompõe o feixe em cinco cores, uma para cada métrica. Cada função vira um **feixe no anteparo**: a largura é a pontuação de refatoração, os segmentos coloridos mostram de onde os pontos vieram, e a etiqueta de laboratório ao lado traz nome, arquivo e linhas. Clicar numa amostra abre o **caderno de laboratório** com as evidências e o que fazer. Função tranquila é feixe branco e fino: passou pelo prisma sem espalhar.

Ele não executa o código analisado, não importa nada do seu projeto e não usa rede. É uma medição *estática e local*, do jeito que um técnico de óptica confere uma amostra antes de mexer no instrumento.

<div align="center">
  <img src="assets/print.png" alt="A bancada do exemplo embutido: espectro de cinco cores saindo do prisma, nitidez do feixe 19 de 100 e os três primeiros feixes do ranking — processarPedido com 91,2 pontos, gerar_relatorio com 54 e AplicarDesconto com 14" width="820" />
</div>

| Cor no espectro | Métrica | Como é medida |
| :--- | :--- | :--- |
| 🔴 Vermelho | **Ciclomática aproximada** | `1 + decisões`: `if`/`elif`, laços (`for`/`while`), `case`, `catch`/`except`, operadores lógicos (`&&`, `\|\|`, `??`, `and`/`or`) e ternários |
| 🟠 Laranja | **Aninhamento máximo** | Maior profundidade de blocos dentro do corpo (chaves balanceadas; indentação em Python/Ruby), com a linha onde acontece |
| 🟡 Amarelo | **Tamanho** | Linhas da declaração ao fim do corpo, mais as linhas de código (sem vazias, comentários e strings) |
| 🟢 Verde | **Parâmetros** | Contagem e nomes, respeitando padrões com vírgulas, desestruturação e `self`/`cls` fora da conta |
| 🔵 Azul | **Retornos** | Número de `return` no corpo |

## Como rodar

Requisito: **Node 22 ou mais novo** (CI em Node 22; desenvolvido e testado também em Node 24). Zero dependências, sem `npm install`, sem build: o código é TypeScript de tipos apagáveis (*erasable syntax* — só anotações e interfaces), que o Node remove ao executar (`--experimental-strip-types` no 22, nativo no 24; o lançador detecta sozinho). Não há `dist/` nem `node_modules/`.

```bash
# análise determinística do exemplo embutido
./bin/ara435 demo
./bin/ara435 demo --json

# analisa a sua pasta
./bin/ara435 scan /caminho/do/projeto
./bin/ara435 scan /caminho/do/projeto --json

# bancada de óptica web, só nesta máquina
./bin/ara435 serve                  # http://127.0.0.1:4350/ (exemplo embutido)
./bin/ara435 serve /caminho/do/projeto

# regenera assets/grafico.svg a partir do exemplo
./bin/ara435 grafico

# ajuda
./bin/ara435 help
```

Também funciona com `make demo`, `make serve`, `make test`, `make grafico` e `make scan PASTA=/caminho/do/projeto`.

## O que ele lê

Arquivos `.ts`, `.tsx`, `.js`, `.jsx`, `.mjs`, `.cjs`, `.py`, `.go`, `.rs`, `.java`, `.cs`, `.php`, `.rb`, `.kt`, `.kts`, `.swift` e `.scala`. Reconhece declarações nomeadas: `function nome(...)`, arrow functions atribuídas (`const nome = (...) => ...`), métodos de classe, `def` (Python/Ruby/Scala), `func` (Go/Swift, com receptor), `fn` (Rust) e `fun` (Kotlin). Pastas `node_modules`, `dist`, `.git`, `vendor`, `target` e afins ficam fora; arquivos acima de 512 KB também. Antes de medir, comentários e strings são apagados preservando as linhas — um `if` dentro de uma string ou de um comentário **não** conta como decisão.

Na bancada web há ainda a **lâmina de amostra**: cole um trecho de código, escolha o nome do arquivo (que define a linguagem) e passe pelo prisma sem sair da página. O trecho vai só até o servidor local, não é gravado nem executado.

## A pontuação, sem caixa-preta

```
pontuação = 3·max(0, ciclomática − 5)
          + 5·max(0, aninhamento − 2)
          + max(0, linhas − 30) / 5
          + 2·max(0, parâmetros − 3)
          + 0,5·max(0, retornos − 4)
```

Faixas: **urgente** ≥ 25 · **refatorar** ≥ 12 · **observar** ≥ 5 · **tranquila** < 5. A **nitidez do feixe** resume a amostra: `100 − 4 × pontuação média`, com mínimo 0. Limiares de alerta: ciclomática > 10, aninhamento > 3, linhas > 50, parâmetros > 4 — cada função acima de um limiar ganha uma sugestão concreta (tabela de decisão, guard clauses, dividir em etapas, objeto de opções), e cada número vem com a evidência que o gerou.

## O exemplo embutido, com números reais

A pasta `exemplo/` traz uma lojinha em três linguagens (`src/pedidos.ts`, `src/relatorio.py`, `src/precos.go`) com funções de propósito em vários tamanhos: uma tranquila, algumas médias e duas que espalham o feixe. Saída real de `./bin/ara435 demo` (trecho):

```text
🔺 ARA 435 — Prisma · exemplo embutido
3 arquivo(s) lidos · 8 funções · nitidez do feixe 19/100
Ciclomática média 8,3 · máx. 26 · aninhamento máx. 6 · maior função 66 linhas · mais parâmetros 6
Acima dos limiares: ciclomática>10 2 · aninhamento>3 2 · linhas>50 1 · parâmetros>4 2

Ranking de refatoração (largura do feixe = pontuação):
 1. 🔴 processarPedido (src/pedidos.ts:31–96) ████████████████████████████ 91,2 pts · urgente
    ciclo 26 · aninh. 5 · 66 linhas · 6 param. · 1 ret.
    · ciclomática 26 = 1 + 25 decisões (if×13, laço×2, case×3, lógico×6, ternário×1)
    · aninhamento máximo 5 (linha 47)
    · 66 linhas (31–96), 66 de código
    · 6 parâmetro(s): itens, clienteVip, cupom, regiao, pagamento, tentativas
    · 1 return(s)
    → extrair condições para funções nomeadas ou trocar a cadeia de ifs por tabela de decisão
    → achatar com guard clauses (retorno antecipado) antes de aninhar mais um nível
    → dividir em etapas nomeadas: validar, transformar, persistir
    → agrupar parâmetros num objeto de opções com nome próprio
 2. 🔴 gerar_relatorio (src/relatorio.py:8–28) █████████████████ 54 pts · urgente
    ciclo 15 · aninh. 6 · 21 linhas · 5 param. · 1 ret.
    · ciclomática 15 = 1 + 14 decisões (if×8, laço×2, lógico×4)
    · aninhamento máximo 6 (linha 18)
 3. 🟠 AplicarDesconto (src/precos.go:12–36) ████ 14 pts · refatorar
    ciclo 9 · aninh. 2 · 25 linhas · 4 param. · 2 ret.
```

E na outra ponta do espectro, `formatarPreco` sai com ciclomática 1, aninhamento 0 e 0 pontos: feixe branco e fino.

<div align="center">
  <img src="assets/grafico.svg" alt="Gráfico do espectro de refatoração: feixes segmentados por cor para as oito funções do exemplo, de processarPedido com 91,2 pontos até formatarPreco com 0, sobre a régua da bancada" width="820" />
</div>

O `assets/grafico.svg` acima é gerado pelo próprio código (`./bin/ara435 grafico`) a partir do exemplo embutido e confere **byte a byte** — o CI regenera e falha se houver diferença.

## API local

O servidor escuta **somente em `127.0.0.1:4350`** e responde JSON com 200/400/404/405:

| Rota | Método | O que faz |
| :--- | :--- | :--- |
| `/` | GET | A bancada de óptica (exemplo embutido ou pasta do `serve`) |
| `/api/demo` | GET | Análise do exemplo embutido em JSON |
| `/api/scan?pasta=/caminho` | GET | Analisa uma pasta local |
| `/api/scan` | POST | Idem, com corpo `{"pasta": "/caminho"}` |
| `/api/analisar` | POST | Analisa um trecho: `{"codigo": "...", "arquivo": "amostra.ts"}` |
| `/api/saude` | GET | `{ "ok": true, "servico": "ara435", "porta": 4350 }` |

Rota desconhecida → 404; método errado numa rota conhecida → 405 (com cabeçalho `Allow`); pasta ausente/inexistente, JSON inválido, código vazio ou extensão não suportada → 400. O JSON traz `resumo`, `limiares` e `funcoes` já em ordem de ranking, cada uma com métricas, `decisoes` detalhadas, `partes` da pontuação, `evidencias` e `sugestoes`.

## Privacidade

- **100% local, sem rede**: nenhum dado sai da máquina; o servidor web escuta só em `127.0.0.1:4350`.
- **Nada é executado**: o código analisado é lido como texto; não há import, eval nem subprocesso dele.
- **Nada é gravado**: a lâmina de amostra analisa em memória e descarta o trecho.
- Zero dependências e zero telemetria: sem `node_modules`, sem CDN, fontes do sistema.

## Limitações honestas

É **heurística textual, não um parser AST completo** — e isso é uma escolha declarada, não um defeito escondido:

- Funções anônimas (callbacks sem nome), macros e sintaxes exóticas podem escapar da detecção.
- Objetos literais e blocos soltos contam como nível de aninhamento; tipos genéricos com `?` podem inflar os ternários.
- Decisões dentro de funções aninhadas contam também para a função externa.
- Em template literals JS/TS o texto some mas o código dentro de `${...}` continua contando (inclusive templates aninhados); já f-strings do Python são apagadas inteiras.
- A ciclomática é *aproximada*: serve para ordenar a fila de refatoração, não como métrica certificada.

Use o ranking como triagem com evidência — quem decide a refatoração continua sendo você.

## Estrutura

```text
bin/ara435            lançador (Node 22+ com type stripping, sem build)
src/core.ts           limpeza, detecção de funções, métricas, pontuação, ranking
src/grafico.ts        assets/grafico.svg determinístico, gerado pelo código
src/html.ts           a bancada de óptica (página única, sem CDN)
src/server.ts         servidor só em 127.0.0.1:4350, API JSON 200/400/404/405
src/cli.ts            demo / scan / serve / grafico / help
exemplo/src/          lojinha em TypeScript, Python e Go (exemplo determinístico)
tests/                testes do núcleo, do servidor e do gráfico byte a byte
tools/gerar_assets.py print.png e demo.gif (820×460) desenhados com PIL
assets/               logo.svg, grafico.svg, print.png, demo.gif
```

## Testes

```bash
node --experimental-strip-types --test "tests/*.test.ts"
# ou: make test
```

Os testes cobrem as métricas (decisões, strings/comentários ignorados, aninhamento e sua linha, arrow functions, métodos, Python com `self`, Go com receptor e `case`, parâmetros com padrão/desestruturação), o ranking, o scan ignorando `node_modules`, os valores-âncora do exemplo embutido, a API (200/400/404/405, HEAD) e o gráfico byte a byte. O CI (`.github/workflows/ci.yml`, Ubuntu 24.04 + Node 22) roda os testes, a demo e a conferência do gráfico a cada push.

## Licença

MIT © 2026 allyxzs. Veja [LICENSE](LICENSE).
