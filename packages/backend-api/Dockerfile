FROM node:20-alpine

WORKDIR /app

COPY package.json package-lock.json* ./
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
