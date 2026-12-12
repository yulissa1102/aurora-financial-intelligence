# Run and deploy

## Local development

Use a current Node.js LTS release with npm and Python 3.12. Node 22.12+ or 24 is recommended. From the project root run the following commands.

```sh
npm ci
npm run dev
```

The development server listens at [127.0.0.1:5173](http://127.0.0.1:5173). It proxies /api to 127.0.0.1:8765. Initial startup provisions .venv and installs backend/requirements.txt if needed. First installation needs network access. Later demos use local resources. If Python is missing, the offline UI can still run. Use `npm run client` for frontend only. Stop the process with Ctrl+C.

On macOS, double-click start-aurora.command to use the same flow and open a browser. If Finder refuses a downloaded executable, review the script and invoke `zsh start-aurora.command` in Terminal. Use a standard Node and npm installation. For a second instance set both AURORA_PORT and AURORA_API_PORT to free loopback ports.

For a manual backend on macOS or Linux use the following commands. On Windows, use py -3.12 and .venv\\Scripts\\python.exe.

```sh
python3.12 -m venv .venv
.venv/bin/python -m pip install -r backend/requirements.txt
.venv/bin/python -m uvicorn backend.main:app --host 127.0.0.1 --port 8765
```

## Optional local gestures

Before starting the server, run `npm run setup:gestures` to fetch the optional Google model and verify its SHA-256. Rebuild if using an existing dist. The published source omits those weights. npm ci copies the WASM files from the locked runtime. The camera stays off until you choose **Enable camera**.

## One-process production preview

After the first development startup or the manual Python installation above, stop the dev server and run the following commands.

```sh
npm ci
npm run build
AURORA_STATIC=1 .venv/bin/python -m uvicorn backend.main:app --host 127.0.0.1 --port 8080
```

Visit [port 8080](http://127.0.0.1:8080). FastAPI serves dist at the origin root. Keep .local writable for the cache. With a static-only host, publish dist at the domain root. Browser navigation uses no server-side routes. Set the correct application/wasm content type. Static-only deployments provide local demo features without official provider or OpenAI requests. Use a reverse proxy for /api to restore those endpoints.

## Optional external AI

Copy .env.example to .env in the project root. Set OPENAI_API_KEY on the server only. Set OPENAI_MODEL to a Responses-compatible model that supports strict function calls. The optional OPENAI_BASE_URL must be a trusted service. Restart Python. No key is included. Account usage and charges depend on the selected provider. Avoid supplying confidential financial information. Local mode remains available by leaving the key blank.

For public deployment use HTTPS, authentication, per-user rate limits, a provider spending cap and request size limits at the gateway. The included development API is intended for a single trusted operator. Keep .env, .venv, .local and all source checkpoints private. A static portfolio demo without credentials is the simplest public configuration. Check third-party distribution terms in [Sources](SOURCES.md).

## Troubleshooting

- A dark globe with no WebGL 2 support requires a compatible browser and graphics acceleration. The app shows an explicit message when it cannot create the context.
- A camera needs a secure origin or localhost and explicit browser permission. Use the G menu for calibration. The default view needs no camera.
- If a port is occupied, close the previous local instance. Verify [backend health](http://127.0.0.1:8765/api/health).
- Demo fixtures remain available during provider failure. Use the top data indicator to inspect timestamps and retry.
