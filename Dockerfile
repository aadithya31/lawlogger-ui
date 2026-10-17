# ============================================================================
# Stage 1: Build Production Assets
# ============================================================================
FROM node:20-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm ci

COPY . .
RUN npm run build

# ============================================================================
# Stage 2: Runtime Nginx Container with Dynamic `env.prod` Injection
# ============================================================================
FROM nginx:1.27-alpine

# Copy built static bundle + default env.prod
COPY --from=builder /app/dist /usr/share/nginx/html
COPY --from=builder /app/env.prod /usr/share/nginx/html/env.prod

# Configure Nginx for SPA routing and no-cache on env-config.js & env.prod
RUN printf 'server {\n\
  listen 80;\n\
  server_name _;\n\
  root /usr/share/nginx/html;\n\
  index index.html;\n\
\n\
  location ~* ^/(env-config\\.js|env\\.prod)$ {\n\
    add_header Cache-Control "no-store, no-cache, must-revalidate, max-age=0";\n\
    expires -1;\n\
    try_files $uri =404;\n\
  }\n\
\n\
  location / {\n\
    try_files $uri $uri/ /index.html;\n\
  }\n\
}\n' > /etc/nginx/conf.d/default.conf

COPY docker-entrypoint.sh /docker-entrypoint.d/40-generate-runtime-env.sh
RUN chmod +x /docker-entrypoint.d/40-generate-runtime-env.sh

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
