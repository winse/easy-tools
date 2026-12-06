/**
 * @jest-environment node
 */
import reducer, {
  actions,
  DEFAULT_PAGE_SETTING,
  ImageFile,
  ImageToPdfState,
} from "./imageToPdfSlice";

function makeItem(id: string): ImageFile {
  return {
    id,
    file: { name: `${id}.png`, type: "image/png", size: 1, lastModified: 0 } as File,
    rotation: 0,
  };
}

describe("imageToPdfSlice", () => {
  const baseState: ImageToPdfState = {
    files: [makeItem("A"), makeItem("B"), makeItem("C")],
    sortOrder: "ASC",
    outputType: "ALL",
    pageSetting: { ...DEFAULT_PAGE_SETTING },
  };

  test("reorder moving forward adjusts index for splice shift", () => {
    const s1 = reducer(baseState, actions.reorder({ oldIndex: 0, newIndex: 1 }));
    expect(s1.files.map((f) => f.id)).toEqual(["A", "B", "C"]);

    const s2 = reducer(baseState, actions.reorder({ oldIndex: 0, newIndex: 2 }));
    expect(s2.files.map((f) => f.id)).toEqual(["B", "A", "C"]);

    const s3 = reducer(baseState, actions.reorder({ oldIndex: 0, newIndex: 3 }));
    expect(s3.files.map((f) => f.id)).toEqual(["B", "C", "A"]);
  });

  test("reorder moving backward inserts at target index", () => {
    const s1 = reducer(baseState, actions.reorder({ oldIndex: 2, newIndex: 0 }));
    expect(s1.files.map((f) => f.id)).toEqual(["C", "A", "B"]);

    const s2 = reducer(baseState, actions.reorder({ oldIndex: 2, newIndex: 1 }));
    expect(s2.files.map((f) => f.id)).toEqual(["A", "C", "B"]);
  });

  test("moveBy moves items left/right and ignores out-of-bounds moves", () => {
    const movedRight = reducer(baseState, actions.moveBy({ index: 0, delta: 1 }));
    expect(movedRight.files.map((f) => f.id)).toEqual(["B", "A", "C"]);

    const movedLeft = reducer(baseState, actions.moveBy({ index: 2, delta: -1 }));
    expect(movedLeft.files.map((f) => f.id)).toEqual(["A", "C", "B"]);

    const noop = reducer(baseState, actions.moveBy({ index: 0, delta: -1 }));
    expect(noop.files.map((f) => f.id)).toEqual(["A", "B", "C"]);
  });

  test("rotate cycles 0 -> 90 -> 180 -> 270 -> 0", () => {
    let state: ImageToPdfState = baseState;
    for (const expected of [90, 180, 270, 0]) {
      state = reducer(state, actions.rotate("A"));
      expect(state.files[0].rotation).toBe(expected);
    }
  });
});
