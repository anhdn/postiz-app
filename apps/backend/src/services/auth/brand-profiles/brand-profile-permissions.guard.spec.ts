import { ExecutionContextHost } from '@nestjs/core/helpers/execution-context-host';
import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import {
  BrandProfilePermission,
  BrandProfilePermissionsGuard,
} from './brand-profile-permissions.guard';
import {
  DenyInternalBrandProfileAuth,
  InternalBrandProfileAuthGuard,
} from './internal-brand-profile-auth.guard';

describe('brand profile authorization', () => {
  const reflector = {
    getAllAndOverride: jest.fn(() => BrandProfilePermission.APPROVE),
  } as any;

  it('denies approval to a non-admin authenticated member', () => {
    const request = { org: { users: [{ role: 'USER' }] } };
    const context = new ExecutionContextHost([request]);
    const guard = new BrandProfilePermissionsGuard(reflector);
    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });

  it('fails closed when no internal JWT verifier is configured', async () => {
    const request: Record<string, unknown> = { headers: { showorg: 'attacker-org' } };
    const context = new ExecutionContextHost([request]);
    const guard = new InternalBrandProfileAuthGuard(new DenyInternalBrandProfileAuth());
    await expect(guard.canActivate(context)).rejects.toThrow(UnauthorizedException);
    expect(request.brandProfileInternalPrincipal).toBeUndefined();
  });
});
