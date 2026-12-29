type AnyPrisma = any;

declare global {
  // eslint-disable-next-line no-var
  var __challan_prisma: AnyPrisma | undefined;
}

function makeStub(): AnyPrisma {
  return new Proxy(
    {},
    {
      get() {
        return async () => {
          throw new Error("Prisma unavailable on edge");
        };
      },
    },
  );
}

export function getPrisma(): AnyPrisma {
  if (globalThis.__challan_prisma) return globalThis.__challan_prisma;

  try {
    const url =
      process.env.DATABASE_URL ??
      process.env.DATABASE_URL1 ??
      process.env.DIRECT_URL;
    if (!url || url.includes("dummy") || process.env.CF_PAGES === "1") {
      globalThis.__challan_prisma = makeStub();
      return globalThis.__challan_prisma;
    }

    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { PrismaClient } = require("@prisma/client");
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { PrismaPg } = require("@prisma/adapter-pg");
    const adapter = new PrismaPg({ connectionString: url });
    globalThis.__challan_prisma = new PrismaClient({ adapter });
    return globalThis.__challan_prisma;
  } catch {
    globalThis.__challan_prisma = makeStub();
    return globalThis.__challan_prisma;
  }
}

export const prisma: AnyPrisma = new Proxy(
  {},
  {
    get(_target, prop) {
      const client = getPrisma();
      return client[prop];
    },
  },
);

export default prisma;
