# Public LocalSignal deployment

Render runs the Node 24 web service from main using render.yaml. Use the repository rather than the older workshop archive. Automatic deployment is off. Review GitHub Actions before deploying a specific revision. The local process binds to loopback. Render provides PORT and RENDER=true.

Apply SQL migrations once in filename order. The public feed migration leaves earlier records private. Configure NODE_ENV=production and the server-only LOCALSIGNAL_DATABASE_URL (Supabase session pooler), SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY from the same project. Keep credentials out of Git. Use a least-privilege database role. Configure the exact HTTPS root with trailing slash in the Supabase Auth redirect allowlist. Keep email confirmation enabled.

Verify /healthz and /api/ready, signed-out map and board, guest rejection on POST /api and private routes, and opening the login form from both posting controls. Use a separate test database for sample submissions. The public map is a workshop prototype and provides no dispatch or safety guarantee. Check proxy rate limits, provider capacity, retention and backups before expanding traffic.

If a deployment exposes unintended data, suspend the service before rollback. Older builds do not enforce the public visibility flag. Never roll back to an older public reader without restoring access restrictions first. Preserve the database and verify public and private access before resuming.
