import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { BrandProfilesController } from '@gitroom/backend/api/routes/brand-profiles/brand-profiles.controller';
import { InternalBrandProfilesController } from '@gitroom/backend/api/routes/brand-profiles/internal-brand-profiles.controller';
import { BrandProfilesService } from '@gitroom/nestjs-libraries/database/prisma/brand-profiles/brand-profiles.service';
import { BrandProfilesRepository } from '@gitroom/nestjs-libraries/database/prisma/brand-profiles/brand-profiles.repository';
import { BrandProfilePermissionsGuard } from '@gitroom/backend/services/auth/brand-profiles/brand-profile-permissions.guard';
import {
  DenyInternalBrandProfileAuth,
  INTERNAL_BRAND_PROFILE_AUTH,
  InternalBrandProfileAuthGuard,
} from '@gitroom/backend/services/auth/brand-profiles/internal-brand-profile-auth.guard';
import { AuthMiddleware } from '@gitroom/backend/services/auth/auth.middleware';

@Module({
  controllers: [BrandProfilesController, InternalBrandProfilesController],
  providers: [
    BrandProfilesService,
    BrandProfilesRepository,
    BrandProfilePermissionsGuard,
    InternalBrandProfileAuthGuard,
    AuthMiddleware,
    { provide: INTERNAL_BRAND_PROFILE_AUTH, useClass: DenyInternalBrandProfileAuth },
  ],
})
export class BrandProfilesModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    // This controller is intentionally registered only in this module. Keeping
    // its auth boundary beside that registration prevents an unauthenticated
    // duplicate route from being mounted by ApiModule.
    consumer.apply(AuthMiddleware).forRoutes(BrandProfilesController);
  }
}
