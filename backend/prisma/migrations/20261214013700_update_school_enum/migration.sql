/*
  Warnings:

  - The values [EMINES,SAP_PLUS_D,MAHIR_CENTER,FMS,ISSB_P,AAIT,IPDE,IST_AND_I,ESAFE] on the enum `School` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "School_new" AS ENUM ('ABS', 'CC', 'FGSES', 'SCHOOL_1337', 'SCI', 'SHBM', 'SASE', 'PPS', 'ISE');
ALTER TABLE "User" ALTER COLUMN "school" TYPE "School_new" USING ("school"::text::"School_new");
ALTER TYPE "School" RENAME TO "School_old";
ALTER TYPE "School_new" RENAME TO "School";
DROP TYPE "public"."School_old";
COMMIT;
