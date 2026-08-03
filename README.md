# openimis

Monorepo containing the openIMIS front-end (`openimis-fe_js`), back-end
(`openimis-be_py`) and PostgreSQL database (`database_postgresql`).

## Docker deployment

Run the full stack (database, OpenSearch, backend, nginx frontend):

```bash
cp .env.example .env      # once; adjust secrets
docker compose up -d --build
```

Services:

| Service       | Description                                          | Exposed          |
|---------------|------------------------------------------------------|------------------|
| `db`          | PostgreSQL loaded with demo data                     | internal         |
| `opensearch`  | Search engine used by the backend                    | internal         |
| `backend-init`| Runs migrations on first start, then exits           | internal         |
| `backend`     | Django (gunicorn) GraphQL API                        | internal         |
| `frontend`    | nginx serving the built React app + reverse proxy    | `80` / `443`     |

Open <https://localhost> (self-signed certificate, so accept the browser warning).

### Deploying updates (git-connected)

After a commit is pushed, deploy the new code on the server with:

```bash
./deploy.sh
```

It pulls the latest code from git, rebuilds the images and restarts the stack.
Alternatively run the steps manually:

```bash
git pull
docker compose up -d --build
```

### Bootstrap an admin account (required after first start)

The demo database's `admin` user uses a legacy password format and **cannot be
used to log in** until you set a new password. On every fresh install run the
following once (it creates a working `admin` account with role IMIS
Administrator):

```bash
docker exec openimis-backend python manage.py shell -c "
from core.models import InteractiveUser
iu = InteractiveUser.objects.get(id=1)
iu.set_password('Admin@1234')
iu.save()
"
```

Then log in at <https://localhost> with **`admin` / `Admin@1234`**.

To change the password later:

```bash
docker exec openimis-backend python manage.py shell -c "
from core.models import InteractiveUser
iu = InteractiveUser.objects.get(id=1)
iu.set_password('Admin@1234')
iu.save()
"
```

> The demo DB is stored in the `db-data` volume, separate from any local
> PostgreSQL. Credentials are independent of local development accounts.

## Local development (without Docker)

Front-end dev server (proxies API to local backend):

```bash
# in openimis-fe_js
corepack yarn install
corepack yarn start        # http://localhost:3000
```

Back-end dev server:

```bash
# in openimis-be_py
source .venv/bin/activate
python manage.py runserver 0.0.0.0:8000
```
