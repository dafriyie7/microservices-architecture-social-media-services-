# light node-linux base image
FROM node:25-alpine

WORKDIR /use/src/app

COPY package*json ./

RUN npm ci --only-production

COPY . .

EXPOSE 3002

CMD ["node", "src/server.js"]