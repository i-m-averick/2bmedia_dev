# syntax=docker/dockerfile:1

# Stage 1: Build Frontend and dependencies
FROM node:22-alpine AS builder

WORKDIR /app

# Accept public build args (never secrets)
ARG VITE_TURNSTILE_SITE_KEY
ENV VITE_TURNSTILE_SITE_KEY=$VITE_TURNSTILE_SITE_KEY
ARG VITE_PUBLIC_PREVIEW_MODE
ENV VITE_PUBLIC_PREVIEW_MODE=$VITE_PUBLIC_PREVIEW_MODE

# Copy package files
COPY package*.json ./

# Install all dependencies (including devDependencies for building vite)
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi

# Copy source code and config files
COPY tsconfig.json vite.config.ts index.html server.ts ./
COPY src/ ./src/
COPY server/ ./server/
COPY public/ ./public/
COPY .env.example ./

# Build Vite frontend bundle (outputs to dist/)
RUN npm run build


# Stage 2: Production Runtime
FROM node:22-alpine AS runtime

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000

# Install production dependencies only (tsx is in dependencies)
COPY package*.json ./
RUN if [ -f package-lock.json ]; then npm ci --omit=dev; else npm install --omit=dev; fi

# Copy built frontend from builder stage
COPY --from=builder /app/dist ./dist

# Copy server entrypoint, backend modules, and config
COPY server.ts tsconfig.json ./
COPY server/ ./server/
COPY public/ ./public/

# Ensure required persistent storage directories exist
RUN mkdir -p /app/data /app/public/uploads

# Expose app port
EXPOSE 3000

# Healthcheck
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://localhost:' + (process.env.PORT || 3000) + '/api/health').then(r => { if (!r.ok) process.exit(1); }).catch(() => process.exit(1))"

# Start production server using local tsx binary
CMD ["./node_modules/.bin/tsx", "server.ts"]
