package precos

// Preços da lojinha — exemplo embutido do ARA 435.

func Arredondar(valor float64) float64 {
	if valor < 0 {
		return 0
	}
	return float64(int(valor*100+0.5)) / 100
}

func AplicarDesconto(total float64, faixa string, vip bool, cupons int) float64 {
	desconto := 0.0
	switch faixa {
	case "ouro":
		desconto = total * 0.15
	case "prata":
		desconto = total * 0.10
	case "bronze":
		desconto = total * 0.05
	default:
		desconto = 0
	}
	if vip && total > 300 {
		desconto += 20
	}
	for i := 0; i < cupons; i++ {
		if desconto < total*0.4 {
			desconto += 5
		}
	}
	if desconto > total {
		return 0
	}
	return total - desconto
}
