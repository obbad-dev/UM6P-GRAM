export function hasPrismaErrorCode(error: unknown, code: string): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === code
  );
}

export function isPrismaWriteConflict(error: unknown): boolean {
  if (hasPrismaErrorCode(error, 'P2034')) {
    return true;
  }

  // The PostgreSQL adapter can surface commit conflicts as a driver error.
  if (!(error instanceof Error) || error.name !== 'DriverAdapterError') {
    return false;
  }

  const { cause } = error;
  return (
    typeof cause === 'object' &&
    cause !== null &&
    'kind' in cause &&
    cause.kind === 'TransactionWriteConflict'
  );
}
