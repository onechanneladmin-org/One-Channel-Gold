# OneGold (Next.js)

Buy, sell, pawn, and auction gold on one platform.

**Deploy name:** `onechanneladmin-gold`  
**Domain:** [https://gold.onechanneladmin.com](https://gold.onechanneladmin.com)

## Run locally

```bash
pnpm install
pnpm dev
```

App runs at [http://localhost:3000](http://localhost:3000).

## Scripts

- `pnpm dev` — Next.js development server
- `pnpm build` — production build
- `pnpm start` — serve production build

## Stack

- Next.js 15 (App Router)
- Tailwind CSS 4
- Redux Toolkit + Firebase Auth

## 1CA Website Builder (code site)

The home page is a 1CA "code site": the design stays in this repo, the owner edits the text in the 1CA Website Builder. Contract: `docs/code-sites.md` in `1ca-website-os`.

- `src/lib/site-kit.ts` — synced copy of the builder contract. Do not edit; update with `node scripts/sync-site-kit.mjs <this repo>` from `1ca-website-os`.
- `src/sections/registry.ts` — the home sections the builder can edit (key, fields, defaults). Served at `/1ca-site.json` (`app/1ca-site.json/route.ts`).
- `src/sections/content.tsx`, `src/sections/useSitePage.ts` — read the published page from the BFF and hand its sections to `src/components/HomePage.tsx`. With no published page (or on any error) the built-in page renders.
- `app/%5F%5F1ca/preview/` — live preview framed by the builder (`/__1ca/preview`). Allowed builder origins: `NEXT_PUBLIC_1CA_BUILDER_ORIGINS` (default `https://admin.onechanneladmin.com`).

Rules:

- Never rename a section key (`gold-hero`, `gold-prices`, …) or a field key: published pages store them, and a renamed key loses its content.
- The defaults in `registry.ts` must equal the text hard-coded in `HomePage.tsx`.
- Every field is optional and builder text is rendered as text only.

How the owner edits: 1CA admin › Website Builder › Site design › Custom code › enter the site URL (`https://gold.onechanneladmin.com`) › Refresh. Then edit the Home page and Publish. Press Refresh again after a deploy that adds or changes sections.

## Deploy (GCR + GKE + hybrid LB)

Infra lives in the `onechanneladmin-latest` repo (`deploymentsAll/ui/deployment-onechanneladmin-gold.yaml`, `infra/loadbalancer/`).

### 1. Build and push image

From this repo root:

```bash
gcloud builds submit --config=cloudbuild.yaml --project=gentle-epoch-277301 .
```

Image: `gcr.io/gentle-epoch-277301/onechanneladmin-gold:latest`

### 2. Apply Kubernetes Deployment + Service (creates NEG)

In `onechanneladmin-latest`:

```bash
kubectl apply -f deploymentsAll/ui/deployment-onechanneladmin-gold.yaml
kubectl rollout status deployment/onechanneladmin-gold
```

### 3. Wire load balancer

Get the NEG name:

```bash
gcloud compute network-endpoint-groups list \
  --project=gentle-epoch-277301 \
  --zones=us-east1-b \
  --filter='name~onechanneladmin-gold'
```

Put that name into `infra/loadbalancer/terraform.tfvars` under `gke_backend_overrides.onechanneladmin-gold.neg_id` (replace `REPLACE_WITH_NEG_AFTER_K8S_DEPLOY`).

`lb-routing.yaml` already has `gold.onechanneladmin.com` → `gke-onechanneladmin-gold`.

```bash
cd infra/loadbalancer
terraform plan
terraform apply
```

### 4. DNS + HTTPS

Point `gold.onechanneladmin.com` at the hybrid LB IP (`manual-vm-ip` / shared LB). Then refresh the Cloudflare Origin CA bundle:

```bash
cd infra/loadbalancer
./setup-https-bundle.sh
```
