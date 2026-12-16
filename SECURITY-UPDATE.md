# Sophidesk V1.2.1 security maintenance

This source archive is derived from the original distributed V1.2 archive, not from the user's affected machine. It updates Vite 6.4.1 to 6.4.6 (CVE-2026-140097, GHSA-p4f5-76q4-ffq7) and makes development and preview loopback-only by default. The UI, API paths, polling, 3CX templates and backend schema are unchanged.

Official advisory: https://github.com/vitejs/vite/security/advisories/GHSA-p4f5-76q4-ffq7

## Before running

An exposed vulnerable development server may have allowed arbitrary code execution under its OS account. Stop Vite, isolate the affected host, preserve logs and evidence, and ask your security team to assess it. Rebuild from trusted media if compromise cannot be ruled out. Do not run npm commands on a suspected compromised host as a substitute for incident response. From a clean administrative machine revoke potentially exposed CRM sessions and rotate affected database, API, SSH, and other credentials. Plan encryption-key rotation with re-encryption of existing stored credentials; do not simply replace an encryption key or destroy encrypted data. Check other projects on the same machine for vulnerable Vite versions. Restrict exposed ports and disable port forwarding to development servers.

## Clean installation

On a trusted machine extract to a new folder. Do not copy old node_modules, package-lock.json or unreviewed .env files. Configure .env using .env.example; VITE_* variables are public. Use the trusted npm registry and review audit output:

```sh
npm install
npm ls vite
npm audit
npm test
npm run build
```

The project pins Vite 6.4.6. No lockfile or node_modules is included. Keep the newly generated lockfile for subsequent reproducible builds and review transitive dependency advisories. No claim is made that every dependency is free of vulnerabilities.

## Local development

```sh
npm run dev
```

Open http://127.0.0.1:5173 locally. The backend proxy is /api -> DEV_BACKEND_URL. Do not expose ports 5173 or 4173, including via reverse proxy. Do not add --host 0.0.0.0. Do not disable the error overlay to hide suspicious errors.

## LAN / production access

Serve the built dist directory with Nginx. The supplied deploy/nginx.http.conf.example is for a restricted LAN only. Copy the dist contents to /var/www/sophidesk on the intended clean server, place the example in the Nginx configuration after adjusting upstream and port, validate with nginx -t and reload. Use HTTPS and exact trusted CORS origins for actual CRM credentials and traffic. No Vite process is necessary for static deployment. The backend V1.2 need not be changed for this patch, but a potentially compromised host must be remediated separately.

## Verification limits

The source archive was checked for the reported suspicious literal indicators, the new configuration parsed, and the included offline tests run. This is not a malware assessment of your host. Dependencies and browser runtime have not been installed/tested in this environment. A successful build or patch does not establish that the previous host is uncompromised.
