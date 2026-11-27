export type Permission = 'reports.create' | 'reports.confirm' | 'navigation.use' | 'settings.edit';

export interface PermissionPolicy {
  can(p: Permission): boolean;
}
