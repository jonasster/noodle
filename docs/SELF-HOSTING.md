# Self-hosting

Noodle is a single-page app with no backend. Running it means serving its static files, with every unknown path falling back to `index.html`. The Docker image does that with Nginx; any other web server works too.

Authors' pages, templates and images are saved in their own browsers, not on the server. There is nothing to back up on the server, and moving Noodle to another address means authors take their work along as `.noodle` project files (Export → Project file), because browsers keep saved data per address.

## Docker

```bash
git clone https://github.com/jonasster/noodle.git
cd noodle
cp .env.example .env
docker compose pull
docker compose up -d
```

Noodle now answers on http://localhost:8080. The image is published for every release as `ghcr.io/jonasster/noodle:<version>` (and `latest`). To build it from source instead, run `docker compose up -d --build`.

### Settings

Set these in `.env`. They are read each time the container starts, so a restart applies a change.

| Setting | Default | What it does |
| --- | --- | --- |
| `BIND_ADDRESS` | `127.0.0.1` | The host address the port is published on. Keep it on `127.0.0.1` behind a reverse proxy; `0.0.0.0` accepts connections from other machines. |
| `PORT` | `8080` | The host port. |
| `SOURCE_URL` | empty | Link to your copy of the source code, shown as an icon in the builder's top bar. |
| `HUB_URL` | empty | A site this copy belongs to, linked from "Toodls" next to the Noodle name. |
| `NOINDEX` | `false` | `true` sends `X-Robots-Tag: noindex, nofollow` and a `robots.txt` that disallows everything. |

## HTTPS

Put Noodle behind a reverse proxy that handles certificates. With [Caddy](https://caddyserver.com):

```caddyfile
noodle.example.org {
  reverse_proxy 127.0.0.1:8080
}
```

A Cloudflare Tunnel or any other proxy pointed at `http://127.0.0.1:8080` works the same way.

## Update

```bash
git pull                 # for a new docker-compose.yml or .env.example
docker compose pull
docker compose up -d
```

Read the [changelog](../CHANGELOG.md) first: until 1.0, a minor version may change things you rely on. Authors' saved work is in their browsers and is not touched by an update.

## Without Docker

Build the static files and serve `dist/` with any web server:

```bash
npm ci
npm run build
```

- Send every path that is not a file to `/index.html`, so old links such as `/builder` still open the builder. With Nginx, use [deploy/nginx/default.conf](../deploy/nginx/default.conf) and leave out its `include` lines.
- Files under `/assets/` have hashed names and can be cached for a year. `index.html` and `config.js` should not be cached.
- The settings above live in `dist/config.js`; edit it after building (or `public/config.js` before). For `NOINDEX`, add the `X-Robots-Tag` header in your server and replace `robots.txt`.
