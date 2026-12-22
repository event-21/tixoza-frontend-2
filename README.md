This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Run with Docker

**Locally** (production build over plain http, at http://localhost:3000):

```bash
docker compose -f docker-compose.dev.yml up --build -d
```

It calls the real API at `https://tixoza.com/api/` unless you set `NEXT_PUBLIC_API_BASE_URL` in `.env`.

**On the server** (tixoza.com): `docker-compose.yml` is the production compose. It joins the shared `edge`
Docker network as `tixoza-frontend:3000` and publishes no port; the edge nginx routes `tixoza.com` and
`scanner.tixoza.com` to it. Never set `SERVE_OVER_HTTP` there.

```bash
cd ~/Server/Frontend && git pull && docker compose up -d --build
```

The full server setup (nginx, certificates, backend) is in the Backend repo's `deploy/README.md`.
