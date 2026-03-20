FROM node:20-slim

WORKDIR /app

# Copy root package.json and workspace configuration
COPY package.json yarn.lock* package-lock.json* pnpm-lock.yaml* ./
COPY shared/types ./shared/types
COPY services/orchestrator ./services/orchestrator

# Install dependencies (assuming npm for now)
RUN npm install

# Build the shared types
WORKDIR /app/shared/types
RUN npm run build

# Build the orchestrator
WORKDIR /app/services/orchestrator
RUN npm run build

EXPOSE 3001

CMD ["npm", "start"]