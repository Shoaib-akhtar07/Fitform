import { describe, expect, it } from "vitest";
import { DEFAULT_APP_DATA, loadAppData, saveAppData, STORAGE_KEY } from "./storage.js";

function createStorage(initialValue = null) {
  const values = new Map(initialValue === null ? [] : [[STORAGE_KEY, initialValue]]);
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    inspect: (key) => values.get(key),
  };
}

describe("versioned local storage", () => {
  it("returns an empty versioned data shape for a new browser", () => {
    const result = loadAppData(createStorage());
    expect(result.error).toBeNull();
    expect(result.data).toEqual(DEFAULT_APP_DATA);
  });

  it("round-trips validated app data", () => {
    const storage = createStorage();
    const data = {
      ...DEFAULT_APP_DATA,
      settings: { ...DEFAULT_APP_DATA.settings, voiceFeedbackEnabled: false },
    };

    saveAppData(data, storage);
    expect(loadAppData(storage).data).toEqual(data);
  });

  it("continues to accept preferences saved before the warm theme", () => {
    const legacyData = {
      ...DEFAULT_APP_DATA,
      settings: { ...DEFAULT_APP_DATA.settings, theme: "dark" },
    };
    const storage = createStorage(JSON.stringify(legacyData));

    expect(loadAppData(storage).data.settings.theme).toBe("dark");
    expect(loadAppData(storage).error).toBeNull();
  });

  it("keeps corrupted data untouched and reports a recovery warning", () => {
    const storage = createStorage("{not-json");
    const result = loadAppData(storage);
    expect(result.error).toMatch(/could not read local storage/i);
    expect(storage.inspect(STORAGE_KEY)).toBe("{not-json");
  });

  it("rejects invalid data before it can be written", () => {
    const storage = createStorage();
    expect(() => saveAppData({ version: 99 }, storage)).toThrow(/validation/i);
    expect(storage.inspect(STORAGE_KEY)).toBeUndefined();
  });
});
