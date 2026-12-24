# Herald of Might and Magic: avvio in locale, test e strumenti.
# Uso: make <comando>   (make o make help elenca i comandi)

.DEFAULT_GOAL := help
.PHONY: help start build preview test balance clean

help: ## Elenca i comandi disponibili
	@awk 'BEGIN {FS = ":.*## "} /^[a-zA-Z_-]+:.*## / {printf "  %-10s %s\n", $$1, $$2}' $(MAKEFILE_LIST)

node_modules: package-lock.json
	npm ci
	@touch node_modules

start: node_modules ## Avvia il gioco in locale e lo apre nel browser
	npm run dev -- --open

build: node_modules ## Controlla i tipi e costruisce il sito in dist/
	npm run build

preview: build ## Costruisce il sito e lo mostra com'è una volta pubblicato
	npm run preview -- --open

test: node_modules ## Costruisce il sito ed esegue tutti i test (serve Chrome)
	npm test

balance: ## Simula il bilanciamento (es. make balance ARGS=200)
	node tools/balance.mjs $(ARGS)

clean: ## Rimuove i file temporanei di Python e macOS
	@find . -name '__pycache__' -type d -prune -exec rm -rf {} +
	@find . -name '.DS_Store' -delete
