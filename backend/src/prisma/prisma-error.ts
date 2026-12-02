/**
 * Checks whether an unknown error carries a specific Prisma error code (e.g. 'P2002', 'P2003').
 */
export function hasPrismaErrorCode(error: unknown, code: string): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === code
  );
}
