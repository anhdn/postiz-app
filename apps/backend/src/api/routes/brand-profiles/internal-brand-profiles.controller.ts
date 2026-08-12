import { Body, Controller, Get, Param, Put, Req, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { BrandProfilesService } from '@gitroom/nestjs-libraries/database/prisma/brand-profiles/brand-profiles.service';
import { BrandProfileContentDto } from '@gitroom/nestjs-libraries/dtos/brand-profiles/brand-profiles.dto';
import {
  InternalBrandProfileAuthGuard,
  InternalBrandProfilePrincipal,
} from '@gitroom/backend/services/auth/brand-profiles/internal-brand-profile-auth.guard';

type InternalRequest = { brandProfileInternalPrincipal: InternalBrandProfilePrincipal };

@ApiTags('Internal Brand Profiles')
@Controller('/internal/brand-profiles/products')
@UseGuards(InternalBrandProfileAuthGuard)
export class InternalBrandProfilesController {
  constructor(private readonly _service: BrandProfilesService) {}

  @Get('/:productId/approved')
  getApproved(@Req() request: InternalRequest, @Param('productId') productId: string) {
    return this._service.getApprovedCompact(request.brandProfileInternalPrincipal.organizationId, productId);
  }

  @Put('/:productId/approved/proposal')
  proposeUpdate(@Req() request: InternalRequest, @Param('productId') productId: string, @Body() body: BrandProfileContentDto) {
    return this._service.proposeUpdate(request.brandProfileInternalPrincipal.organizationId, productId, body.content);
  }
}
