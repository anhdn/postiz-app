import { BrandProfileStatus } from '@prisma/client';
import { BrandProfilesRepository } from './brand-profiles.repository';

describe('BrandProfilesRepository lifecycle', () => {
  const product = { findUnique: jest.fn() };
  const brandProfile = {
    aggregate: jest.fn(),
    create: jest.fn(),
    findFirst: jest.fn(),
    updateMany: jest.fn(),
    update: jest.fn(),
  };
  const transaction = {
    product,
    brandProfile,
    $executeRaw: jest.fn(),
  };
  const prisma = { $transaction: jest.fn((fn) => fn(transaction)), product, brandProfile };
  const repository = new BrandProfilesRepository(prisma as any);

  beforeEach(() => {
    jest.clearAllMocks();
    product.findUnique.mockResolvedValue({ id: 'product-a' });
    brandProfile.aggregate.mockResolvedValue({ _max: { version: 2 } });
  });

  it('rejects a product outside the verified organization scope', async () => {
    product.findUnique.mockResolvedValue(null);
    await expect(repository.approve('org-a', 'product-b', 'draft')).rejects.toThrow('Product not found');
    expect(product.findUnique).toHaveBeenCalledWith(expect.objectContaining({
      where: { id_organizationId: { id: 'product-b', organizationId: 'org-a' } },
    }));
  });

  it('archives an old approved version before approving the draft in one transaction', async () => {
    brandProfile.findFirst.mockResolvedValue({ id: 'draft-2' });
    brandProfile.update.mockResolvedValue({ id: 'draft-2', status: BrandProfileStatus.APPROVED });
    await repository.approve('org-a', 'product-a', 'draft-2');
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(brandProfile.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { organizationId: 'org-a', productId: 'product-a', status: BrandProfileStatus.APPROVED },
      data: expect.objectContaining({ status: BrandProfileStatus.ARCHIVED }),
    }));
    expect(brandProfile.update).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ status: BrandProfileStatus.APPROVED }),
    }));
    expect(brandProfile.updateMany.mock.invocationCallOrder[0]).toBeLessThan(
      brandProfile.update.mock.invocationCallOrder[0]
    );
  });

  it('serializes draft version allocation for a verified tenant product', async () => {
    brandProfile.create.mockResolvedValue({ id: 'draft-3', version: 3 });

    await repository.createDraft('org-a', 'product-a', { tone: 'clear' });

    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(transaction.$executeRaw).toHaveBeenCalledTimes(1);
    expect(brandProfile.aggregate).toHaveBeenCalledWith({
      where: { organizationId: 'org-a', productId: 'product-a' },
      _max: { version: true },
    });
    expect(brandProfile.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        organizationId: 'org-a',
        productId: 'product-a',
        version: 3,
        status: BrandProfileStatus.DRAFT,
      }),
    }));
  });

  it('serializes archival with approval for the same tenant product', async () => {
    brandProfile.updateMany.mockResolvedValue({ count: 1 });

    await repository.archive('org-a', 'product-a', 'approved-1');

    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(transaction.$executeRaw).toHaveBeenCalledTimes(1);
    expect(brandProfile.updateMany).toHaveBeenCalledWith({
      where: {
        id: 'approved-1',
        organizationId: 'org-a',
        productId: 'product-a',
        status: { not: BrandProfileStatus.ARCHIVED },
      },
      data: expect.objectContaining({ status: BrandProfileStatus.ARCHIVED }),
    });
  });

  it('returns compact approved-only data, excluding draft and archived versions', async () => {
    brandProfile.findFirst.mockResolvedValue({ id: 'approved-2', version: 2, content: {} });
    await repository.getApprovedCompact('org-a', 'product-a');
    expect(brandProfile.findFirst).toHaveBeenCalledWith({
      where: { organizationId: 'org-a', productId: 'product-a', status: BrandProfileStatus.APPROVED },
      select: { id: true, version: true, content: true, updatedAt: true },
    });
  });
});
