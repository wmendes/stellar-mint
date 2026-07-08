.PHONY: all install gate typecheck lint format bootstrap issue reproduce reproduce-1 reproduce-2 reproduce-3 clean

# The local gate mirrors CI: typecheck + format check.
# (The reproduce:* scripts hit live testnet and are run on-demand, not in the gate — see docs/decisions.md D9.)
all: gate

install:
	npm install

gate: typecheck lint

typecheck:
	npm run typecheck

lint:
	npm run lint

format:
	npm run format

# Create + friendbot-fund the issuer / distributor / user accounts and write the keystore.
bootstrap:
	npm run bootstrap

# Issue + distribute the asset from asset.config.ts (flags -> trustlines -> distribution -> pool).
issue:
	npm run issue

# The per-class "reproduce this" acceptance checks (live testnet).
reproduce: reproduce-1 reproduce-2 reproduce-3
reproduce-1:
	npm run reproduce:class-1
reproduce-2:
	npm run reproduce:class-2
reproduce-3:
	npm run reproduce:class-3

clean:
	rm -rf node_modules dist frontend/node_modules frontend/dist
