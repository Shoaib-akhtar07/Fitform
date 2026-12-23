import { AppDataSchema } from "@fitform/contracts";

export const STORAGE_KEY = "fitform.app-data";
export const CURRENT_DATA_VERSION = 1;

export const DEFAULT_APP_DATA = Object.freeze({
  version: CURRENT_DATA_VERSION,
  workouts: [],
  savedPlans: [],
  settings: {
    voiceFeedbackEnabled: true,
    theme: "warm",
  },
});

function createEmptyAppData() {
  return {
    version: CURRENT_DATA_VERSION,
    workouts: [],
    savedPlans: [],
    settings: { ...DEFAULT_APP_DATA.settings },
  };
}

export function loadAppData(storage, key = STORAGE_KEY) {
  try {
    const raw = (storage ?? globalThis.localStorage).getItem(key);
    if (raw === null) {
      return { data: createEmptyAppData(), error: null };
    }

    const parsed = JSON.parse(raw);
    const result = AppDataSchema.safeParse(parsed);
    if (!result.success) {
      return {
        data: createEmptyAppData(),
        error: "Saved FitForm data is invalid. The original data was left untouched.",
      };
    }

    return { data: result.data, error: null };
  } catch {
    return {
      data: createEmptyAppData(),
      error: "FitForm could not read local storage. Changes may not persist in this browser.",
    };
  }
}

export function saveAppData(data, storage, key = STORAGE_KEY) {
  const result = AppDataSchema.safeParse(data);
  if (!result.success) {
    throw new Error("FitForm data did not pass storage validation.");
  }

  (storage ?? globalThis.localStorage).setItem(key, JSON.stringify(result.data));
}
