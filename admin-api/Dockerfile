FROM node:22-alpine
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev
COPY server.mjs ./
ENV HTML_ROOT=/html
EXPOSE 8787
CMD ["node", "server.mjs"]
