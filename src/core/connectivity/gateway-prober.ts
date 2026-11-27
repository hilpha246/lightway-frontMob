export interface GatewayProber {
  probe(): Promise<boolean>;
}

export class FetchGatewayProber implements GatewayProber {
  constructor(private readonly healthUrl: string) {}

  async probe(): Promise<boolean> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);

    try {
      const response = await fetch(this.healthUrl, {
        method: 'GET',
        cache: 'no-store',
        signal: controller.signal,
      });
      return response.status >= 200 && response.status < 300;
    } catch {
      return false;
    } finally {
      clearTimeout(timeout);
    }
  }
}
