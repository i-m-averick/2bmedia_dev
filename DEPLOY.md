# DEPLOYMENT AND SERVER MANAGEMENT GUIDE - 2B MEDIA SCHOOL

## 1. SERVER ACCESS & SSH
- **IP:** 158.178.152.124
- **User:** `ubuntu` (DO NOT login as root directly)
- **SSH Key:** `C:\Users\i_mav\ssh-key-2026-12-15.key`
- **Connection command:**
  `ssh -i "C:\Users\i_mav\ssh-key-2026-12-15.key" ubuntu@158.178.152.124`

## 2. DEPLOYMENT & UPDATES
- Automated deployment script (runs on VPS):
  `node scripts/deploy-oracle.mjs`
- Manual Docker Compose production update:
  `docker compose -f docker-compose.prod.yml build --no-cache`
  `docker compose -f docker-compose.prod.yml up -d`
- View container logs:
  `docker compose -f docker-compose.prod.yml logs -f`

## 3. DATABASE & PASSWORD RESET ON PRODUCTION
- Database location inside container volume: `/app/data/school.db` (host volume `./data/school.db`)
- To reset admin password on production via SSH:
  ```bash
  ssh -i "C:\Users\i_mav\ssh-key-2026-12-15.key" ubuntu@158.178.152.124 "docker exec -it 2b_media_school_app node -e \"const { DatabaseSync } = require('node:sqlite'); const { scryptSync, randomBytes } = require('node:crypto'); const db = new DatabaseSync('/app/data/school.db'); const salt = randomBytes(16).toString('hex'); const hash = scryptSync('admin12345', salt, 64, { N: 16384, r: 8, p: 1 }).toString('hex'); db.prepare('UPDATE users SET password_hash = ? WHERE email = ?').run(salt + ':' + hash, 'i_maverick@icloud.com'); console.log('Production password reset OK!');\""
  ```

## 4. SQLITE BACKUPS
- Safe online backup command on VPS:
  ```bash
  mkdir -p /home/ubuntu/backups
  sqlite3 ./data/school.db ".backup '/home/ubuntu/backups/school-$(date +%F).db'"
  ```

## 5. TROUBLESHOOTING
- Caddy TLS failure: Check ports 80 and 443, confirm DNS A record for `2bmediaschool.md`.
- Persistence: `./data` and `./public/uploads` are volume-mounted.
