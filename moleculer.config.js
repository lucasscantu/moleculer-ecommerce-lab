"use strict";

/**
 * moleculer.config.js  —  Configuração central do "broker" Moleculer
 *
 * O BROKER é o coração do Moleculer. Cada processo Node.js que sobe (cada
 * serviço, em containers separados) cria UM broker. Os brokers se enxergam
 * pela rede através de um "transporter" (aqui usamos o NATS) e, a partir daí,
 * descobrem automaticamente quais serviços existem (Service Discovery).
 *
 * Este único arquivo é carregado por TODOS os serviços. O que muda de um
 * serviço para outro são apenas as variáveis de ambiente (NODEID e SERVICES).
 */

module.exports = {
	// nodeID: identificador ÚNICO de cada nó (processo) na rede.
	// Em Docker, cada container passa um NODEID diferente por variável de
	// ambiente. Se não vier nada, o Moleculer gera um automaticamente.
	nodeID: process.env.NODEID || null,

	// TRANSPORTER  —  o "cabo de rede" entre os serviços.
	// Por padrão usamos NATS (um servidor de mensagens leve e rápido).
	//   - No Docker Compose:   TRANSPORTER=nats://nats:4222
	//   - Rodando NATS local:  TRANSPORTER=nats://localhost:4222
	//   - Sem servidor algum:  TRANSPORTER=TCP  (descoberta via UDP, embutida)
	// É o transporter que torna o Service Discovery automático possível.
	transporter: process.env.TRANSPORTER || "nats://localhost:4222",

	// LOGGER  —  mostra no terminal tudo o que acontece (chamadas, eventos,
	// nós entrando/saindo da rede). Ótimo para a demonstração ao vivo.
	logger: {
		type: "Console",
		options: {
			colors: true,
			moduleColors: true,
			formatter: "short",
			level: process.env.LOGLEVEL || "info"
		}
	},

	// SERIALIZER  —  como os dados viajam pela rede entre os serviços.
	// "JSON" é legível e simples (ótimo para aprender). Moleculer também
	// suporta MessagePack, Protobuf, Avro, etc. para mais desempenho.
	serializer: "JSON",

	// requestTimeout  —  tempo máximo (ms) que um serviço espera a resposta
	// de outro antes de considerar a chamada como falha.
	requestTimeout: 10 * 1000,

	// RETRY POLICY  —  mecanismo de resiliência nº 1.
	// Se uma chamada entre serviços falhar (ex.: erro de rede ou erro
	// "retryable"), o Moleculer tenta de novo automaticamente, com um
	// atraso que cresce a cada tentativa (backoff exponencial).
	retryPolicy: {
		enabled: true,
		retries: 3,          // até 3 novas tentativas
		delay: 200,          // primeiro atraso: 200ms
		maxDelay: 2000,      // atraso máximo: 2s
		factor: 2,           // dobra o atraso a cada tentativa (200 -> 400 -> 800...)
		check: err => err && !!err.retryable // só repete erros marcados como "retryable"
	},

	// CIRCUIT BREAKER  —  mecanismo de resiliência nº 2.
	// Protege o sistema contra "falhas em cascata". Se um serviço começa a
	// falhar muito, o "disjuntor" ABRE e as próximas chamadas falham na hora
	// (sem nem tentar a rede), dando tempo para o serviço se recuperar.
	// Estados: closed (normal) -> open (bloqueado) -> half-open (testando).
	circuitBreaker: {
		enabled: true,
		threshold: 0.5,        // abre se 50% das chamadas falharem...
		minRequestCount: 5,    // ...considerando no mínimo 5 chamadas na janela
		windowTime: 30,        // janela de medição: 30 segundos
		halfOpenTime: 8 * 1000 // após 8s, deixa passar 1 chamada de teste
	},

	// REGISTRY  —  responsável pelo Service Discovery e Load Balancing.
	// strategy "RoundRobin": se houver várias instâncias do mesmo serviço,
	// as chamadas são distribuídas em rodízio entre elas.
	registry: {
		strategy: "RoundRobin"
	},

	// TRACKING  —  espera as chamadas em andamento terminarem antes de
	// desligar um serviço (shutdown gracioso).
	tracking: {
		enabled: true,
		shutdownTimeout: 5000
	},

	// Métricas e tracing podem ser ligados aqui (deixados desligados para
	// manter o laboratório simples; é o gancho para o Tema 6, Observabilidade).
	metrics: false,
	tracing: false
};
