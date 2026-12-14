#!/usr/bin/env python3
"""Gera assets/print.png e assets/demo.gif (820x460) do ARA 435 — Prisma.

Desenha a bancada de óptica com PIL: fonte de luz, prisma triangular,
espectro no anteparo, régua de centímetros e os feixes das funções do
exemplo embutido (valores reais da demo). Sem rede, sem fontes externas.
Uso: python3 tools/gerar_assets.py
"""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

RAIZ = Path(__file__).resolve().parent.parent
LARGURA, ALTURA = 820, 460

FUNDO = (7, 9, 13)
BANCADA = (16, 21, 29)
BORDA = (42, 54, 70)
TEXTO = (244, 241, 230)
SUAVE = (174, 189, 203)
FRACO = (126, 144, 164)
ETIQUETA = (242, 234, 210)
ETIQUETA_TEXTO = (44, 38, 32)
CORES = {
    "ciclomatica": (255, 90, 78),
    "aninhamento": (255, 159, 67),
    "linhas": (255, 209, 102),
    "parametros": (61, 220, 132),
    "retornos": (76, 201, 240),
}
ROTULOS = ["ciclomática", "aninhamento", "linhas", "parâmetros", "retornos"]

# Valores reais de `./bin/ara435 demo` (partes da pontuação por métrica).
FUNCOES = [
    ("processarPedido", 91.2, [63.0, 15.0, 7.2, 6.0, 0.0], "ciclo 26 · aninh. 5 · 66 linhas"),
    ("gerar_relatorio", 54.0, [30.0, 20.0, 0.0, 4.0, 0.0], "ciclo 15 · aninh. 6 · 21 linhas"),
    ("AplicarDesconto", 14.0, [12.0, 0.0, 0.0, 2.0, 0.0], "ciclo 9 · aninh. 2 · 25 linhas"),
]

FONTES = "/usr/share/fonts/truetype/dejavu"


