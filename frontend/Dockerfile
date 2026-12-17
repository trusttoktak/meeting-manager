FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# This variant of nginx runs as a user without root rights
FROM nginxinc/nginx-unprivileged:stable-alpine
# NGINX_ENTRYPOINT_LOCAL_RESOLVERS makes the image export the DNS servers of the container.
# The filter keeps nginx's own variables, such as $uri, out of the substitution.
ENV PORT=8080 \
    API_UPSTREAM=http://backend:3000 \
    NGINX_ENTRYPOINT_LOCAL_RESOLVERS=1 \
    NGINX_ENVSUBST_FILTER="^(PORT|API_UPSTREAM|NGINX_LOCAL_RESOLVERS)$"
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
