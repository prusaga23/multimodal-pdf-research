FROM node:20-slim

WORKDIR /app

# Copy root package.json and workspace configuration
COPY package.json yarn.lock* package-lock.json* pnpm-lock.yaml* ./
COPY shared/types ./shared/types
COPY apps/web ./apps/web

# Install dependencies
RUN npm install

# Build the shared types
WORKDIR /app/shared/types
RUN npm run build

# Build the web app
WORKDIR /app/apps/web
# Skip linting during build for the skeleton
ENV NEXT_TELEMETRY_DISABLED 1
RUN npm run build

EXPOSE 3000

CMD ["npm", "start"]