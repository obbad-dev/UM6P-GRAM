-- DropForeignKey
ALTER TABLE "Upload" DROP CONSTRAINT "Upload_postId_fkey";

-- AddForeignKey
ALTER TABLE "Upload" ADD CONSTRAINT "Upload_postId_fkey" FOREIGN KEY ("postId") REFERENCES "Post"("id") ON DELETE CASCADE ON UPDATE CASCADE;
