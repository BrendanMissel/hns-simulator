# Operations guide

How to run the app on the home Ubuntu server. Run every command in the folder that holds `compose.yaml`.

## What runs

| Service | What it does | Memory limit |
|---|---|---|
| `web` | Serves the frontend and passes `/api` to the API | 64 MB |
| `api` | Answers requests | 768 MB |
| `worker` | Runs background jobs. It has none yet | 1 GB |
| `migrate` | Updates the database tables, then exits. The API and worker start after it succeeds | 256 MB |
| `postgres` | The database | 1 GB |

The server is an amd64 machine with at least 8 GB of memory. It builds the images itself, so they always match its processor.

No ports are open, so nothing outside Docker can reach the app yet. [Issue 8](https://github.com/BrendanMissel/hns-simulator/issues/8) adds the public address.

## First setup

1. Install Docker Engine 25 or later with the Compose plugin, from [Docker's own packages for Ubuntu](https://docs.docker.com/engine/install/ubuntu/).
2. Make sure Docker starts with the server:

   ```bash
   sudo systemctl enable --now docker
   ```

3. Let your user run Docker, then sign out and back in. This gives the user the same power as root:

   ```bash
   sudo usermod -aG docker "$USER"
   ```

4. Get the code:

   ```bash
   git clone https://github.com/BrendanMissel/hns-simulator.git
   cd hns-simulator
   ```

5. Create the secrets file, readable only by you. Git ignores it:

   ```bash
   (umask 077 && echo "POSTGRES_PASSWORD=$(openssl rand -hex 32)" > .env)
   ```

   Do this once. Postgres keeps the password it was first started with, so a new one in `.env` locks the app out. See [Change the database password](#change-the-database-password).

6. Start the app, as below.

## Start

```bash
docker compose up --build --detach --wait
```

It returns once every service is healthy. The first time takes a few minutes. Then check the page and the API from inside the stack:

```bash
docker compose exec web wget -q -O - http://127.0.0.1:8080/
docker compose exec web wget -q -O - http://127.0.0.1:8080/api/ready
```

The second should print `{"status":"ready"}`.

## Stop

```bash
docker compose down
```

This keeps the data. **Never add `--volumes` or `-v`: that deletes the database and the timetables.**

## After a reboot

The app starts by itself, with its data. Services that you stopped by hand stay stopped until you start them again.

## Update

```bash
git pull &&
docker compose build &&
docker compose run --rm migrate &&
docker compose up --detach --wait &&
docker image prune --force
```

Each step runs only if the one before it worked. The old version keeps running while the images build and the migrations run, so if either fails, the app stays up and the error is on the screen. The last step deletes images that nothing uses any more, which would otherwise fill the disk.

## See how it is doing

```bash
docker compose ps --all
```

Every service should say `healthy`, except `migrate`, which should say `Exited (0)`. Docker restarts a service that crashes, but not one that is only `unhealthy`. To restart one yourself:

```bash
docker compose restart api
```

## Read the logs

```bash
docker compose logs --follow --tail 100
docker compose logs --since 1h api
```

Each service keeps its last 30 MB of logs. `docker compose down` and updates delete the logs of the containers they replace. The web service logs no requests, because an address can hold a player's location.

## Where the data is

| Volume | What it holds | Used by |
|---|---|---|
| `hns_postgres` | The database | `postgres` |
| `hns_timetables` | Schedule downloads and processed timetables, at `/data` | `worker` writes, `api` only reads |

Nothing backs these up yet. [Issue 27](https://github.com/BrendanMissel/hns-simulator/issues/27) adds that.

## Change the database password

1. Choose a new password with `openssl rand -hex 32`. Use only letters and digits, because it becomes part of an address.
2. Set it in Postgres, which asks for it twice:

   ```bash
   docker compose exec postgres psql -U hns -c '\password'
   ```

3. Put the same password in `.env`, then start the app again:

   ```bash
   docker compose up --detach --wait
   ```
