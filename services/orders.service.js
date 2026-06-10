"use strict";

const { MoleculerClientError } = require("moleculer").Errors;

/**
 *  SERVIÇO: orders  (Pedidos)
 *
 * Os dois estilos de comunicação entre microsserviços:
 *
 *   1) SÍNCRONA (request/response) -> ctx.call("products.get", ...)
 *      "Espero a resposta do serviço de produtos para continuar."
 *
 *   2) ASSÍNCRONA por EVENTOS (pub/sub) -> ctx.emit("order.created", ...)
 *      "Apenas anuncio que um pedido foi criado; quem se interessar reage.
 *       Não espero, não sei e não me importo quem está escutando."
 *
 * O serviço "notifications" escuta o evento "order.created" e reage a ele.
 */

module.exports = {
	name: "orders",

	created() {
		this.orders = [];   // "banco" de pedidos em memória
		this.nextId = 1;
	},

	actions: {
		/**
		 * Cria um pedido.
		 * Mapeado no gateway como:  POST /api/orders
		 * Corpo esperado (JSON):    { "productId": 1, "quantity": 2 }
		 */
		create: {
			params: {
				productId: { type: "number", convert: true, positive: true, integer: true },
				quantity: { type: "number", convert: true, positive: true, integer: true }
			},
			async handler(ctx) {
				const { productId, quantity } = ctx.params;

				// OMUNICAÇÃO SÍNCRONA: pergunta ao serviço "products"
				// se o produto existe. O broker descobre SOZINHO em qual nó
				// o serviço "products" está rodando (Service Discovery).
				const product = await ctx.call("products.get", { id: productId });

				// Outra chamada síncrona: dá baixa no estoque. Se faltar
				// estoque, o serviço de produtos lança erro e o pedido não é
				// criado (o erro sobe até o gateway e vira HTTP 422).
				await ctx.call("products.decreaseStock", { id: productId, quantity });

				// Cria o pedido localmente.
				const order = {
					id: this.nextId++,
					productId,
					productName: product.name,
					quantity,
					unitPrice: product.price,
					total: Number((product.price * quantity).toFixed(2)),
					status: "CONFIRMADO",
					createdAt: new Date().toISOString()
				};
				this.orders.push(order);
				this.logger.info(`Pedido #${order.id} criado (${product.name} x${quantity})`);

				// COMUNICAÇÃO POR EVENTO: anuncia que o pedido foi criado.
				// "emit" entrega o evento a UM assinante de cada grupo. Não
				// bloqueia o fluxo: respondemos ao cliente sem esperar o
				// processamento do evento.
				ctx.emit("order.created", order);

				return order;
			}
		},

		/**
		 * Lista todos os pedidos.
		 * Mapeado no gateway como:  GET /api/orders
		 */
		list: {
			handler() {
				return this.orders;
			}
		},

		/**
		 * Busca um pedido pelo id.
		 * Mapeado no gateway como:  GET /api/orders/:id
		 */
		get: {
			params: {
				id: { type: "number", convert: true, positive: true, integer: true }
			},
			handler(ctx) {
				const order = this.orders.find(o => o.id === ctx.params.id);
				if (!order) {
					throw new MoleculerClientError(
						`Pedido ${ctx.params.id} não encontrado`, 404, "ORDER_NOT_FOUND", { id: ctx.params.id }
					);
				}
				return order;
			}
		}
	}
};
