"use strict";

const { MoleculerClientError } = require("moleculer").Errors;

/**
 *  SERVIÇO: products  (Catálogo de Produtos)
 *
 * Responsabilidades:
 *   - Listar produtos                      (action: list)
 *   - Buscar um produto pelo id            (action: get)
 *   - Dar baixa no estoque ao vender       (action: decreaseStock)
 *   - Uma ação "instável" de propósito     (action: unstable)  <-- DEMO RESILIÊNCIA
 *
 * "Banco de dados": uma lista em memória (Array).
 */

module.exports = {
	name: "products",

	// "settings" guarda configurações do serviço.
	settings: {},

	/**
	 * created() roda quando o serviço é instanciado.
	 * Aqui populamos o "banco" em memória com alguns produtos.
	 */
	created() {
		this.db = [
			{ id: 1, name: "Teclado Mecânico", price: 350.0, stock: 10 },
			{ id: 2, name: "Mouse Gamer", price: 180.0, stock: 25 },
			{ id: 3, name: "Monitor 27\"", price: 1450.0, stock: 5 },
			{ id: 4, name: "Headset", price: 290.0, stock: 0 } // sem estoque de propósito
		];
		// contador usado só para a demonstração do circuit breaker
		this._unstableCalls = 0;
	},

	actions: {
		/**
		 * Lista todos os produtos.
		 * Mapeado no gateway como:  GET /api/products
		 */
		list: {
			handler() {
				this.logger.info("Listando todos os produtos");
				return this.db;
			}
		},

		/**
		 * Busca um produto pelo id.
		 * Mapeado no gateway como:  GET /api/products/:id
		 *
		 * "params" ativa a VALIDAÇÃO automática do Moleculer: se o cliente
		 * não mandar um número, a requisição é rejeitada antes do handler.
		 */
		get: {
			params: {
				id: { type: "number", convert: true, positive: true, integer: true }
			},
			handler(ctx) {
				const product = this.db.find(p => p.id === ctx.params.id);
				if (!product) {
					// Erro 404 propagado corretamente até o gateway.
					throw new MoleculerClientError(
						`Produto ${ctx.params.id} não encontrado`,
						404,
						"PRODUCT_NOT_FOUND",
						{ id: ctx.params.id }
					);
				}
				this.logger.info(`Produto ${ctx.params.id} consultado`);
				return product;
			}
		},

		/**
		 * Dá baixa no estoque. Chamado pelo serviço "orders" (pedidos)
		 * durante a criação de um pedido — exemplo de COMUNICAÇÃO SÍNCRONA
		 * entre serviços.
		 */
		decreaseStock: {
			params: {
				id: { type: "number", convert: true, positive: true, integer: true },
				quantity: { type: "number", convert: true, positive: true, integer: true }
			},
			handler(ctx) {
				const { id, quantity } = ctx.params;
				const product = this.db.find(p => p.id === id);

				if (!product) {
					throw new MoleculerClientError(
						`Produto ${id} não encontrado`, 404, "PRODUCT_NOT_FOUND", { id }
					);
				}
				if (product.stock < quantity) {
					throw new MoleculerClientError(
						`Estoque insuficiente para "${product.name}" (disponível: ${product.stock}, pedido: ${quantity})`,
						422,
						"INSUFFICIENT_STOCK",
						{ id, available: product.stock, requested: quantity }
					);
				}

				product.stock -= quantity;
				this.logger.info(`Baixa de estoque: produto ${id} -${quantity} (restam ${product.stock})`);
				return product;
			}
		},

		/**
		 *  AÇÃO INSTÁVEL — usada SÓ para demonstrar resiliência ao vivo.
		 * 
		 *  Falha de propósito em ~60% das chamadas, lançando um erro marcado
		 *  como "retryable". Com isso conseguimos mostrar, sem derrubar nenhum
		 *  container:
		 *
		 *   RETRY: uma chamada via gateway costuma SUCEDER mesmo falhando
		 *      nas primeiras tentativas, porque o broker repete sozinho.
		 *
		 *   CIRCUIT BREAKER: se você chamar muitas vezes em sequência, a
		 *      taxa de falha passa do limite, o disjuntor ABRE e as próximas
		 *      chamadas falham instantaneamente com erro de "circuit open".
		 *
		 *  Mapeado no gateway como:  GET /api/products/unstable
		 */
		unstable: {
			// Configuração POR AÇÃO (sobrescreve a global):
			//  - retry LIGADO: o broker repete a chamada automaticamente.
			//  - circuit breaker DESLIGADO aqui: assim a demo de RETRY fica
			//    limpa (sempre 200 após repetir, ou 503 se esgotar). O circuit
			//    breaker é demonstrado à parte, derrubando o serviço de produtos.
			retryPolicy: { enabled: true, retries: 4 },
			circuitBreaker: { enabled: false },
			handler() {
				this._unstableCalls++;
				const willFail = Math.random() < 0.5;

				if (willFail) {
					this.logger.warn(`[unstable] Falha simulada (chamada #${this._unstableCalls})`);
					const err = new MoleculerClientError(
						"Falha temporária simulada no serviço de produtos",
						503,
						"SIMULATED_FAILURE"
					);
					err.retryable = true; // <- faz o RETRY POLICY agir sobre este erro
					throw err;
				}

				this.logger.info(`[unstable] Sucesso (chamada #${this._unstableCalls})`);
				return {
					ok: true,
					message: "Resposta estável obtida com sucesso",
					totalCalls: this._unstableCalls
				};
			}
		}
	}
};
