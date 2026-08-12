import { Injectable, NotFoundException } from '@nestjs/common';
import {
  BrandProfileStatus,
  Prisma,
  Product,
} from '@prisma/client';
import { PrismaService } from '@gitroom/nestjs-libraries/database/prisma/prisma.service';

type BrandProfileContent = Record<string, unknown>;

@Injectable()
export class BrandProfilesRepository {
  constructor(private readonly _prisma: PrismaService) {}

  createProduct(organizationId: string, name: string): Promise<Product> {
    return this._prisma.product.create({ data: { organizationId, name } });
  }

  async createDraft(
    organizationId: string,
    productId: string,
    content: BrandProfileContent
  ) {
    return this._prisma.$transaction(async (tx) => {
      await this.requireProduct(tx, organizationId, productId);
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`${organizationId}:${productId}`}))`;
      const latest = await tx.brandProfile.aggregate({
        where: { organizationId, productId },
        _max: { version: true },
      });
      return tx.brandProfile.create({
        data: {
          organizationId,
          productId,
          version: (latest._max.version || 0) + 1,
          status: BrandProfileStatus.DRAFT,
          content: content as Prisma.InputJsonValue,
        },
      });
    });
  }

  async updateDraft(
    organizationId: string,
    productId: string,
    profileId: string,
    content: BrandProfileContent
  ) {
    const result = await this._prisma.brandProfile.updateMany({
      where: { id: profileId, organizationId, productId, status: BrandProfileStatus.DRAFT },
      data: { content: content as Prisma.InputJsonValue },
    });
    if (result.count !== 1) throw new NotFoundException('Draft brand profile not found');
    return this._prisma.brandProfile.findFirstOrThrow({
      where: { id: profileId, organizationId, productId },
    });
  }

  async approve(organizationId: string, productId: string, profileId: string) {
    return this._prisma.$transaction(async (tx) => {
      await this.requireProduct(tx, organizationId, productId);
      // Serializes approvals for exactly this tenant/product even before a
      // future partial unique index is introduced by a managed migration.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`${organizationId}:${productId}`}))`;
      const candidate = await tx.brandProfile.findFirst({
        where: { id: profileId, organizationId, productId, status: BrandProfileStatus.DRAFT },
      });
      if (!candidate) throw new NotFoundException('Draft brand profile not found');
      await tx.brandProfile.updateMany({
        where: { organizationId, productId, status: BrandProfileStatus.APPROVED },
        data: { status: BrandProfileStatus.ARCHIVED, archivedAt: new Date() },
      });
      return tx.brandProfile.update({
        where: { id: candidate.id },
        data: { status: BrandProfileStatus.APPROVED, approvedAt: new Date(), archivedAt: null },
      });
    });
  }

  async archive(organizationId: string, productId: string, profileId: string) {
    return this._prisma.$transaction(async (tx) => {
      await this.requireProduct(tx, organizationId, productId);
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`${organizationId}:${productId}`}))`;
      const result = await tx.brandProfile.updateMany({
        where: { id: profileId, organizationId, productId, status: { not: BrandProfileStatus.ARCHIVED } },
        data: { status: BrandProfileStatus.ARCHIVED, archivedAt: new Date() },
      });
      if (result.count !== 1) throw new NotFoundException('Brand profile not found');
    });
  }

  async getApprovedCompact(organizationId: string, productId: string) {
    await this.requireProduct(this._prisma, organizationId, productId);
    return this._prisma.brandProfile.findFirst({
      where: { organizationId, productId, status: BrandProfileStatus.APPROVED },
      select: { id: true, version: true, content: true, updatedAt: true },
    });
  }

  private async requireProduct(
    client: Pick<PrismaService, 'product'>,
    organizationId: string,
    productId: string
  ) {
    const product = await client.product.findUnique({
      where: { id_organizationId: { id: productId, organizationId } },
      select: { id: true },
    });
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }
}
