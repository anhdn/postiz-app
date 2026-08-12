import { Body, Controller, Param, Post, Put, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Organization } from '@prisma/client';
import { GetOrgFromRequest } from '@gitroom/nestjs-libraries/user/org.from.request';
import { BrandProfilesService } from '@gitroom/nestjs-libraries/database/prisma/brand-profiles/brand-profiles.service';
import { BrandProfileContentDto, CreateProductDto } from '@gitroom/nestjs-libraries/dtos/brand-profiles/brand-profiles.dto';
import {
  BrandProfilePermission,
  BrandProfilePermissionsGuard,
  RequireBrandProfilePermission,
} from '@gitroom/backend/services/auth/brand-profiles/brand-profile-permissions.guard';

@ApiTags('Brand Profiles')
@Controller('/brand-profiles/products')
@UseGuards(BrandProfilePermissionsGuard)
export class BrandProfilesController {
  constructor(private readonly _service: BrandProfilesService) {}

  @Post('/')
  @RequireBrandProfilePermission(BrandProfilePermission.CREATE)
  createProduct(@GetOrgFromRequest() org: Organization, @Body() body: CreateProductDto) {
    return this._service.createProduct(org.id, body.name);
  }

  @Post('/:productId/drafts')
  @RequireBrandProfilePermission(BrandProfilePermission.CREATE)
  createDraft(@GetOrgFromRequest() org: Organization, @Param('productId') productId: string, @Body() body: BrandProfileContentDto) {
    return this._service.createDraft(org.id, productId, body.content);
  }

  @Put('/:productId/drafts/:profileId')
  @RequireBrandProfilePermission(BrandProfilePermission.UPDATE)
  updateDraft(@GetOrgFromRequest() org: Organization, @Param('productId') productId: string, @Param('profileId') profileId: string, @Body() body: BrandProfileContentDto) {
    return this._service.updateDraft(org.id, productId, profileId, body.content);
  }

  @Post('/:productId/drafts/:profileId/approve')
  @RequireBrandProfilePermission(BrandProfilePermission.APPROVE)
  approve(@GetOrgFromRequest() org: Organization, @Param('productId') productId: string, @Param('profileId') profileId: string) {
    return this._service.approve(org.id, productId, profileId);
  }

  @Post('/:productId/profiles/:profileId/archive')
  @RequireBrandProfilePermission(BrandProfilePermission.ARCHIVE)
  archive(@GetOrgFromRequest() org: Organization, @Param('productId') productId: string, @Param('profileId') profileId: string) {
    return this._service.archive(org.id, productId, profileId);
  }
}
