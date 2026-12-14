/*
  Warnings:

  - Changed the type of `school` on the `User` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- CreateEnum
CREATE TYPE "School" AS ENUM ('ABS', 'CC', 'EMINES', 'FGSES', 'SAP_PLUS_D', 'SHBM', 'MAHIR_CENTER', 'FMS', 'ISSB_P', 'AAIT', 'IPDE', 'IST_AND_I', 'ESAFE', 'SCHOOL_1337', 'SCI');

-- AlterTable
ALTER TABLE "User" DROP COLUMN "school",
ADD COLUMN     "school" "School" NOT NULL;
