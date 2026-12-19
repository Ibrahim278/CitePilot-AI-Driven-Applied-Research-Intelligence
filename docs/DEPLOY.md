# Deploying QuillVerge

The backend runs on **Render** (free web service) and the frontend on **Vercel** (free). Both deploy from GitHub `main`, so every merge redeploys.

Deploy the backend first, because the frontend needs its URL.

The live deployment is https://quillverge-ai.vercel.app (frontend) and https://quillverge-api.onrender.com (backend).

## 1. Backend on Render

1. In the Render dashboard, choose **New > Blueprint** and connect `Ibrahim278/QuillVerge-AI-Applied-Research-Intelligence`.
2. Render reads [`render.yaml`](../render.yaml) and creates the `quillverge-api` web service (Python, `rootDir: backend`, free plan).
3. When it asks for the secret values, fill them in:

   | Variable | Value |
   |---|---|
   | `ANTHROPIC_API_KEY` | Your Claude API key (the account needs API credit) |
   | `CORS_ORIGINS` | Leave as `http://localhost:5173` for now; set it to the Vercel URL in step 3 |
   | `CORS_ORIGIN_REGEX` | Optional. To allow Vercel preview builds: `https://quillverge-.*\.vercel\.app` |
   | `SEMANTIC_SCHOLAR_API_KEY` | Your key when it arrives (strongly recommended) |
   | `OPENALEX_EMAIL` | A contact email (joins the faster OpenAlex and Crossref pools) |
   | `NCBI_API_KEY` | Optional |

4. Click **Apply**. The first build takes a few minutes. When it is live, open `https://<your-service>.onrender.com/health`. It should show `"status":"ok"` and `"llm_configured":true`.

## 2. Frontend on Vercel

1. In Vercel, choose **Add New > Project** and import the same repository.
2. Set **Root Directory** to `frontend`. Vercel detects Vite; keep the default build (`npm run build`, output `dist`).
3. Under **Environment Variables**, add `VITE_API_URL` = your Render URL, for example `https://quillverge-api.onrender.com` (no trailing slash).
4. Click **Deploy**. [`frontend/vercel.json`](../frontend/vercel.json) sends every path to the app, so links like `/papers/...` work on refresh.

## 3. Connect them

1. Copy the Vercel production URL (for example `https://quillverge.vercel.app`).
2. In Render, set `CORS_ORIGINS` to that URL and save. Render restarts the service.
3. Open the Vercel URL and run a demo question. The header should show a green "API" dot.

## What to expect on the free tiers

- **Sleep:** Render's free service sleeps after 15 minutes without traffic, and the first request after that takes up to a minute. The GitHub Actions workflow `.github/workflows/keep-render-awake.yml` pings `/health` every 10 minutes so it stays awake. One always-on service uses about 744 of the 750 free instance hours Render gives each workspace per month, so do not run a second free service in the same workspace, or both will be suspended near the end of the month. To stop the pings, disable the workflow in the repo's Actions tab. Still run each demo question once before a demo so the answers are cached.
- **Memory:** the embedding model runs in about 370 MB, within the 512 MB limit. `MALLOC_ARENA_MAX=2` in `render.yaml` keeps it there. If Render reports out-of-memory restarts, set `SEMANTIC_RERANK=false`; search still works, ranked by sources only.
- **Data:** the SQLite file lives on Render's temporary disk. Reader reviews and the cache reset on every deploy or restart. Search history is stored in each visitor's browser, not on the server, so it is not affected.
- **First search after a deploy** also downloads the 90 MB embedding model; the server starts loading it in the background as soon as it boots.
