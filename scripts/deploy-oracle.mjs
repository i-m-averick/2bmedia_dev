#!/usr/bin/env node
/**
 * 2B Media School - Oracle VPS Deployment Script
 * Runs on VPS to verify Docker, create .env, build images, start stack, and check health.
 */

import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import crypto from 'node:crypto';

async function main() {
  console.log('============================================================');
  console.log(' 2B Media School - Oracle VPS Deployment Script');
  console.log('============================================================\n');

  // 1. Check Docker & Docker Compose
  console.log('[1/5] Checking Docker & Docker Compose...');
  try {
    execSync('docker --version', { stdio: 'inherit' });
    execSync('docker compose version', { stdio: 'inherit' });
  } catch (err) {
    console.error('\n[Error] Docker or Docker Compose is not installed or not in PATH.');
    console.error('Please install Docker & Docker Compose on your Oracle VPS first.');
    process.exit(1);
  }
  console.log('✓ Docker checks passed.\n');

  // 2. Environment Setup (.env)
  console.log('[2/5] Checking environment configuration (.env)...');
  const envPath = path.resolve(process.cwd(), '.env');
  const envExamplePath = path.resolve(process.cwd(), '.env.example');

  let domain = '2bmediaschool.com';

  if (!fs.existsSync(envPath)) {
    if (fs.existsSync(envExamplePath)) {
      fs.copyFileSync(envExamplePath, envPath);
      console.log('✓ Copied .env from .env.example');
    } else {
      const defaultEnv = `DOMAIN=2bmediaschool.com
APP_URL=https://2bmediaschool.com
ADMIN_SETUP_TOKEN=secure_setup_token_change_me
SESSION_SECRET=${crypto.randomBytes(32).toString('hex')}
TRUST_PROXY=true
TELEGRAM_BOT_TOKEN=
TELEGRAM_CHAT_ID=
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
SMTP_FROM=
TURNSTILE_SECRET_KEY=
`;
      fs.writeFileSync(envPath, defaultEnv, 'utf8');
      console.log('✓ Created default .env file');
    }
  } else {
    console.log('✓ Existing .env file found.');
  }

  // Ensure SESSION_SECRET and TRUST_PROXY exist in .env
  let envContent = fs.readFileSync(envPath, 'utf8');
  let updatedEnv = false;

  if (!envContent.includes('SESSION_SECRET=') || envContent.match(/^SESSION_SECRET\s*=\s*$/m)) {
    const randomSecret = crypto.randomBytes(32).toString('hex');
    if (envContent.includes('SESSION_SECRET=')) {
      envContent = envContent.replace(/^SESSION_SECRET=.*$/m, `SESSION_SECRET=${randomSecret}`);
    } else {
      envContent += `\nSESSION_SECRET=${randomSecret}\n`;
    }
    updatedEnv = true;
    console.log('✓ Generated secure SESSION_SECRET.');
  }

  if (!envContent.includes('TRUST_PROXY=')) {
    envContent += `\nTRUST_PROXY=true\n`;
    updatedEnv = true;
    console.log('✓ Added TRUST_PROXY=true.');
  }

  if (updatedEnv) {
    fs.writeFileSync(envPath, envContent, 'utf8');
  }

  // Extract DOMAIN from .env
  const domainMatch = envContent.match(/^DOMAIN=(.*)$/m);
  if (domainMatch && domainMatch[1].trim()) {
    domain = domainMatch[1].trim();
  }

  // Prompt for domain if interactive TTY
  if (process.stdin.isTTY) {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    const question = (promptText) => new Promise((resolve) => rl.question(promptText, resolve));
    
    try {
      const domainInput = await question(`Enter your production domain [${domain}]: `);
      if (domainInput.trim()) {
        domain = domainInput.trim();
        envContent = fs.readFileSync(envPath, 'utf8');
        if (envContent.match(/^DOMAIN=/m)) {
          envContent = envContent.replace(/^DOMAIN=.*$/m, `DOMAIN=${domain}`);
        } else {
          envContent += `\nDOMAIN=${domain}\n`;
        }
        if (envContent.match(/^APP_URL=/m)) {
          envContent = envContent.replace(/^APP_URL=.*$/m, `APP_URL=https://${domain}`);
        } else {
          envContent += `\nAPP_URL=https://${domain}\n`;
        }
        fs.writeFileSync(envPath, envContent, 'utf8');
        console.log(`✓ Updated DOMAIN to ${domain}`);
      }
    } finally {
      rl.close();
    }
  } else {
    console.log(`Using domain: ${domain} (non-interactive mode)`);
  }
  console.log('');

  // 3. Build Docker Image
  console.log('[3/5] Building Docker image via docker-compose.prod.yml...');
  try {
    execSync('docker compose -f docker-compose.prod.yml build --no-cache', { stdio: 'inherit' });
  } catch (err) {
    console.error('\n[Error] Docker build failed.');
    process.exit(1);
  }
  console.log('✓ Docker image built successfully.\n');

  // 4. Start Containers
  console.log('[4/5] Starting application and Caddy proxy...');
  try {
    execSync('docker compose -f docker-compose.prod.yml up -d', { stdio: 'inherit' });
  } catch (err) {
    console.error('\n[Error] Failed to start containers.');
    process.exit(1);
  }
  console.log('✓ Containers started.\n');

  // 5. Health Check
  console.log('[5/5] Verifying application health (/api/health)...');
  let healthy = false;
  for (let i = 1; i <= 10; i++) {
    try {
      const res = execSync('curl -s http://localhost:3000/api/health', { encoding: 'utf8' });
      if (res.includes('ok')) {
        healthy = true;
        break;
      }
    } catch {
      // ignore until retry
    }
    console.log(`Attempt ${i}/10: waiting for service response...`);
    await new Promise((r) => setTimeout(r, 3000));
  }

  // Also check Caddy proxy response (HTTP or HTTPS)
  let caddyHealthy = false;
  try {
    const caddyRes = execSync(`curl -s -k -H "Host: ${domain}" https://localhost/api/health`, { encoding: 'utf8' });
    if (caddyRes.includes('ok')) {
      caddyHealthy = true;
    }
  } catch {
    try {
      const caddyHttpRes = execSync(`curl -s -H "Host: ${domain}" http://localhost/api/health`, { encoding: 'utf8' });
      if (caddyHttpRes.includes('ok')) {
        caddyHealthy = true;
      }
    } catch {
      // ignore
    }
  }

  if (healthy) {
    console.log('\n============================================================');
    console.log(' SUCCESS: 2B Media School is running and healthy!');
    console.log('============================================================');
    console.log(`App container internal health: OK`);
    console.log(`Caddy reverse proxy proxy health: ${caddyHealthy ? 'OK' : 'Pending DNS propagation or TLS cert issuance'}`);
    console.log('\nNext steps:');
    console.log(`1. Ensure your DNS A record for '${domain}' points to your VPS public IP.`);
    console.log('2. Visit https://' + domain + '/admin to claim your administrator account.');
    console.log('3. Check container logs with: docker compose -f docker-compose.prod.yml logs -f');
  } else {
    console.error('\n[Warning] Health check did not return OK within 30 seconds.');
    console.error('Check container logs: docker compose -f docker-compose.prod.yml logs app');
  }
}

main().catch((err) => {
  console.error('Deployment script encountered an unexpected error:', err);
  process.exit(1);
});
