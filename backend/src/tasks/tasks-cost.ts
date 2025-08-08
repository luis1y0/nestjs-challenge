export function computeTaskCost(
  createdAt: Date,
  updatedAt: Date,
  status: 'activa' | 'terminada',
): number {
  const end = status === 'terminada' ? updatedAt : new Date();
  const ms = end.getTime() - new Date(createdAt).getTime();
  const secs = Math.max(0, ms / 1000);
  return secs;
}