def fonte(nome: str, tamanho: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(f"{FONTES}/{nome}", tamanho)


def limitar(v: float) -> float:
    return max(0.0, min(1.0, v))


def desenhar(t: float) -> Image.Image:
    """t em [0, 1]: feixe branco entra, espectro abre, feixes crescem."""
    img = Image.new("RGB", (LARGURA, ALTURA), FUNDO)
    d = ImageDraw.Draw(img, "RGBA")
    for y in range(ALTURA):
        clareza = int(26 * max(0.0, 1 - y / 340))
        d.line([(0, y), (LARGURA, y)], fill=(7 + clareza // 2, 9 + clareza * 2 // 3, 13 + clareza))

    titulo = fonte("DejaVuSerif-Bold.ttf", 31)
    slogan = fonte("DejaVuSerif.ttf", 16)
    mono = fonte("DejaVuSansMono.ttf", 12)
    mono_menor = fonte("DejaVuSansMono.ttf", 11)
    mono_negrito = fonte("DejaVuSansMono-Bold.ttf", 13)

    d.text((36, 26), "ARA 435 — Prisma", font=titulo, fill=TEXTO)
    d.text((37, 66), "A função, decomposta em cores.", font=slogan, fill=SUAVE)
    # Fita de laboratório.
    d.rectangle([566, 30, 784, 58], fill=ETIQUETA)
    d.text((578, 37), "amostra: exemplo · local", font=mono, fill=ETIQUETA_TEXTO)
    d.text((566, 66), "nitidez 19/100 · 8 funções", font=mono, fill=FRACO)

    # Bancada.
    d.rectangle([24, 96, 796, 330], fill=BANCADA, outline=BORDA, width=1)
    for x in (38, 782):
        d.ellipse([x - 5, 104, x + 5, 114], fill=(91, 107, 125))

    # Fonte de luz.
    d.rectangle([48, 176, 122, 238], fill=(35, 47, 63), outline=(70, 88, 110), width=2)
    d.ellipse([112, 194, 140, 222], fill=(255, 243, 196), outline=(201, 169, 78), width=2)
    d.rectangle([72, 238, 98, 262], fill=BORDA)
    d.text((56, 270), "fonte", font=mono_menor, fill=SUAVE)
    d.text((44, 285), "sua função", font=mono_menor, fill=FRACO)

    # Feixe branco até o prisma.
    avanco_branco = limitar(t / 0.3)
    x_fim = 140 + (294 - 140) * avanco_branco
    d.polygon([(140, 202), (x_fim, 202), (x_fim, 216), (140, 214)], fill=(255, 255, 255, 235))

    # Prisma triangular de vidro.
    d.polygon([(330, 118), (252, 282), (408, 282)], fill=(159, 216, 234, 52),
              outline=(234, 252, 255), width=2)
    d.line([(330, 118), (316, 282)], fill=(255, 255, 255, 80), width=1)
    d.rectangle([306, 282, 354, 294], fill=BORDA)
    d.text((288, 302), "prisma ARA 435", font=mono_menor, fill=SUAVE)

    # Espectro até o anteparo.
    avanco_espectro = limitar((t - 0.28) / 0.34)
    cores = list(CORES.values())
    for i, (cor, rotulo) in enumerate(zip(cores, ROTULOS)):
        y_alvo = 128 + i * 34
        x_alvo = 140 + (640 - 140) * avanco_espectro if False else 372 + (640 - 372) * avanco_espectro
        y_fim = 206 + (y_alvo - 206) * avanco_espectro
        alfa = int(190 * avanco_espectro)
        d.polygon([(372, 204 + i * 6), (x_alvo, y_fim), (x_alvo, y_fim + 20),
                   (372, 210 + i * 6)], fill=cor + (alfa,))
        if avanco_espectro > 0.85:
            d.text((652, y_alvo + 3), rotulo, font=mono_menor, fill=SUAVE)
    d.rectangle([640, 112, 647, 302], fill=(232, 226, 207))
    d.text((612, 308), "anteparo", font=mono_menor, fill=FRACO)

    # Feixes das funções (largura = pontuação, segmentos = métricas).
    d.text((36, 342), "ranking de refatoração", font=mono_negrito, fill=TEXTO)
    maximo = FUNCOES[0][1]
    for i, (nome, pontos, partes, leitura) in enumerate(FUNCOES):
        y = 366 + i * 26
        crescimento = limitar((t - 0.55 - i * 0.1) / 0.3)
        # Etiqueta da amostra.
        d.rectangle([36, y, 206, y + 19], fill=ETIQUETA)
        d.ellipse([43, y + 6, 50, y + 13], fill=FUNDO)
        d.text((56, y + 3), nome, font=mono_menor, fill=ETIQUETA_TEXTO)
        # Trilho e feixe segmentado.
        d.rectangle([218, y + 1, 618, y + 18], fill=(10, 15, 22), outline=(34, 48, 68))
        largura = (pontos / maximo) * 400 * crescimento
        x = 218.0
        for valor, cor in zip(partes, cores):
            if valor <= 0:
                continue
            w = largura * valor / pontos
            d.rectangle([x, y + 1, x + w, y + 18], fill=cor)
            x += w
        if crescimento > 0.6:
            d.text((628, y + 3), f"{str(pontos).replace('.', ',')} pts", font=mono, fill=TEXTO)
            d.text((700, y + 3), leitura.split(" · ")[0], font=mono_menor, fill=FRACO)

    # Régua da bancada.
    d.line([(30, 448), (790, 448)], fill=(58, 74, 94), width=2)
    for cm in range(41):
        x = 30 + cm * 19
        altura = 9 if cm % 5 == 0 else 5
        d.line([(x, 448), (x, 448 - altura)], fill=(109, 129, 153), width=1)
    return img


def main() -> None:
    assets = RAIZ / "assets"
    assets.mkdir(exist_ok=True)
    desenhar(1.0).save(assets / "print.png")
    quadros = [desenhar(i / 19) for i in range(20)]
    quadros += [desenhar(1.0)] * 6
    quadros[0].save(
        assets / "demo.gif",
        save_all=True,
        append_images=quadros[1:],
        duration=95,
        loop=0,
        optimize=True,
    )
    print("assets/print.png e assets/demo.gif gerados (820x460)")


if __name__ == "__main__":
    main()
