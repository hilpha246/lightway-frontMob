import { AuthGateway } from './auth-gateway';
import { Session } from './session';
import { Result, ok, fail, AppError } from '../errors/app-error';
import { ErrorMapper } from '../errors/error-mapper';
import { IdGenerator } from '../time/id-generator';

export class GraphqlAuthGateway implements AuthGateway {
  constructor(
    private readonly gatewayUrl: string,
    private readonly errorMapper: ErrorMapper,
    private readonly idGenerator: IdGenerator,
  ) {}

  async login(
    email: string,
    password: string,
  ): Promise<Result<{ session: Session; refreshToken: string }>> {
    const query = `
      mutation MobileLogin($input: LoginInput!) {
        login(input: $input) {
          accessToken
          expiresInSeconds
          refreshToken
          user {
            id
            role
            displayName
          }
          userErrors {
            code
            message
          }
        }
      }
    `;

    return this.postGraphQL<{
      login: {
        accessToken: string;
        expiresInSeconds?: number;
        refreshToken: string;
        user: { id: string; role: Session['user']['role']; displayName: string };
        userErrors?: { code: string; message: string }[];
      };
    }>(query, {
      input: {
        email,
        password,
        clientType: 'MOBILE',
      },
    }).then((res) => {
      if (!res.ok) return res;
      const data = res.value.login;
      if (data.userErrors && data.userErrors.length > 0) {
        return fail(
          new AppError('UNAUTHENTICATED', `errors.${data.userErrors[0].code || 'UNAUTHENTICATED'}`),
        );
      }

      const expiresAt = new Date(Date.now() + (data.expiresInSeconds ?? 900) * 1000);
      return ok({
        session: {
          accessToken: data.accessToken,
          expiresAt,
          user: data.user,
        },
        refreshToken: data.refreshToken,
      });
    });
  }

  async refresh(refreshToken: string): Promise<Result<{ session: Session; refreshToken: string }>> {
    const query = `
      mutation MobileRefresh($input: RefreshSessionInput!) {
        refreshSession(input: $input) {
          accessToken
          expiresInSeconds
          refreshToken
          user {
            id
            role
            displayName
          }
          userErrors {
            code
            message
          }
        }
      }
    `;

    return this.postGraphQL<{
      refreshSession: {
        accessToken: string;
        expiresInSeconds?: number;
        refreshToken: string;
        user: { id: string; role: Session['user']['role']; displayName: string };
        userErrors?: { code: string; message: string }[];
      };
    }>(query, {
      input: {
        refreshToken,
        clientType: 'MOBILE',
      },
    }).then((res) => {
      if (!res.ok) return res;
      const data = res.value.refreshSession;
      if (data.userErrors && data.userErrors.length > 0) {
        return fail(new AppError('UNAUTHENTICATED', 'errors.UNAUTHENTICATED'));
      }

      const expiresAt = new Date(Date.now() + (data.expiresInSeconds ?? 900) * 1000);
      return ok({
        session: {
          accessToken: data.accessToken,
          expiresAt,
          user: data.user,
        },
        refreshToken: data.refreshToken,
      });
    });
  }

  async logout(refreshToken: string | null): Promise<Result<void>> {
    const query = `
      mutation MobileLogout($input: LogoutInput!) {
        logout(input: $input) {
          success
        }
      }
    `;

    return this.postGraphQL<{ logout: { success: boolean } }>(query, {
      input: {
        refreshToken,
        clientType: 'MOBILE',
      },
    }).then((res) => {
      if (!res.ok) return res;
      return ok(undefined);
    });
  }

  private async postGraphQL<T>(
    query: string,
    variables: Record<string, unknown>,
  ): Promise<Result<T>> {
    try {
      const response = await fetch(this.gatewayUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apollo-require-preflight': 'true',
          'x-request-id': this.idGenerator.uuid(),
        },
        body: JSON.stringify({ query, variables }),
      });

      const json = await response.json();
      if (json.errors && json.errors.length > 0) {
        return fail(this.errorMapper.map({ graphQLErrors: json.errors }));
      }

      return ok(json.data as T);
    } catch (error) {
      return fail(this.errorMapper.map(error));
    }
  }
}
