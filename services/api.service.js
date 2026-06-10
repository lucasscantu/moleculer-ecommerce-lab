"use strict";

const ApiGateway = require("moleculer-web");

/**
 *  SERVIÇO: api  (API Gateway)
 *
 * Padrão arquitetural: API GATEWAY — o ÚNICO ponto de entrada para o mundo
 * externo (navegador, Postman, curl). Os outros serviços (products, orders,
 * notifications) ficam "escondidos" na rede interna e só conversam entre si
 * via Moleculer; ninguém de fora fala direto com eles.
 *
 * O gateway traduz:   HTTP (REST)  <-->  chamadas de ações Moleculer
 *
 *   GET  /api/products            -> products.list
 *   GET  /api/products/unstable   -> products.unstable     (demo resiliência)
 *   GET  /api/products/:id        -> products.get
 *   POST /api/orders              -> orders.create
 *   GET  /api/orders              -> orders.list
 *   GET  /api/orders/:id          -> orders.get
 *   GET  /api/notifications       -> notifications.list
 *
 */

module.exports = {
	name: "api",
	mixins: [ApiGateway],

	settings: {
		// Porta HTTP do gateway (configurável por variável de ambiente).
		port: process.env.PORT || 3000,

		// Aceita conexões de qualquer interface (necessário dentro do Docker).
		ip: "0.0.0.0",

		routes: [
			{
				path: "/api",

				// CORS liberado para facilitar testes no navegador.
				cors: {
					origin: "*",
					methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"]
				},

				// O corpo das requisições POST chega como JSON.
				bodyParsers: {
					json: true,
					urlencoded: { extended: true }
				},

				// "aliases" mapeia rota HTTP -> ação Moleculer.
				// A ordem importa: "products/unstable" precisa vir ANTES de
				// "products/:id", senão "unstable" seria capturado como :id.
				aliases: {
					"GET products": "products.list",
					"GET products/unstable": "products.unstable",
					"GET products/:id": "products.get",

					"POST orders": "orders.create",
					"GET orders": "orders.list",
					"GET orders/:id": "orders.get",

					"GET notifications": "notifications.list"
				},

				// Não exige autenticação.
				authentication: false,
				authorization: false,

				// Só permite chamar ações que estejam mapeadas acima
				mappingPolicy: "restrict",

				// Loga o corpo das requisições no terminal.
				logging: true
			}
		],

		// Página de "saúde" simples na raiz, para confirmar que o gateway subiu.
		assets: { folder: "public" }
	},

	methods: {},

	/**
	 * Rota raiz amigável: GET /  -> mostra que a API está no ar.
	 */
	started() {
		this.logger.info("API Gateway no ar");
		this.logger.info(`Acesse:  http://localhost:${this.settings.port}/api/products`);
	}
};
