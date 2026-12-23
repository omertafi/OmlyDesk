# ---- Build stage ----
FROM node:20-slim AS build
WORKDIR /app

# System deps needed by Prisma engines.
RUN apt-get update -y && apt-get install -y openssl ca-certificates && rm -rf /var/lib/apt/lists/*

# Install dependencies (including dev) using the lockfile when present.
COPY package.json package-lock.json* ./
RUN npm install

# Copy source and generate the Prisma client, then compile TypeScript.
COPY . .
RUN npx prisma generate
RUN npm run build

# Drop dev dependencies for a lean runtime node_modules.
RUN npm prune --omit=dev

# ---- Runtime stage ----
FROM node:20-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production

RUN apt-get update -y && apt-get install -y openssl ca-certificates && rm -rf /var/lib/apt/lists/*

# Copy only what the runtime needs.
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/prisma ./prisma
COPY package.json ./

# Run as the non-root user shipped in the node image.
USER node

EXPOSE 3000

# Apply migrations on boot, then start the server.
# (Remove the migrate step if you prefer to run migrations as a separate job.)
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/server.js"]
