# Herald of Might and Magic: avvio in locale, test e strumenti.
# Uso: make <comando>   (make o make help elenca i comandi)

PORT ?= 8000
BASE := http://localhost:$(PORT)
PIDFILE := /tmp/herald-http-$(PORT).pid

.DEFAULT_GOAL := help
.PHONY: help serve start stop editor plancia campioni test golden balance clean

help: ## Elenca i comandi disponibili
	@awk 'BEGIN {FS = ":.*## "} /^[a-zA-Z_-]+:.*## / {printf "  %-10s %s\n", $$1, $$2}' $(MAKEFILE_LIST)

serve: ## Avvia il server locale in primo piano (PORT=8000)
	@echo "Server su $(BASE) — Ctrl+C per fermarlo"
	@python3 -m http.server $(PORT)

start: ## Avvia il server in secondo piano e apre l'editor
	@python3 -m http.server $(PORT) >/dev/null 2>&1 & echo $$! > $(PIDFILE)
	@sleep 1
	@open "$(BASE)/mock/creazione-scudo.html"
	@echo "Server su $(BASE) (PID $$(cat $(PIDFILE))). Per fermarlo: make stop"

stop: ## Ferma il server avviato con make start
	@[ -f $(PIDFILE) ] && kill $$(cat $(PIDFILE)) 2>/dev/null; rm -f $(PIDFILE)
	@echo "Server fermato"

editor: ## Apre l'editor dello scudo nel browser (serve avviato)
	@open "$(BASE)/mock/creazione-scudo.html"

plancia: ## Apre la plancia di gioco nel browser (serve avviato)
	@open "$(BASE)/mock/plancia.html"

campioni: ## Apre il prototipo Campioni nel browser (serve avviato)
	@open "$(BASE)/mock/campioni.html"

test: ## Esegue tutti i test (Node 22+ e Chrome)
	node --test --test-timeout=300000 tests/*.test.mjs

golden: ## Rigenera le partite di riferimento (controllare il diff dopo)
	UPDATE_GOLDEN=1 node --test --test-timeout=300000 tests/plancia.test.mjs

balance: ## Simula il bilanciamento (es. make balance ARGS="creature 200")
	node tools/balance.mjs $(ARGS)

clean: ## Rimuove i file temporanei di Python e macOS
	@find . -name '__pycache__' -type d -prune -exec rm -rf {} +
	@find . -name '.DS_Store' -delete
