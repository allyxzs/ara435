.PHONY: demo scan serve grafico test assets

demo:
	./bin/ara435 demo

scan:
	./bin/ara435 scan $(PASTA)

serve:
	./bin/ara435 serve

grafico:
	./bin/ara435 grafico

test:
	node --experimental-strip-types --test "tests/*.test.ts"

assets:
	python3 tools/gerar_assets.py
