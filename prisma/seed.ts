import "dotenv/config";
import { config } from "dotenv";
config({ path: ".env.local", override: false });

import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";

const connectionString = (process.env.DATABASE_URL1 ?? process.env.DIRECT_URL ?? process.env.DATABASE_URL)?.trim();
if (!connectionString) {
  throw new Error("DATABASE_URL or DIRECT_URL must be set.");
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

async function main() {
  const email = process.env.OWNER_EMAIL?.trim().toLowerCase();
  const password = process.env.OWNER_PASSWORD;

  if (!email || !password) {
    throw new Error("OWNER_EMAIL and OWNER_PASSWORD must be set in .env");
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const owner = await prisma.user.upsert({
    where: { email },
    update: {
      passwordHash,
      role: "PLATFORM_OWNER",
      isActive: true,
    },
    create: {
      name: "Platform Owner",
      email,
      passwordHash,
      role: "PLATFORM_OWNER",
      tenantId: null,
      isActive: true,
    },
  });

  console.log(`Seeded PLATFORM_OWNER: ${owner.email} (${owner.id})`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
