// Mock task progress — Convex kaldırıldı, gösterimlik site
export async function reportTaskProgress(
  _userId: string,
  _conditionOrUpdates: string | Array<{ condition: string; increment?: number; absoluteValue?: number }>,
  _increment?: number,
  _absoluteValue?: number
): Promise<void> {
  // Demo mod: sunucu çağrısı yok
  return Promise.resolve();
}