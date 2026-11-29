FROM node:22-alpine AS base
# O código fica fora de /app: no Vertra Cloud /app é o disco persistente,
# montado por cima do que a imagem tiver ali.
WORKDIR /opt/pega-oferta

COPY package.json package-lock.json* ./
RUN npm install

COPY . .
RUN npm run build

# dados/ (SQLite + padrao-cupom.json) aponta para o disco persistente.
RUN rm -rf dados && ln -s /app/dados dados

EXPOSE 3000
ENV NODE_ENV=production
CMD ["sh", "-c", "mkdir -p /app/dados && exec npm start"]
