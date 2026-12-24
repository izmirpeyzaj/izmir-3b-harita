# Coolify bu dosyayla siteyi kurar: önce denetler, sonra yalnız yayımlanacak dosyaları sunar.
FROM node:22-alpine AS hazirlik
WORKDIR /is
COPY . .
RUN node araclar/yayina_hazirla.js /site

FROM caddy:2-alpine
COPY araclar/Caddyfile /etc/caddy/Caddyfile
COPY --from=hazirlik /site /srv
EXPOSE 80
