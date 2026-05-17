FROM node:20-alpine

WORKDIR /app

# Copy package files first (better layer caching — npm install only
# re-runs if package.json changes, not on every code change)
COPY package*.json ./
RUN npm ci

# Copy the rest of the server code
COPY . .

# Generate Prisma client (needs to happen after node_modules are installed)
RUN npx prisma generate

EXPOSE 4000

# Run migrations then start the server
CMD ["sh", "-c", "npx prisma migrate deploy && node index.js"]