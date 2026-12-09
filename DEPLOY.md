DEPLOYMENT GUIDE - 2B MEDIA SCHOOL ON ORACLE CLOUD VPS
Step-by-step deployment guide for Ubuntu / Debian VPS using Docker Compose and Caddy 2.

1. SERVER PREREQUISITES
OS: Ubuntu 24.04 LTS or 22.04 LTS (ARM Ampere or AMD).
Open firewall / ingress ports: 80 (HTTP), 443 (HTTPS), 22 (SSH).
Install Docker and Docker Compose plugin:
  sudo apt update && sudo apt upgrade -y
  sudo apt install curl git ca-certificates gnupg -y
  sudo install -m 0755 -d /etc/apt/keyrings
  curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg
  sudo chmod a+r /etc/apt/keyrings/docker.gpg
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu $(lsb_release -cs) stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
  sudo apt update
  sudo apt install docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin -y
  sudo usermod -aG docker $USER
  newgrp docker

2. CONFIGURE ENVIRONMENT
Clone project and enter root directory, then copy environment template:
  cp .env.example .env
Required production variables in .env:
  DOMAIN=yourdomain.com
  APP_URL=https://yourdomain.com
  TRUST_PROXY=true
Optional production variables (with safe automatic defaults):
  SESSION_SECRET=random_hex_at_least_32_chars (if omitted, generated and persisted in SQLite app_settings)
  ADMIN_SETUP_TOKEN=random_token_at_least_32_chars (if omitted, first visitor to /admin creates the admin account once)
  TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID, SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM, VITE_TURNSTILE_SITE_KEY, TURNSTILE_SECRET_KEY.

3. BUILD AND START CONTAINERS
Automated deploy script:
  node scripts/deploy-oracle.mjs
Manual Docker Compose production start:
  docker compose -f docker-compose.prod.yml build --no-cache
  docker compose -f docker-compose.prod.yml up -d
Or via helper script:
  bash scripts/prod.sh

4. DNS AND AUTOMATIC TLS (CADDY)
Point domain DNS A record to VPS public IP before starting Caddy so Let's Encrypt HTTP-01/TLS-ALPN challenges succeed.
Inspect logs:
  docker compose -f docker-compose.prod.yml logs -f

5. INITIAL ADMIN SETUP
Open https://yourdomain.com/admin in a browser.
If no users exist in SQLite yet, fill the initial setup form with administrator name, email, and password (minimum 10 chars). If ADMIN_SETUP_TOKEN (>= 32 chars) was explicitly configured in .env, enter it in the setup token field; otherwise setup succeeds atomically once without a token and locks immediately after the first user is created.

6. SQLITE BACKUPS
Database file: ./data/school.db
Uploaded admin files: ./public/uploads
Safe online backup command:
  mkdir -p /home/ubuntu/backups
  sqlite3 ./data/school.db ".backup '/home/ubuntu/backups/school-$(date +%F).db'"

7. TROUBLESHOOTING
Caddy TLS failure: Check ports 80 and 443 in OCI VCN Security Lists and ufw, confirm DNS A record, check logs via docker compose -f docker-compose.prod.yml logs caddy.
Port 3000 conflict: app binds 127.0.0.1:3000:3000 in docker-compose.prod.yml; verify no host process occupies port 3000.
Persistence: ./data and ./public/uploads are volume-mounted so recreating containers preserves database records and uploaded images.
