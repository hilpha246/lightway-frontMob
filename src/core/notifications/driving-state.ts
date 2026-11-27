export interface DrivingState {
  isDriving(): boolean;
  subscribe(listener: (isDriving: boolean) => void): () => void;
  setDriving(isDriving: boolean): void;
}

export class DefaultDrivingState implements DrivingState {
  private driving = false;
  private readonly listeners = new Set<(isDriving: boolean) => void>();

  isDriving(): boolean {
    return this.driving;
  }

  setDriving(isDriving: boolean): void {
    if (this.driving !== isDriving) {
      this.driving = isDriving;
      this.listeners.forEach((listener) => listener(isDriving));
    }
  }

  subscribe(listener: (isDriving: boolean) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
}
