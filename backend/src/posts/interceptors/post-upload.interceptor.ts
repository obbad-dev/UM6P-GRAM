import { FileInterceptor } from '@nestjs/platform-express';
import { MAX_POST_FILE_BYTES } from '../pipes/post-file-validation.pipe.js';

export const PostUploadInterceptor = FileInterceptor('file', {
  limits: {
    fileSize: MAX_POST_FILE_BYTES,
    files: 1,
    fields: 1,
    parts: 2,
  },
});
