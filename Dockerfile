FROM node:20-bookworm-slim

RUN apt-get update && apt-get install -y --no-install-recommends g++ \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY solver/solver.cpp ./solver/solver.cpp
RUN g++ -O2 -o solver/solver solver/solver.cpp

COPY server/package*.json ./server/
RUN cd server && npm install --omit=dev

COPY server ./server

ENV NODE_ENV=production
EXPOSE 5000
CMD ["node", "server/index.js"]