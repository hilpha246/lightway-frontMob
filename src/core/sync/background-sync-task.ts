import * as TaskManager from 'expo-task-manager';
import * as BackgroundTask from 'expo-background-task';
import { SyncEngine } from './sync-engine';

export const BACKGROUND_SYNC_TASK_NAME = 'LIGHTWAY_BACKGROUND_SYNC_TASK';

let activeSyncEngine: SyncEngine | null = null;

export function registerSyncEngineForBackground(engine: SyncEngine): void {
  activeSyncEngine = engine;
}

// Définition en portée globale (exigence Expo Background Task)
TaskManager.defineTask(BACKGROUND_SYNC_TASK_NAME, async () => {
  if (!activeSyncEngine) {
    return BackgroundTask.BackgroundTaskResult.Failed;
  }

  try {
    const result = await activeSyncEngine.flush();
    if (result.ok) {
      return BackgroundTask.BackgroundTaskResult.Success;
    }
    return BackgroundTask.BackgroundTaskResult.Failed;
  } catch {
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});
