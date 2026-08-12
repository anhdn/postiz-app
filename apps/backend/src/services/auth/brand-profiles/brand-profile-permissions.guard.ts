import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';

export enum BrandProfilePermission {
  CREATE = 'brand-profile:create',
  UPDATE = 'brand-profile:update',
  APPROVE = 'brand-profile:approve',
  ARCHIVE = 'brand-profile:archive',
}

const BRAND_PROFILE_PERMISSION_KEY = 'brand_profile_permission';
export const RequireBrandProfilePermission = (permission: BrandProfilePermission) =>
  SetMetadata(BRAND_PROFILE_PERMISSION_KEY, permission);

type AuthenticatedOrg = { users?: Array<{ role?: string }> };

@Injectable()
export class BrandProfilePermissionsGuard implements CanActivate {
  constructor(private readonly _reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const permission = this._reflector.getAllAndOverride<BrandProfilePermission>(
      BRAND_PROFILE_PERMISSION_KEY,
      [context.getHandler(), context.getClass()]
    );
    if (!permission) return true;

    const request = context.switchToHttp().getRequest<{ org?: AuthenticatedOrg }>();
    const role = request.org?.users?.[0]?.role;
    if (!role) throw new ForbiddenException('Authenticated organization membership required');

    const allowed =
      permission === BrandProfilePermission.APPROVE || permission === BrandProfilePermission.ARCHIVE
        ? ['ADMIN', 'SUPERADMIN']
        : ['USER', 'ADMIN', 'SUPERADMIN'];
    if (!allowed.includes(role)) {
      throw new ForbiddenException(`Missing ${permission} permission`);
    }
    return true;
  }
}
