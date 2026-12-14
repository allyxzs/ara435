// Lojinha de exemplo do ARA 435 — funções de propósito em vários tamanhos,
// para o prisma separar o feixe limpo do feixe espalhado.

export interface Item {
  nome: string;
  preco: number;
  quantidade: number;
  perecivel: boolean;
}

export function formatarPreco(valor: number): string {
  return `R$ ${valor.toFixed(2)}`;
}

export const calcularFrete = (pesoKg: number, distanciaKm: number, expresso: boolean): number => {
  const base = pesoKg <= 1 ? 12 : pesoKg <= 5 ? 19 : 29;
  const longe = distanciaKm > 800 ? 15 : distanciaKm > 300 ? 7 : 0;
  return expresso ? (base + longe) * 1.8 : base + longe;
};

export function validarItem(item: Item, estoque: number): string[] {
  const erros: string[] = [];
  if (item.nome.trim() === "") erros.push("nome vazio");
  if (item.preco <= 0) erros.push("preço inválido");
  if (item.quantidade <= 0 || item.quantidade > estoque) {
    erros.push("quantidade fora do estoque");
  }
  return erros;
}

export function processarPedido(
  itens: Item[],
  clienteVip: boolean,
  cupom: string,
  regiao: string,
  pagamento: string,
  tentativas: number,
): number {
  let total = 0;
  let desconto = 0;
  for (const item of itens) {
    if (item.quantidade > 0 && item.preco > 0) {
      total += item.preco * item.quantidade;
      if (item.perecivel) {
        if (regiao === "norte" || regiao === "nordeste") {
          total += 4.5 * item.quantidade;
          if (item.quantidade > 10) {
            total += 20;
          }
        } else if (regiao === "sul") {
          total += 2 * item.quantidade;
        }
      }
      if (item.quantidade >= 5 && item.preco > 100) {
        desconto += item.preco * 0.05;
      }
    } else if (item.quantidade === 0) {
      continue;
    } else {
      throw new Error(`item inválido: ${item.nome}`);
    }
  }
  if (clienteVip && total > 500) {
    desconto += total * 0.1;
  } else if (clienteVip) {
    desconto += total * 0.05;
  }
  if (cupom === "BEMVINDO10" && total > 100) {
    desconto += 10;
  } else if (cupom === "FRETE0") {
    desconto += 19;
  } else if (cupom !== "" && cupom !== "BEMVINDO10") {
    desconto += 0;
  }
  let taxa = 0;
  switch (pagamento) {
    case "pix":
      taxa = 0;
      break;
    case "cartao":
      taxa = total * 0.029;
      break;
    case "boleto":
      taxa = 3.5;
      break;
    default:
      taxa = total * 0.05;
  }
  while (tentativas > 3) {
    taxa += 1;
    tentativas--;
    if (taxa > 100) break;
  }
  const liquido = total - desconto + taxa;
  return liquido > 0 ? liquido : 0;
}
