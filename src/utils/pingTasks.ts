export type HomepagePingTaskBindings = Record<string, string[]>;
export type HomepageMultiPingNodeTaskIds = Record<string, number[]>;
/** 多线路模式最多展示的线路数。 */
export const HOMEPAGE_MULTI_PING_TASK_COUNT = 6;

const invertedBindingsCache = new WeakMap<HomepagePingTaskBindings, Map<string, number>>();

function parseTaskId(taskId: string) {
  if (!/^\d+$/.test(taskId)) return null;
  const parsed = Number(taskId);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

export function normalizeHomepageMultiPingTaskIds(value: unknown): number[] {
  if (!Array.isArray(value)) return [];

  const normalized: number[] = [];
  for (const raw of value) {
    const taskId =
      typeof raw === "number" && Number.isSafeInteger(raw) && raw > 0
        ? raw
        : typeof raw === "string"
          ? parseTaskId(raw)
          : null;
    if (taskId == null || normalized.includes(taskId)) continue;
    normalized.push(taskId);
    if (normalized.length === HOMEPAGE_MULTI_PING_TASK_COUNT) break;
  }
  return normalized;
}

/** 多线路模式允许选择 1-6 项；空选择不能启用。 */
export function hasHomepageMultiPingTasks(value: unknown): boolean {
  return normalizeHomepageMultiPingTaskIds(value).length > 0;
}

export function normalizeHomepageMultiPingNodeTaskIds(
  value: unknown,
): HomepageMultiPingNodeTaskIds {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }

  const normalized: HomepageMultiPingNodeTaskIds = {};
  const entries = Object.entries(value).sort(([left], [right]) =>
    left.trim().localeCompare(right.trim()),
  );
  for (const [rawUuid, rawTaskIds] of entries) {
    const uuid = rawUuid.trim();
    const taskIds = normalizeHomepageMultiPingTaskIds(rawTaskIds);
    if (!uuid || taskIds.length === 0) continue;
    normalized[uuid] = taskIds;
  }
  return normalized;
}

export function resolveHomepageMultiPingTaskIds(
  clientUuid: string,
  globalTaskIds: number[],
  nodeTaskIds: HomepageMultiPingNodeTaskIds = {},
): number[] {
  const overrideTaskIds = normalizeHomepageMultiPingTaskIds(nodeTaskIds[clientUuid]);
  return overrideTaskIds.length > 0
    ? overrideTaskIds
    : normalizeHomepageMultiPingTaskIds(globalTaskIds);
}

/** 新建单独配置：沿用仍可用的全局线路；一条都没有时取首个可用任务。 */
export function createHomepageMultiPingTaskOverride(
  currentTaskIds: number[] | undefined,
  globalTaskIds: number[],
  availableTaskIds: number[],
): number[] | null {
  if (currentTaskIds) return null;

  const available = new Set(
    availableTaskIds.filter(
      (taskId) => Number.isSafeInteger(taskId) && taskId > 0,
    ),
  );
  const inherited = normalizeHomepageMultiPingTaskIds(
    globalTaskIds.filter((taskId) => available.has(taskId)),
  );
  if (inherited.length > 0) return inherited;
  const [firstAvailable] = available;
  return firstAvailable == null ? null : [firstAvailable];
}

/**
 * 修改单独配置中的一条线路；taskId 为 null 表示移除。
 * 选中已占用的任务时与原位置互换（空槽则移到末尾）；至少保留一条线路。
 */
export function patchHomepageMultiPingTaskOverride(
  taskIds: number[],
  slot: number,
  taskId: number | null,
): number[] {
  if (slot < 0 || slot >= HOMEPAGE_MULTI_PING_TASK_COUNT) return taskIds;
  if (taskId == null) {
    return taskIds.length > 1 ? taskIds.filter((_, index) => index !== slot) : taskIds;
  }
  if (slot >= taskIds.length) {
    return [...taskIds.filter((id) => id !== taskId), taskId];
  }
  const next = [...taskIds];
  const occupiedSlot = next.indexOf(taskId);
  if (occupiedSlot >= 0) next[occupiedSlot] = next[slot];
  next[slot] = taskId;
  return next;
}

export function normalizeHomepagePingTaskBindings(
  value: unknown,
): HomepagePingTaskBindings {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }

  const normalized: HomepagePingTaskBindings = {};
  for (const [taskId, clients] of Object.entries(value)) {
    const numericTaskId = parseTaskId(taskId);
    if (numericTaskId == null || !Array.isArray(clients)) continue;

    const uniqueClients = Array.from(
      new Set(
        clients
          .map((client) => (typeof client === "string" ? client.trim() : ""))
          .filter(Boolean),
      ),
    );
    if (uniqueClients.length === 0) {
      continue;
    }

    const normalizedTaskId = String(numericTaskId);
    normalized[normalizedTaskId] = Array.from(
      new Set([...(normalized[normalizedTaskId] ?? []), ...uniqueClients]),
    );
  }

  return normalized;
}

export function invertHomepagePingTaskBindings(
  bindings: HomepagePingTaskBindings,
): Map<string, number> {
  const cached = invertedBindingsCache.get(bindings);
  if (cached) return cached;

  const selectedTaskByClient = new Map<string, number>();
  const entries = Object.entries(normalizeHomepagePingTaskBindings(bindings)).sort(
    ([left], [right]) => Number(left) - Number(right),
  );

  for (const [taskId, clients] of entries) {
    const numericTaskId = parseTaskId(taskId);
    if (numericTaskId == null) continue;
    for (const client of clients) {
      if (!selectedTaskByClient.has(client)) {
        selectedTaskByClient.set(client, numericTaskId);
      }
    }
  }

  invertedBindingsCache.set(bindings, selectedTaskByClient);
  return selectedTaskByClient;
}

export function hasHomepagePingTaskBinding(
  clientUuid: string,
  bindings: HomepagePingTaskBindings,
): boolean {
  return Boolean(clientUuid) && invertHomepagePingTaskBindings(bindings).has(clientUuid);
}

export function resolveHomepagePingSelections(
  clientUuids: string[],
  bindings: HomepagePingTaskBindings,
  multiTaskIds: number[] = [],
  nodeMultiTaskIds: HomepageMultiPingNodeTaskIds = {},
) {
  const singleTaskByClient = invertHomepagePingTaskBindings(bindings);
  const singleTaskIdsByClient = new Map<string, number[]>();
  const multiTaskIdsByClient = new Map<string, number[]>();

  for (const uuid of clientUuids) {
    if (!uuid) continue;
    const selectedTaskIds = resolveHomepageMultiPingTaskIds(
      uuid,
      multiTaskIds,
      nodeMultiTaskIds,
    );
    if (selectedTaskIds.length > 0) {
      multiTaskIdsByClient.set(uuid, selectedTaskIds);
      continue;
    }
    const singleTaskId = singleTaskByClient.get(uuid);
    if (singleTaskId != null) singleTaskIdsByClient.set(uuid, [singleTaskId]);
  }

  const requestedTaskIdsByClient = new Map([
    ...singleTaskIdsByClient,
    ...multiTaskIdsByClient,
  ]);

  return {
    singleTaskIdsByClient,
    multiTaskIdsByClient,
    requestedTaskIdsByClient,
  };
}
