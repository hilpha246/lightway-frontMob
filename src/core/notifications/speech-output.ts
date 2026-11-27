export interface SpeechOutput {
  say(text: string): Promise<void>;
  stop(): Promise<void>;
}
