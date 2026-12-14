# Relatório de vendas da lojinha — exemplo embutido do ARA 435.


def resumir(valores):
    return sum(valores) / len(valores) if valores else 0


def gerar_relatorio(vendas, ano, mes, regiao, detalhado):
    linhas = []
    total = 0
    for venda in vendas:
        if venda["ano"] == ano and venda["mes"] == mes:
            if regiao == "todas" or venda["regiao"] == regiao:
                total += venda["valor"]
                if detalhado:
                    for item in venda["itens"]:
                        if item["valor"] > 0 and item["quantidade"] > 0:
                            linhas.append(item["nome"])
                        elif item["valor"] == 0:
                            linhas.append("brinde")
                elif venda["valor"] > 1000:
                    linhas.append("venda grande")
        elif venda["ano"] < ano:
            continue
    cabecalho = f"{ano}-{mes:02d} {regiao}"
    if total > 10000 and detalhado:
        cabecalho += " (mês forte)"
    return cabecalho, total, linhas
