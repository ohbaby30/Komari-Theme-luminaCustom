import { parseTimestampMs } from "@/utils/format";

/** 将时间戳统一转为毫秒级 epoch；无法解析时返回 0。 */
export function toTimestamp(value: string | number | undefined): number {
  return parseTimestampMs(value) ?? 0;
}
