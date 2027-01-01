FROM node:22-alpine
WORKDIR /opt/rivalscope
COPY *.js package.json index.html style.css ./
RUN node --test && node build.js
ENV CONTAINER=1
USER node
EXPOSE 4173
CMD ["node","server.js"]
