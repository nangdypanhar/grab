FROM node:26-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:26-slim
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
# Only used with STORAGE_DRIVER=local
RUN mkdir .storage && chown node:node .storage
USER node
EXPOSE 3000
CMD ["node", "--enable-source-maps", "dist/main.js"]
