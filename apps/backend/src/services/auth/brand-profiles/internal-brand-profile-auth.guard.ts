import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

export interface InternalBrandProfilePrincipal {
  organizationId: string;
}

// Implementations must verify a service JWT and return its verified principal.
// This is deliberately a symbol seam because this repository has no service-JWT
// contract to safely bind to yet.
export interface InternalBrandProfileAuth {
  authenticate(request: unknown): Promise<InternalBrandProfilePrincipal | null>;
}

export const INTERNAL_BRAND_PROFILE_AUTH = Symbol('INTERNAL_BRAND_PROFILE_AUTH');

@Injectable()
export class DenyInternalBrandProfileAuth implements InternalBrandProfileAuth {
  async authenticate(): Promise<null> {
    return null;
  }
}

@Injectable()
export class InternalBrandProfileAuthGuard implements CanActivate {
  constructor(
    @Inject(INTERNAL_BRAND_PROFILE_AUTH)
    private readonly _auth: InternalBrandProfileAuth
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Record<string, unknown>>();
    const principal = await this._auth.authenticate(request);
    if (!principal?.organizationId) {
      throw new UnauthorizedException('Verified internal service authentication required');
    }
    // Only a verified guard result may establish scope. Headers are never read.
    request.brandProfileInternalPrincipal = principal;
    return true;
  }
}
