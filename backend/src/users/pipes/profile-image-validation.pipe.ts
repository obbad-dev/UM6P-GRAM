import { Injectable, BadRequestException } from '@nestjs/common';
import { PostFileValidationPipe, PostUploadedFile } from '../../posts/pipes/post-file-validation.pipe.js';

@Injectable()
export class ProfileImageValidationPipe extends PostFileValidationPipe {
    override async transform(file: PostUploadedFile | undefined): Promise<PostUploadedFile | undefined> {
        const acceptedFile = await super.transform(file);
        if (acceptedFile === undefined) {
           return undefined;
        }
        if (acceptedFile.mimetype !== 'image/jpeg' && acceptedFile.mimetype !== 'image/png') {
            throw new BadRequestException('Only JPEG and PNG files are allowed for profile images');
        }
        return acceptedFile;
    }
}
