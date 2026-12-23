import { createContext, useCallback, useContext, useState } from "react";
import { AppDataSchema, SavedPlanSchema, WorkoutRecordSchema } from "@fitform/contracts";
import { useAuth } from "./useAuth.js";
import { STORAGE_KEY, loadAppData, saveAppData } from "../services/storage/storage.js";

const AppDataContext = createContext(null);

export function AppDataProvider({ children }) {
  const { role, username } = useAuth();
  return (
    <ProfileData
      key={username}
      storageKey={role === "admin" ? STORAGE_KEY : STORAGE_KEY + "." + username}
    >
      {children}
    </ProfileData>
  );
}
function ProfileData({ children, storageKey }) {
  const [initialState] = useState(() => loadAppData(undefined, storageKey));
  const [data, setData] = useState(initialState.data);
  const [storageMessage, setStorageMessage] = useState(initialState.error);

  const updateData = useCallback(
    (update) => {
      const next = update(data);
      const validation = AppDataSchema.safeParse(next);
      if (!validation.success) {
        setStorageMessage("The requested change did not pass data validation.");
        return false;
      }

      let persisted = true;
      try {
        saveAppData(validation.data, undefined, storageKey);
        setStorageMessage(null);
      } catch {
        persisted = false;
        setStorageMessage("Browser storage is unavailable. Changes are temporary to this tab.");
      }

      setData(validation.data);
      return persisted;
    },
    [data, storageKey],
  );

  const addWorkout = useCallback(
    (workout) => {
      const result = WorkoutRecordSchema.safeParse(workout);
      if (!result.success) {
        setStorageMessage("This workout summary was not saved because its data is invalid.");
        return false;
      }

      return updateData((current) => ({
        ...current,
        workouts: [result.data, ...current.workouts].slice(0, 500),
      }));
    },
    [updateData],
  );

  const removeWorkout = useCallback(
    (workoutId) =>
      updateData((current) => ({
        ...current,
        workouts: current.workouts.filter((workout) => workout.id !== workoutId),
      })),
    [updateData],
  );

  const clearWorkouts = useCallback(
    () => updateData((current) => ({ ...current, workouts: [] })),
    [updateData],
  );

  const savePlan = useCallback(
    (savedPlan) => {
      const result = SavedPlanSchema.safeParse(savedPlan);
      if (!result.success) {
        setStorageMessage("This workout plan was not saved because its data is invalid.");
        return false;
      }

      return updateData((current) => ({
        ...current,
        savedPlans: [
          result.data,
          ...current.savedPlans.filter((plan) => plan.id !== result.data.id),
        ].slice(0, 50),
      }));
    },
    [updateData],
  );

  const removePlan = useCallback(
    (planId) =>
      updateData((current) => ({
        ...current,
        savedPlans: current.savedPlans.filter((plan) => plan.id !== planId),
      })),
    [updateData],
  );

  const updateSettings = useCallback(
    (settings) => updateData((current) => ({ ...current, settings })),
    [updateData],
  );

  const dismissStorageMessage = useCallback(() => setStorageMessage(null), []);

  const value = {
    data,
    storageMessage,
    dismissStorageMessage,
    addWorkout,
    removeWorkout,
    clearWorkouts,
    savePlan,
    removePlan,
    updateSettings,
  };

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData() {
  const context = useContext(AppDataContext);
  if (!context) {
    throw new Error("useAppData must be used within an AppDataProvider.");
  }

  return context;
}
