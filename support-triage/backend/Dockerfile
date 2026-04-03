FROM node:20-alpine

WORKDIR /app

# Install dependencies first (layer caching)
COPY package*.json ./
RUN npm ci --only=production

# Copy source
COPY src/ ./src/

# Create data directory for SQLite
RUN mkdir -p /app/data && chown -R node:node /app/data

# Non-root user for security
USER node

ENV NODE_ENV=production
ENV PORT=3001
ENV DB_PATH=/app/data/tickets.db

EXPOSE 3001

HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://localhost:3001/health || exit 1

CMD ["node", "src/index.js"]
