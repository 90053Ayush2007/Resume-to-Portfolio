import multer from 'multer';
import { env } from '../config/env.js';
import { AppError } from './errorHandler.js';

export const uploadPdfMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.maxPdfSizeBytes,
    files: 1,
  },
}).single('resume');

/**
 * Validates that an uploaded file is non-empty and carries the PDF magic
 * signature (`%PDF-`) rather than relying solely on filename or MIME header.
 */
export function assertValidPdfUpload(file: Express.Multer.File | undefined): Express.Multer.File {
  if (!file) {
    throw new AppError(
      400,
      'MISSING_FILE',
      'Please attach a PDF resume file under the "resume" form field.'
    );
  }

  if (!file.buffer || file.buffer.length === 0) {
    throw new AppError(400, 'EMPTY_FILE', 'The uploaded file is empty.');
  }

  const hasPdfExtension = file.originalname.toLowerCase().endsWith('.pdf');
  const isAllowedMime =
    file.mimetype === 'application/pdf' ||
    file.mimetype === 'application/x-pdf' ||
    (file.mimetype === 'application/octet-stream' && hasPdfExtension);

  if (!hasPdfExtension && !isAllowedMime) {
    throw new AppError(
      415,
      'UNSUPPORTED_FILE_TYPE',
      'Only PDF files (.pdf) are supported. Please export your resume as a PDF and try again.'
    );
  }

  // PDF spec permits leading junk/BOM within the first 1024 bytes before %PDF-
  const headerSlice = file.buffer.subarray(0, 1024).toString('latin1');
  if (!headerSlice.includes('%PDF-')) {
    throw new AppError(
      415,
      'INVALID_PDF_SIGNATURE',
      'This file does not appear to be a valid PDF document. Please upload an authentic text-based PDF.'
    );
  }

  return file;
}
