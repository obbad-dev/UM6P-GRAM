import { describe, it, expect, beforeEach } from 'vitest';
import {
  BadRequestException,
  PayloadTooLargeException,
} from '@nestjs/common';
import {
  MAX_POST_FILE_BYTES,
  PostFileValidationPipe,
  type PostUploadedFile,
} from './post-file-validation.pipe.js';

const VALID_JPEG = Buffer.from([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
]);

const VALID_PNG = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, // PNG signature
  0x00, 0x00, 0x00, 0x0d, // IHDR length (13)
  0x49, 0x48, 0x44, 0x52, // IHDR
  0x00, 0x00, 0x00, 0x01, // width: 1
  0x00, 0x00, 0x00, 0x01, // height: 1
  0x08, 0x06, 0x00, 0x00, 0x00, // 8-bit RGBA
  0x1f, 0x15, 0xc4, 0x89, // IHDR CRC
  0x00, 0x00, 0x00, 0x00, // IDAT length (0)
  0x49, 0x44, 0x41, 0x54, // IDAT
  0x00, 0x00, 0x00, 0x00, // IDAT CRC
  0x00, 0x00, 0x00, 0x00, // IEND length (0)
  0x49, 0x45, 0x4e, 0x44, // IEND
  0xae, 0x42, 0x60, 0x82, // IEND CRC
]);

const VALID_PDF = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF\n');

const GIF_BUFFER = Buffer.from(
  'GIF89a\x01\x00\x01\x00\x00\x00\x00;',
  'binary',
);

const SVG_BUFFER = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>');
const XML_SVG_BUFFER = Buffer.from(
  '<?xml version="1.0" encoding="UTF-8"?><svg xmlns="http://www.w3.org/2000/svg"></svg>',
);

function makeFile(
  buffer: Buffer,
  mimetype = 'application/octet-stream',
  size = buffer.length,
): PostUploadedFile {
  return {
    fieldname: 'file',
    originalname: 'upload.bin',
    mimetype,
    size,
    buffer,
  };
}

describe('PostFileValidationPipe', () => {
  let pipe: PostFileValidationPipe;

  beforeEach(() => {
    pipe = new PostFileValidationPipe();
  });

  describe('accepted formats', () => {
    it.each([
      ['JPEG', VALID_JPEG, 'image/jpeg'],
      ['PNG', VALID_PNG, 'image/png'],
      ['PDF', VALID_PDF, 'application/pdf'],
    ])(
      'accepts a genuine %s file and preserves buffer size',
      async (_, buffer, expectedMime) => {
        const result = await pipe.transform(makeFile(buffer, expectedMime));

        expect(result.mimetype).toBe(expectedMime);
        expect(result.size).toBe(buffer.length);
        expect(result.buffer).toBe(buffer);
        expect(result.originalname).toBe('upload.bin');
      },
    );

    it('overrides an incorrect reported MIME type on a genuine PNG with image/png and updates size from buffer', async () => {
      const input = makeFile(VALID_PNG, 'image/jpeg', 999);

      const result = await pipe.transform(input);

      expect(result.mimetype).toBe('image/png');
      expect(result.size).toBe(VALID_PNG.length);
      expect(input.mimetype).toBe('image/jpeg');
    });
  });

  describe('missing and empty files', () => {
    it.each([
      ['undefined file', undefined],
      ['null file', null as unknown as PostUploadedFile],
      [
        'missing buffer',
        { mimetype: 'image/png', size: 0 } as unknown as PostUploadedFile,
      ],
      ['empty buffer', makeFile(Buffer.alloc(0), 'image/png', 0)],
    ])('rejects %s with 400 BadRequestException', async (_, badFile) => {
      await expect(pipe.transform(badFile)).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });
  });

  describe('size boundaries', () => {
    it('exports MAX_POST_FILE_BYTES as 5 MiB (5,242,880 bytes)', () => {
      expect(MAX_POST_FILE_BYTES).toBe(5_242_880);
    });

    it('accepts a valid file of exactly 5 MiB (5,242,880 bytes)', async () => {
      const exactLimitBuffer = Buffer.concat([
        VALID_PNG,
        Buffer.alloc(MAX_POST_FILE_BYTES - VALID_PNG.length),
      ]);
      const result = await pipe.transform(
        makeFile(exactLimitBuffer, 'application/octet-stream', 1),
      );

      expect(result.mimetype).toBe('image/png');
      expect(result.size).toBe(MAX_POST_FILE_BYTES);
    });

    it('rejects a buffer of 5 MiB + 1 byte with 413 PayloadTooLargeException even if reported size is small', async () => {
      const oversizedBuffer = Buffer.concat([
        VALID_PNG,
        Buffer.alloc(MAX_POST_FILE_BYTES + 1 - VALID_PNG.length),
      ]);
      const input = makeFile(oversizedBuffer, 'image/png', 100);

      await expect(pipe.transform(input)).rejects.toBeInstanceOf(
        PayloadTooLargeException,
      );
    });
  });

  describe('unsupported and spoofed formats', () => {
    it('rejects plain text pretending to be an image with 400', async () => {
      const textSpoof = makeFile(
        Buffer.from('Hello, I am totally a PNG image!'),
        'image/png',
      );

      await expect(pipe.transform(textSpoof)).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it.each([
      ['GIF', GIF_BUFFER, 'image/gif'],
      ['GIF disguised as PNG', GIF_BUFFER, 'image/png'],
      ['raw SVG', SVG_BUFFER, 'image/svg+xml'],
      ['XML SVG', XML_SVG_BUFFER, 'image/svg+xml'],
      ['XML SVG disguised as PNG', XML_SVG_BUFFER, 'image/png'],
    ])(
      'rejects unsupported %s format with 400 BadRequestException',
      async (_, buffer, reportedMime) => {
        await expect(
          pipe.transform(makeFile(buffer, reportedMime)),
        ).rejects.toBeInstanceOf(BadRequestException);
      },
    );
  });
});
