import { ApiProperty } from '@nestjs/swagger';

export class ProfileDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'sari@example.com' })
  email: string;

  @ApiProperty({ example: 'Sari Vong' })
  name: string;

  @ApiProperty({ example: '', description: 'Empty until the person adds one' })
  org: string;

  @ApiProperty({ example: '', description: 'Empty until the person adds one' })
  phone: string;
}

export class TokenDto {
  @ApiProperty({ description: 'JWT, valid for one day' })
  access_token: string;
}
