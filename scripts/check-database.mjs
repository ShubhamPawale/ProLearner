import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

try {
  await prisma.$connect();
  const count = await prisma.subject.count();
  console.log(`OK — connected to MySQL. Subjects in database: ${count}`);
  if (count === 0) {
    console.log("Tip: run npm run db:seed to load demo courses.");
  }
  process.exit(0);
} catch (e) {
  console.error("\nDatabase connection failed.\n");
  if (e instanceof Error) {
    console.error(e.message);
  } else {
    console.error(e);
  }
  console.error(
    "\nFix: set DATABASE_URL in .env, e.g.\n" +
      '  DATABASE_URL="mysql://root:YOUR_PASSWORD@localhost:3306/lms"\n' +
      "Then: npm run db:deploy && npm run db:seed\n",
  );
  process.exit(1);
} finally {
  await prisma.$disconnect();
}
