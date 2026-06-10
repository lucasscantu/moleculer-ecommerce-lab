"use strict";

/**
 *  SERVIÇO: notifications  (Notificações)
 *
 * Este serviço NÃO é chamado diretamente por ninguém. Ele apenas ESCUTA o
 * evento "order.created" emitido pelo serviço de pedidos e reage a ele.
 * Este é o coração da COMUNICAÇÃO ORIENTADA A EVENTOS (pub/sub):
 *
 *   - O serviço de pedidos (publisher) não sabe que este serviço existe.
 *
 * Guardamos as notificações numa lista em memória só para conseguirmos
 * VERIFICAR, via API (GET /api/notifications), que o evento chegou.
 */

module.exports = {
	name: "notifications",

	created() {
		this.sent = []; // histórico de notificações "enviadas"
	},

	/**
	 * "events" registra os event listeners. A chave é o nome do evento.
	 * Quando QUALQUER serviço da rede emite "order.created", este handler
	 * é disparado automaticamente — sem acoplamento direto entre serviços.
	 */
	events: {
		"order.created": {
			handler(ctx) {
				const order = ctx.params;

				const notification = {
					id: this.sent.length + 1,
					orderId: order.id,
					message: `Seu pedido #${order.id} de "${order.productName}" ` +
						`(x${order.quantity}) no valor de R$ ${order.total} foi confirmado`,
					channel: "email",
					sentAt: new Date().toISOString()
				};
				this.sent.push(notification);

				// Em produção, aqui chamaríamos um provedor de e-mail/SMS/push.
				this.logger.info(`NOTIFICAÇÃO ENVIADA -> ${notification.message}`);
			}
		}
	},

	actions: {
		/**
		 * Lista as notificações já "enviadas". Serve para comprovar, durante
		 * a demonstração, que o evento foi recebido e processado.
		 * Mapeado no gateway como:  GET /api/notifications
		 */
		list: {
			handler() {
				return this.sent;
			}
		}
	}
};
