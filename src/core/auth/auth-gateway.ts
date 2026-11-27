import { Result } from '../errors/app-error';
import { Session } from './session';

export interface AuthGateway {
  login(
    email: string,
    password: string,
  ): Promise<Result<{ session: Session; refreshToken: string }>>;
  refresh(refreshToken: string): Promise<Result<{ session: Session; refreshToken: string }>>;
  logout(refreshToken: string | null): Promise<Result<void>>;
}
