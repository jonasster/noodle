FROM node:22-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM nginx:alpine

COPY deploy/nginx/default.conf /etc/nginx/conf.d/default.conf
COPY --chmod=755 deploy/nginx/40-noodle-config.sh /docker-entrypoint.d/40-noodle-config.sh
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80
