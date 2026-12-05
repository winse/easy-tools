/**
 * @jest-environment node
 */
import reducer, {
  actions,
  ImageFile,
  ImageToPdfState,
  PageSetting,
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
    pageSetting: new PageSetting(),
  };

  test("reorder moving forward adjusts index for splice shift", () => {
    // Drag A (0) to left of B (newIndex=1) -> stays [A, B, C]
    const s1 = reducer(baseState, actions.reorder({ oldIndex: 0, newIndex: 1 }));
    expect(s1.files.map((f) => f.id)).toEqual(["A", "B", "C"]);

    // Drag A (0) to right of B (newIndex=2) -> [B, A, C]
    const s2 = reducer(baseState, actions.reorder({ oldIndex: 0, newIndex: 2 }));
    expect(s2.files.map((f) => f.id)).toEqual(["B", "A", "C"]);

    // Drag A (0) to right of C (newIndex=3) -> [B, C, A]
    const s3 = reducer(baseState, actions.reorder({ oldIndex: 0, newIndex: 3 }));
    expect(s3.files.map((f) => f.id)).toEqual(["B", "C", "A"]);
  });

  test("reorder moving backward inserts at target index", () => {
    // Drag C (2) to left of A (newIndex=0) -> [C, A, B]
    const s1 = reducer(baseState, actions.reorder({ oldIndex: 2, newIndex: 0 }));
    expect(s1.files.map((f) => f.id)).toEqual(["C", "A", "B"]);

    // Drag C (2) to right of A (newIndex=1) -> [A, C, B]
    const s2 = reducer(baseState, actions.reorder({ oldIndex: 2, newIndex: 1 }));
    expect(s2.files.map((f) => f.id)).toEqual(["A", "C", "B"]);
  });

  test("rotate cycles 0 -> 90 -> 180 -> 270 -> 0", () => {
    let state: ImageToPdfState = baseState;
    for (const expected of [90, 180, 270, 0]) {
      state = reducer(state, actions.rotate("A"));
      expect(state.files[0].rotation).toBe(expected);
    }
  });
});
