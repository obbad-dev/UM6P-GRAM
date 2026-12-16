import {
  BadRequestException,
  FileTypeValidator,
  Injectable,
  PayloadTooLargeException,
  type PipeTransform,
} from '@nestjs/common';

export const MAX_POST_FILE_BYTES = 5 * 1024 * 1024;

const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'application/pdf',
];

const ALLOWED_MIME_REGEX = new RegExp(`^(${ALLOWED_MIME_TYPES.join('|')})$`);

export interface PostUploadedFile {
  fieldname?: string;
  originalname?: string;
  encoding?: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

@Injectable()
export class PostFileValidationPipe implements PipeTransform {
  private readonly fileTypeValidator = new FileTypeValidator({
    fileType: ALLOWED_MIME_REGEX,
    skipMagicNumbersValidation: false,
    fallbackToMimetype: false,
    overrideMimeType: true,
  });

  async transform(file: PostUploadedFile | undefined): Promise<PostUploadedFile | undefined> {
    
    if (!file) {
      return undefined;
    }

    if (!Buffer.isBuffer(file.buffer) || file.buffer.length === 0) {
      throw new BadRequestException('File is required');
    }

    if (file.buffer.length > MAX_POST_FILE_BYTES) {
      throw new PayloadTooLargeException('File exceeds 5 MiB limit');
    }

    const acceptedFile: PostUploadedFile = {
      ...file,
      mimetype: file.mimetype || '',
      size: file.buffer.length,
    };

    const isValid = await this.fileTypeValidator.isValid(acceptedFile);
    if (!isValid) {
      throw new BadRequestException(
        'Only JPEG, PNG, and PDF files are allowed',
      );
    }

    return acceptedFile;
  }
}
