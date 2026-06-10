# Mini-laboratório: Microsserviços com Moleculer ([https://avatars.githubusercontent.com/u/25477106?s=48&v=4](https://avatars.githubusercontent.com/u/25477106?s=48&v=4))

> **Trabalho II — Serviços Web** · IFSul Campus Passo Fundo
> **Tema 5** — Arquitetura de Microsserviços Ponta-a-Ponta com Moleculer

Um **e-commerce simplificado** composto por **4 microsserviços** em Node.js, usando o framework **[Moleculer](https://moleculer.services/)**. O projeto demonstra, na prática, os principais padrões de uma arquitetura de microsserviços de verdade.

---

## O que este projeto demonstra

| Conceito exigido pelo trabalho | Onde aparece neste projeto |
|---|---|
| **3+ microsserviços** | `products`, `orders`, `notifications` + `api` (gateway) = 4 serviços |
| **API Gateway** (ponto único de entrada) | Serviço `api` (porta 3000) |
| **Service Discovery automático** | O Moleculer descobre os serviços sozinho via NATS |
| **Comunicação síncrona** (request/response) | `orders` chama `products` ao criar um pedido |
| **Comunicação por eventos** (pub/sub) | `orders` emite `order.created`; `notifications` reage |
| **Resiliência — Retry** | Endpoint `/api/products/unstable` (repete sozinho) |
| **Resiliência — Circuit Breaker** | Habilitado no broker; demo derrubando o `products` |
| **Deploy com Docker Compose** | `docker-compose.yml` sobe tudo com 1 comando |

---

## Arquitetura

```
                          ┌──────────────────────────────┐
   Navegador / curl  ───► │   API GATEWAY  (porta 3000)   │   ← único exposto
                          └───────────────┬──────────────┘
                                          │  (Moleculer)
                  ┌───────────────────────┼───────────────────────┐
                  │                       │                        │
                  ▼                       ▼                        ▼
          ┌──────────────┐        ┌──────────────┐        ┌────────────────────┐
          │   PRODUCTS   │◄───────│    ORDERS    │───────►│   NOTIFICATIONS    │
          │  (catálogo)  │ síncro │  (pedidos)   │ evento │  (escuta eventos)  │
          └──────────────┘  call  └──────────────┘  emit  └────────────────────┘
                  │                       │                        │
                  └───────────────────────┼────────────────────────┘
                                          ▼
                              ┌────────────────────────┐
                              │   NATS  (transporter)   │  ← "cabo de rede"
                              └────────────────────────┘
```

Cada caixa é um **container Docker separado** (um processo Node.js independente). Eles se enxergam e trocam mensagens através do **NATS**.

---

## Início rápido (caminho recomendado: Docker)

> Pré-requisito: ter o **Docker Desktop** instalado e aberto.

**1.** Abra um terminal na pasta do projeto e rode:

```bash
docker compose up --build
```

**2.** Aguarde aparecer a mensagem `API Gateway no ar!` nos logs.

**3.** Abra no navegador: **<http://localhost:3000>**

**4.** Teste a API:

```bash
# Listar produtos
curl http://localhost:3000/api/products

# Criar um pedido
curl -X POST http://localhost:3000/api/orders \
  -H "Content-Type: application/json" \
  -d '{"productId": 1, "quantity": 2}'

# Ver as notificações geradas pelo evento
curl http://localhost:3000/api/notifications
```

**5.** Para derrubar tudo, pressione `Ctrl + C` e depois:

```bash
docker compose down
```

> No VS Code há um arquivo [`requests.http`](requests.http) com todas as requisições prontas — basta instalar a extensão **REST Client** e clicar em "Send Request".

---

## Endpoints da API

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/api/products` | Lista todos os produtos |
| `GET` | `/api/products/:id` | Busca um produto pelo id |
| `GET` | `/api/products/unstable` | **Demo de Retry** (resiliência) |
| `POST` | `/api/orders` | Cria um pedido `{ "productId": 1, "quantity": 2 }` |
| `GET` | `/api/orders` | Lista os pedidos |
| `GET` | `/api/orders/:id` | Busca um pedido pelo id |
| `GET` | `/api/notifications` | Lista notificações geradas por eventos |

---

## Estrutura do projeto

```
moleculer-ecommerce-lab/
├── docker-compose.yml        # sobe NATS + os 4 serviços
├── Dockerfile                # imagem única usada por todos os serviços
├── moleculer.config.js       # configuração do broker (transporter, resiliência...)
├── package.json              # dependências e scripts
├── requests.http             # requisições prontas (extensão REST Client)
├── public/
│   └── index.html            # página de boas-vindas (http://localhost:3000)
├── services/
│   ├── api.service.js        # API Gateway (REST -> ações Moleculer)
│   ├── products.service.js   # catálogo e estoque
│   ├── orders.service.js     # pedidos (chama products + emite eventos)
│   └── notifications.service.js  # escuta o evento order.created
```

---

## Tecnologias

- **[Node.js](https://nodejs.org/) 22** — runtime JavaScript
- **[Moleculer](https://moleculer.services/) 0.14** — framework de microsserviços
- **[moleculer-web](https://github.com/moleculerjs/moleculer-web)** — API Gateway
- **[NATS](https://nats.io/) 2.10** — transporter (mensageria entre serviços)
- **[Docker](https://www.docker.com/) + Docker Compose** — empacotamento e orquestração

---

## Referências

- Documentação oficial do Moleculer — <https://moleculer.services/docs/0.14/>
- Documentação do NATS — <https://docs.nats.io/>
- Padrões de microsserviços (Microservices.io) — <https://microservices.io/patterns/>
- *Release It!* (Michael Nygard) — origem do padrão Circuit Breaker
- Martin Fowler — *Microservices* — <https://martinfowler.com/articles/microservices.html>

---

_Licença MIT — projeto didático._
