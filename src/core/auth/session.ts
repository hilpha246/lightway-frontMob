export type Role = 'CONDUCTEUR' | 'ADMIN' | 'SUPER_ADMIN';

export interface UserProfile {
  id: string;
  role: Role;
  displayName: string;
}

export interface Session {
  accessToken: string;
  expiresAt: Date;
  user: UserProfile;
}
