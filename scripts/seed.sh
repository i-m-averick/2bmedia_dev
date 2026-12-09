#!/usr/bin/env bash
set -euo pipefail
npx tsx -e "import { initSchema } from './server/db.ts'; import { seedInitialData } from './server/seed.ts'; initSchema(); seedInitialData(); console.log('Seeded.');"
