import { IdGenerator } from '../time/id-generator';

export class FakeIdGenerator implements IdGenerator {
  private counter = 0;
  private fixedId: string | null = null;

  constructor(fixedId?: string) {
    if (fixedId) this.fixedId = fixedId;
  }

  uuid(): string {
    if (this.fixedId) return this.fixedId;
    this.counter += 1;
    return `00000000-0000-0000-0000-${String(this.counter).padStart(12, '0')}`;
  }

  setFixedId(id: string | null): void {
    this.fixedId = id;
  }
}
