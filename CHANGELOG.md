# Changelog

Todas as mudanças relevantes do ARA 435 — Prisma são registradas aqui.
O formato segue [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/)
e o versionamento é o [SemVer](https://semver.org/lang/pt-BR/).

## [1.0.0] - 2026-12-14

### Adicionado

- Analisador local de complexidade de funções em TypeScript de tipos
  apagáveis (Node 22+, zero dependências, sem build e sem `node_modules`).
- Métricas por função com evidência: ciclomática aproximada (com o detalhe
  das decisões), aninhamento máximo e sua linha, linhas totais e de código,
  parâmetros com nomes e número de retornos.
- Ranking de refatoração com pontuação aberta por cor (ciclomática,
  aninhamento, linhas, parâmetros, retornos), faixas urgente/refatorar/
  observar/tranquila, sugestões concretas e nitidez do feixe da amostra.
- Detecção heurística em TypeScript/JavaScript, Python, Go, Rust, Java, C#,
  PHP, Ruby, Kotlin, Swift e Scala, com comentários e strings apagados
  antes da medição.
- CLI `bin/ara435` com `demo`, `scan <pasta> [--json]`, `serve [pasta]`,
  `grafico` e `help`.
- Bancada de óptica web só em `127.0.0.1:4350`: prisma triangular SVG com
  feixe branco e espectro de cinco cores, funções como feixes segmentados,
  régua de centímetros, etiquetas de laboratório, caderno de evidências,
  filtro por faixa e lâmina de amostra para colar um trecho.
- API JSON local com 200/400/404/405: `/api/demo`, `/api/scan` (GET e POST),
  `/api/analisar` e `/api/saude`.
- Exemplo embutido determinístico (lojinha em TypeScript, Python e Go):
  8 funções, nitidez 19/100, topo `processarPedido` com ciclomática 26 e
  91,2 pontos.
- `assets/grafico.svg` gerado pelo código e conferido byte a byte no CI,
  logo SVG e `print.png`/`demo.gif` (820×460) desenhados com PIL.
- Testes próprios do núcleo, do servidor e do gráfico; CI em
  Ubuntu 24.04 com Node 22.
