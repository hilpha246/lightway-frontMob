import { Permission, PermissionPolicy } from './permission-policy';
import { Role } from '../auth/session';

export class RolePermissionPolicy implements PermissionPolicy {
  constructor(private readonly roleGetter: () => Role | null) {}

  can(_p: Permission): boolean {
    const role = this.roleGetter();
    // Seul le rôle CONDUCTEUR utilise l'application mobile
    return role === 'CONDUCTEUR';
  }
}
