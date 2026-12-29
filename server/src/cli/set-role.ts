import "dotenv/config";
import { PrismaService } from "../prisma/prisma.service";

/**
 * Prosedur backend untuk menetapkan role admin. Tidak ada endpoint HTTP untuk ini.
 * Pemakaian: npm run admin:set-role -- <email> <ADMIN|USER>
 */
async function main() {
  const [rawEmail, rawRole = "ADMIN"] = process.argv.slice(2);
  const email = rawEmail?.trim().toLowerCase();
  const role = rawRole.toUpperCase();
  if (!email || (role !== "ADMIN" && role !== "USER")) {
    console.error("Pemakaian: npm run admin:set-role -- <email> <ADMIN|USER>");
    process.exitCode = 1;
    return;
  }

  const db = new PrismaService();
  try {
    const { count } = await db.user.updateMany({ where: { email }, data: { role } });
    if (count === 0) {
      console.error("Akun dengan email tersebut tidak ditemukan.");
      process.exitCode = 1;
    } else {
      console.log(`Role akun ${email} sekarang ${role}.`);
    }
  } finally {
    await db.$disconnect();
  }
}

void main();
