import { Injectable } from '@nestjs/common';
import { BrandProfilesRepository } from './brand-profiles.repository';

@Injectable()
export class BrandProfilesService {
  constructor(private readonly _repository: BrandProfilesRepository) {}

  createProduct(organizationId: string, name: string) {
    return this._repository.createProduct(organizationId, name);
  }

  createDraft(organizationId: string, productId: string, content: Record<string, unknown>) {
    return this._repository.createDraft(organizationId, productId, content);
  }

  updateDraft(organizationId: string, productId: string, profileId: string, content: Record<string, unknown>) {
    return this._repository.updateDraft(organizationId, productId, profileId, content);
  }

  approve(organizationId: string, productId: string, profileId: string) {
    return this._repository.approve(organizationId, productId, profileId);
  }

  archive(organizationId: string, productId: string, profileId: string) {
    return this._repository.archive(organizationId, productId, profileId);
  }

  getApprovedCompact(organizationId: string, productId: string) {
    return this._repository.getApprovedCompact(organizationId, productId);
  }

  // Proposals are always a new draft; approved content can never be overwritten.
  proposeUpdate(organizationId: string, productId: string, content: Record<string, unknown>) {
    return this.createDraft(organizationId, productId, content);
  }
}
