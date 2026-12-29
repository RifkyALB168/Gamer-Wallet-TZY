-- Akun lama dari tahap Wishlist dibuat tanpa email/password sehingga tidak bisa login.
-- Hapus terlebih dahulu agar kolom wajib dapat ditambahkan. Item wishlist ikut terhapus (ON DELETE CASCADE).
-- Database production belum berisi data saat migrasi ini dibuat.
DELETE FROM "User";

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('USER', 'ADMIN');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "email" VARCHAR(254) NOT NULL,
ADD COLUMN     "passwordHash" VARCHAR(255) NOT NULL,
ADD COLUMN     "role" "Role" NOT NULL DEFAULT 'USER',
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
