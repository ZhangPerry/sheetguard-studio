FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY mcp ./mcp
ENTRYPOINT ["node", "mcp/server.mjs"]
