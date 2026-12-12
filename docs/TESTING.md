# Verification
Run pnpm check, pnpm build and pnpm e2e in order. Install Chromium via pnpm exec playwright install chromium when absent. Playwright runs against the built Vite preview on 127.0.0.1:5188. Software WebGL is allowed for functional checks. Do not use it to certify GPU frame rate.
