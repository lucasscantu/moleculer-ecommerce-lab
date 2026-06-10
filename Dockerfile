# Dockerfile  —  imagem única usada por todos os 4 serviços
#
#  A mesma imagem roda o gateway, products, orders ou notifications. O que
#  define qual serviço sobe em cada container são as VARIÁVEIS DE AMBIENTE
#  (SERVICES e NODEID), configuradas no docker-compose.yml.
#

FROM node:22-alpine

# Pasta de trabalho dentro do container.
WORKDIR /app

COPY package.json package-lock.json ./

# Instalar apenas as dependências de produção (sem devDependencies).
RUN npm install --omit=dev

# Copiar o restante do projeto (serviços, config, etc.).
COPY . .

# O moleculer-runner lê SERVICEDIR e SERVICES das variáveis de ambiente para
# saber qual(is) serviço(s) carregar. Como não passamos argumento, ele NÃO
# escaneia uma pasta inteira — carrega exatamente o que o compose mandar.
CMD ["node", "node_modules/moleculer/bin/moleculer-runner.js"]
