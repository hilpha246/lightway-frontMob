import * as Crypto from 'expo-crypto';

export interface IdGenerator {
  uuid(): string;
}

export class UuidIdGenerator implements IdGenerator {
  uuid(): string {
    return Crypto.randomUUID();
  }
}
