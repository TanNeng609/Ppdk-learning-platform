FROM node:20-alpine

# Prisma needs OpenSSL, which the Alpine image does not include
RUN apk add --no-cache openssl

WORKDIR /app

COPY package.json package-lock.json* tsconfig.base.json ./
COPY packages/database/package.json ./packages/database/
COPY packages/backend-api/package.json ./packages/backend-api/

RUN npm install --workspace=packages/database --workspace=packages/backend-api

COPY packages/database ./packages/database
COPY packages/backend-api ./packages/backend-api

RUN npm run db:generate --workspace=packages/database
RUN npm run build --workspace=packages/database
RUN npm run build --workspace=packages/backend-api

EXPOSE 4000
CMD ["npm", "run", "start", "--workspace=packages/backend-api"]
