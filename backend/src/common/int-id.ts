export const INT_MAX = 2_147_483_647;

export function isValidIntId(id: unknown): id is number {
  return (
    typeof id === 'number' &&
    Number.isInteger(id) &&
    id >= 1 &&
    id <= INT_MAX
  );
}
