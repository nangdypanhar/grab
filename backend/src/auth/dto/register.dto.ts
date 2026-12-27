import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsNotEmpty,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { NormalizeEmail, Trim } from './normalize.js';

export class RegisterDto {
  @ApiProperty({ example: 'Sari Vong', maxLength: 60 })
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Name is required' })
  @MaxLength(60)
  name: string;

  @ApiProperty({ example: 'sari@example.com' })
  @NormalizeEmail()
  @IsEmail({}, { message: 'Write a valid email address' })
  email: string;

  @ApiProperty({ example: 'password123', minLength: 8, maxLength: 72 })
  // bcrypt ignores everything after 72 bytes.
  @IsString()
  @MinLength(8, { message: 'Password must be at least 8 characters' })
  @MaxLength(72, { message: 'Password must be at most 72 characters' })
  password: string;
}
