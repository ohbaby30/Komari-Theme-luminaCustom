import { describe, expect, it } from "vitest";
import {
  createHomepageMultiPingTaskOverride,
  normalizeHomepageMultiPingNodeTaskIds,
  normalizeHomepageMultiPingTaskIds,
  invertHomepagePingTaskBindings,
  hasHomepagePingTaskBinding,
  normalizeHomepagePingTaskBindings,
  patchHomepageMultiPingTaskOverride,
  resolveHomepagePingSelections,
  resolveHomepageMultiPingTaskIds,
} from "@/utils/pingTasks";

describe("homepage ping task bindings", () => {
  it("accepts only positive decimal safe integers", () => {
    expect(
      normalizeHomepagePingTaskBindings({
        "1e3": ["exponent"],
        "1.5": ["fraction"],
        "0x10": ["hex"],
        "9007199254740992": ["unsafe"],
        "42": ["valid"],
      }),
    ).toEqual({ "42": ["valid"] });
  });

  it("merges IDs that normalize to the same decimal integer", () => {
    expect(
      normalizeHomepagePingTaskBindings({
        "01": ["node-a", "node-b"],
        "1": ["node-b", "node-c"],
      }),
    ).toEqual({ "1": ["node-b", "node-c", "node-a"] });
  });

  it("inverts normalized bindings and gives the lowest task ID precedence", () => {
    expect(
      invertHomepagePingTaskBindings({
        "02": ["node-a"],
        "1": ["node-a", "node-b"],
      }),
    ).toEqual(
      new Map([
        ["node-a", 1],
        ["node-b", 1],
      ]),
    );
  });

  it("reuses the inverted binding index for a stable bindings object", () => {
    const bindings = { "8": ["node-a"], "9": ["node-b"] };
    expect(invertHomepagePingTaskBindings(bindings)).toBe(
      invertHomepagePingTaskBindings(bindings),
    );
  });

  it("reports a binding before overview data has loaded", () => {
    const bindings = { "8": ["node-a"], "9": ["node-b"] };
    expect(hasHomepagePingTaskBinding("node-a", bindings)).toBe(true);
    expect(hasHomepagePingTaskBinding("node-c", bindings)).toBe(false);
  });

  it("normalizes the global six-task selection in display order", () => {
    expect(normalizeHomepageMultiPingTaskIds(["3", 1, 3, 2, 4, 5, 6, 7])).toEqual([3, 1, 2, 4, 5, 6]);
  });

  it("keeps non-empty per-node overrides of up to six tasks", () => {
    expect(
      normalizeHomepageMultiPingNodeTaskIds({
        " node-a ": [3, 1, 2],
        "node-b": [1, 1, 2],
        "node-c": ["4", "5", "6", "7", "8", "9", "10"],
        "node-d": [],
        "": [1, 2, 3],
      }),
    ).toEqual({
      "node-a": [3, 1, 2],
      "node-b": [1, 2],
      "node-c": [4, 5, 6, 7, 8, 9],
    });
  });

  it("prefers a node override and otherwise inherits the global order", () => {
    const overrides = { "node-a": [7, 8, 9] };
    expect(resolveHomepageMultiPingTaskIds("node-a", [1, 2, 3], overrides)).toEqual([
      7, 8, 9,
    ]);
    expect(resolveHomepageMultiPingTaskIds("node-b", [1, 2, 3], overrides)).toEqual([
      1, 2, 3,
    ]);
  });

  it("initializes an override from the usable global lines without replacing an existing one", () => {
    expect(
      createHomepageMultiPingTaskOverride(undefined, [1, 2, 3], [2, 3, 4, 5]),
    ).toEqual([2, 3]);
    expect(createHomepageMultiPingTaskOverride(undefined, [1], [4, 5])).toEqual([4]);
    expect(createHomepageMultiPingTaskOverride([4], [1, 2, 3], [1, 2, 3, 4])).toBeNull();
    expect(createHomepageMultiPingTaskOverride(undefined, [1, 2, 3], [])).toBeNull();
  });

  it("adds, swaps and removes override lines while keeping between one and six", () => {
    expect(patchHomepageMultiPingTaskOverride([1, 2], 2, 3)).toEqual([1, 2, 3]);
    expect(patchHomepageMultiPingTaskOverride([1, 2], 2, 1)).toEqual([2, 1]);
    expect(patchHomepageMultiPingTaskOverride([1, 2, 3], 0, 3)).toEqual([3, 2, 1]);
    expect(patchHomepageMultiPingTaskOverride([1, 2, 3], 1, 9)).toEqual([1, 9, 3]);
    expect(patchHomepageMultiPingTaskOverride([1, 2, 3], 1, null)).toEqual([1, 3]);
    expect(patchHomepageMultiPingTaskOverride([1], 0, null)).toEqual([1]);
    expect(patchHomepageMultiPingTaskOverride([1, 2, 3, 4, 5, 6], 6, 7)).toEqual([
      1, 2, 3, 4, 5, 6,
    ]);
  });

  it("uses multi-ping when available and falls back to each node's single binding", () => {
    const multiSelections = resolveHomepagePingSelections(
      ["node-a", "node-b"],
      { "8": ["node-a"], "9": ["node-b"] },
      [3, 1, 2, 4, 5, 6],
    );

    expect(multiSelections.singleTaskIdsByClient).toEqual(new Map());
    expect(multiSelections.multiTaskIdsByClient).toEqual(
      new Map([
        ["node-a", [3, 1, 2, 4, 5, 6]],
        ["node-b", [3, 1, 2, 4, 5, 6]],
      ]),
    );
    expect(multiSelections.requestedTaskIdsByClient).toEqual(
      multiSelections.multiTaskIdsByClient,
    );

    const partialMultiSelections = resolveHomepagePingSelections(
      ["node-a", "node-b"],
      { "8": ["node-a"], "9": ["node-b"] },
      [3, 1],
    );
    expect(partialMultiSelections.singleTaskIdsByClient).toEqual(new Map());
    expect(partialMultiSelections.multiTaskIdsByClient).toEqual(
      new Map([
        ["node-a", [3, 1]],
        ["node-b", [3, 1]],
      ]),
    );

    const singleSelections = resolveHomepagePingSelections(
      ["node-a", "node-b"],
      { "8": ["node-a"], "9": ["node-b"] },
    );
    expect(singleSelections.singleTaskIdsByClient).toEqual(
      new Map([
        ["node-a", [8]],
        ["node-b", [9]],
      ]),
    );
    expect(singleSelections.multiTaskIdsByClient).toEqual(new Map());
    expect(singleSelections.requestedTaskIdsByClient).toEqual(
      singleSelections.singleTaskIdsByClient,
    );

    const mixedSelections = resolveHomepagePingSelections(
      ["node-a", "node-b"],
      { "8": ["node-a"], "9": ["node-b"] },
      [],
      { "node-a": [3, 1] },
    );
    expect(mixedSelections.multiTaskIdsByClient).toEqual(
      new Map([["node-a", [3, 1]]]),
    );
    expect(mixedSelections.singleTaskIdsByClient).toEqual(
      new Map([["node-b", [9]]]),
    );
  });
});
