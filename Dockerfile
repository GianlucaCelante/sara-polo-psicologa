FROM node:24-alpine
ENV NODE_ENV=production SITO=/sito DATI=/dati PORTA=8080
COPY server/server.js /app/server.js
COPY index.html robots.txt /sito/
COPY assets /sito/assets
COPY anteprime/a.webp anteprime/b.webp anteprime/c.webp /sito/anteprime/
COPY proposta-a-la-soglia /sito/proposta-a-la-soglia
COPY proposta-b-in-due /sito/proposta-b-in-due
COPY proposta-c-fogli /sito/proposta-c-fogli
RUN mkdir -p /dati && chown node:node /dati
USER node
VOLUME /dati
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=4s --start-period=5s CMD ["node", "-e", "fetch('http://127.0.0.1:8080/api/note').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"]
CMD ["node", "/app/server.js"]
