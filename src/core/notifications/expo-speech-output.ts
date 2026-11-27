import * as Speech from 'expo-speech';
import { SpeechOutput } from './speech-output';

export class ExpoSpeechOutput implements SpeechOutput {
  async say(text: string): Promise<void> {
    Speech.stop();
    Speech.speak(text, {
      language: 'fr-FR',
      pitch: 1.0,
      rate: 1.0,
    });
  }

  async stop(): Promise<void> {
    Speech.stop();
  }
}
