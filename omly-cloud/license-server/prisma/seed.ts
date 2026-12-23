import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { env } from '../src/lib/env.js';

/**
 * Idempotent seed: upserts the four standard plans and the super-admin.
 * Safe to run repeatedly (uses upsert on unique keys).
 *
 * Run with: npm run prisma:seed
 */
const prisma = new PrismaClient();

const PLANS = [
  { key: 'client_free', name: 'Client Free', deviceLimit: 3, dailyMinutes: null, priceAed: null, period: null },
  { key: 'daily_free', name: 'Daily Free', deviceLimit: 1, dailyMinutes: 60, priceAed: null, period: null },
  { key: 'basic', name: 'Basic', deviceLimit: 2, dailyMinutes: null, priceAed: 29, period: 'month' as const },
  { key: 'pro', name: 'Pro', deviceLimit: 5, dailyMinutes: null, priceAed: 79, period: 'month' as const },
];

async function main() {
  // --- Plans ---
  for (const p of PLANS) {
    await prisma.plan.upsert({
      where: { key: p.key },
      create: {
        key: p.key,
        name: p.name,
        deviceLimit: p.deviceLimit,
        dailyMinutes: p.dailyMinutes,
        priceAed: p.priceAed,
        period: p.period,
        active: true,
      },
      update: {
        name: p.name,
        deviceLimit: p.deviceLimit,
        dailyMinutes: p.dailyMinutes,
        priceAed: p.priceAed,
        period: p.period,
      },
    });
    console.log(`  plan upserted: ${p.key}`);
  }

  // --- Super-admin ---
  if (!env.SUPER_ADMIN_PASSWORD) {
    console.warn('  SUPER_ADMIN_PASSWORD not set — skipping super-admin seed.');
  } else {
    const passwordHash = await bcrypt.hash(env.SUPER_ADMIN_PASSWORD, env.BCRYPT_ROUNDS);
    const email = env.SUPER_ADMIN_EMAIL.toLowerCase();
    await prisma.admin.upsert({
      where: { email },
      create: { name: env.SUPER_ADMIN_NAME, email, passwordHash, role: 'super' },
      // Keep role=super; refresh name + password so the env stays the source of truth.
      update: { name: env.SUPER_ADMIN_NAME, passwordHash, role: 'super' },
    });
    console.log(`  super-admin upserted: ${email}`);
  }

  console.log('Seed complete.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
