import { BrandProfilesService } from './brand-profiles.service';

describe('BrandProfilesService', () => {
  const repository = {
    createProduct: jest.fn(),
    createDraft: jest.fn(),
    updateDraft: jest.fn(),
    approve: jest.fn(),
    archive: jest.fn(),
    getApprovedCompact: jest.fn(),
  };
  const service = new BrandProfilesService(repository as any);

  beforeEach(() => jest.clearAllMocks());

  it('keeps verified org/product scope on every mutation (tenant isolation)', async () => {
    repository.createDraft.mockResolvedValue({ id: 'draft-a' });
    await service.createDraft('org-a', 'product-a', { tone: 'clear' });
    expect(repository.createDraft).toHaveBeenCalledWith('org-a', 'product-a', { tone: 'clear' });
    expect(repository.createDraft).not.toHaveBeenCalledWith('org-b', expect.anything(), expect.anything());
  });

  it('uses only approved compact reads for internal consumers', async () => {
    repository.getApprovedCompact.mockResolvedValue({ id: 'approved', version: 2 });
    await expect(service.getApprovedCompact('org-a', 'product-a')).resolves.toEqual({ id: 'approved', version: 2 });
    expect(repository.getApprovedCompact).toHaveBeenCalledWith('org-a', 'product-a');
  });

  it('creates a reviewable draft for proposals without mutating the approved profile', async () => {
    repository.createDraft.mockResolvedValue({ id: 'draft-3', status: 'DRAFT' });
    await service.proposeUpdate('org-a', 'product-a', { voice: 'new' });
    expect(repository.createDraft).toHaveBeenCalledWith('org-a', 'product-a', { voice: 'new' });
    expect(repository.updateDraft).not.toHaveBeenCalled();
    expect(repository.approve).not.toHaveBeenCalled();
  });
});
