type AnyPrisma = any;

declare global {
  // eslint-disable-next-line no-var
  var __challan_prisma: AnyPrisma | undefined;
}

export const prisma: AnyPrisma = new Proxy(
  {},
  {
    get() {
      return async () => {
        throw new Error("Prisma unavailable on edge");
      };
    },
  },
);

export default prisma;
