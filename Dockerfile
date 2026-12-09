FROM node:22-slim

WORKDIR /app

# Install production and build dependencies
COPY package.json ./
RUN npm install

# Copy application source
COPY . .

# Build frontend bundle
RUN npm run build

# Ensure uploads directory exists and is writable
RUN mkdir -p /app/uploads

ENV NODE_ENV=production
ENV PORT=8080

EXPOSE 8080

CMD ["npm", "start"]
