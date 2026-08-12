import { IsDefined, IsObject, IsString, MaxLength } from 'class-validator';

export class CreateProductDto {
  @IsString()
  @IsDefined()
  @MaxLength(200)
  name: string;
}

// Scope identifiers are intentionally absent: organization comes from verified
// request context and product comes from the route parameter.
export class BrandProfileContentDto {
  @IsObject()
  @IsDefined()
  content: Record<string, unknown>;
}
