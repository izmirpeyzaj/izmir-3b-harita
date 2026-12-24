# Coolify'da ayrı uygulama: izmir.cloud/hatira-api. Sınama geçmezse kurulum durur, eski sürüm çalışmayı sürdürür.
FROM node:24-alpine
WORKDIR /is
COPY *.js yonetim.html ./
RUN node sinama.js && mkdir -p /veri
ENV HATIRA_VERI=/veri/hatira.db PORT=80
VOLUME /veri
EXPOSE 80
CMD ["node", "sunucu.js"]
