@module docker | Docker | Packs your app with everything it needs, so it runs the same everywhere. | 3 days
@goal Write a small, safe Dockerfile for a Node app and run it with a database using Compose.
@plan
- Images, containers, layers; `build`, `run`, `ps`, `logs`, `exec`
- A good Dockerfile: cache, multi-stage, non-root user {lab:docker}
- Volumes, networks, Compose, health checks, cleaning up
@topic Images and containers
= “It works on my machine”, so pack the machine. The **image** is the packed machine and a **container** is that machine switched on. You can switch on three from the same image.
An **image** is a read-only package: files plus the start command. A **container** is a running copy of it. Containers share the host's kernel, so they start in moments and are much smaller than virtual machines.
```bash Commands you use every day
docker build -t shop-api .
docker run -d --name api -p 3000:3000 --env-file .env shop-api
docker ps
docker logs -f api
docker exec -it api sh
docker stop api
docker rm api
```
`-p 3000:3000` means port on your computer, then port in the container.
@topic A good Dockerfile
= Docker remembers each step and skips the ones that haven't changed. Your code changes ten times a day, your packages perhaps once a week. Install the packages first, and Docker can skip that slow step nearly every time.
Each instruction makes a **layer**. Docker reuses layers until it finds one that changed; from there on, everything is rebuilt. So copy the package files and install **before** copying your code.
```dockerfile Dockerfile
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --from=build --chown=node:node /app/package.json ./
USER node
EXPOSE 3000
HEALTHCHECK CMD wget -qO- http://127.0.0.1:3000/health || exit 1
CMD ["node", "dist/server.js"]
```
The file has two parts. The first (`AS build`) is a workshop with all the tools. The second is the clean box you ship, and it takes only the finished parts from the workshop.
Why it is good: a small base image, cached installs, build tools left behind in the first stage, a non-root user, and a `CMD` in list form so the app receives the stop signal. Put `node_modules`, `.git` and `.env` in `.dockerignore`.
@topic Data, networks and Compose
= Give each container one job: one for the API, one for the database, one for the cache. Compose is the file that starts them all together with one command.
A container's own files disappear when it is removed. A **volume** is storage Docker manages, for databases. A **bind mount** shows a folder of your computer inside the container, for development. Containers on the same network find each other by **service name**.
```yaml compose.yaml
services:
  api:
    build: .
    ports: ["3000:3000"]
    environment:
      MONGO_URL: mongodb://db:27017/shop
      REDIS_URL: redis://cache:6379
    depends_on:
      db: { condition: service_healthy }
      cache: { condition: service_started }
  db:
    image: mongo:8
    volumes: ["dbdata:/data/db"]
    healthcheck:
      test: ["CMD", "mongosh", "--quiet", "--eval", "db.adminCommand('ping')"]
      interval: 5s
      retries: 10
  cache:
    image: redis:8-alpine
volumes:
  dbdata:
```
Start with `docker compose up --build -d`, stop with `docker compose down`. Adding `-v` to `down` also deletes the database volume.
> Inside a container, `localhost` means that container. Use `db`, not `localhost`, to reach the database.
@lab docker
@qa
?* Image vs container?
An image is the read-only template. A container is a running instance with a thin writable layer on top. One image can start many containers.
?* Docker vs virtual machine?
A VM has its own operating system on virtual hardware: strong separation, but large and slow to start. A container shares the host kernel: light and quick.
?* CMD vs ENTRYPOINT?
`ENTRYPOINT` is the program that always runs. `CMD` gives the default command or its arguments, and is replaced by what you type after `docker run image`.
?* COPY vs ADD?
`COPY` copies files. `ADD` can also unpack local tar files and download URLs. Use `COPY` unless you need those.
?* How does the layer cache work?
Docker reuses a layer if its instruction and its files haven't changed. After the first change, all later layers are rebuilt. Put what changes least at the top.
?* What is a multi-stage build?
Several `FROM` lines in one file: build in the first, copy only the result into the last. The final image has no compilers or dev packages, so it is smaller and safer.
?* Volume vs bind mount?
Docker manages a volume; use it for data that must stay. A bind mount links a folder on the host; use it for live code during development.
?* How do containers talk to each other?
On a shared user-defined network they use each other's names, thanks to Docker's DNS. Compose creates this network for you. The default driver is bridge; overlay connects several hosts.
?* How do you make an image smaller and safer?
Small base image, multi-stage build, `.dockerignore`, non-root user, fixed versions, no secrets inside, and a vulnerability scan.
? How do you pass secrets?
At run time, through the platform's secret store or environment. Not with `ENV` or `ARG` in the Dockerfile: they stay in the image history. For a build, use `RUN --mount=type=secret`.
? A container stops right after starting. What do you do?
`docker ps -a` for the exit code, then `docker logs`. Code 1 is usually an app error, 137 means killed, often out of memory, and 127 means command not found.
? Docker Compose vs Kubernetes?
Compose runs several containers on one machine, good for development. Kubernetes runs them on many machines and adds scaling, healing and rolling updates.
? How do you clean up?
`docker system df` shows the space used, `docker system prune` removes stopped containers, unused networks and dangling images. Read what it lists before you confirm.
