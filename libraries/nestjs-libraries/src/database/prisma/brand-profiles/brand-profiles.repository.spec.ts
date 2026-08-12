import { BrandProfileStatus } from '@prisma/client';
import { BrandProfilesRepository } from './brand-profiles.repository';

describe('BrandProfilesRepository lifecycle', () => {
  const product = { findUnique: jest.fn() };
  const brandProfile = {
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
