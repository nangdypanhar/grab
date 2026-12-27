import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString } from 'class-validator';
import { NormalizeEmail } from './normalize.js';

export class LoginDto {
  @ApiProperty({ example: 'sari@example.com' })
  @NormalizeEmail()
  @IsEmail({}, { message: 'Write a valid email address' })
  email: string;

  @ApiProperty({ example: 'password123' })
  @IsString()
  @IsNotEmpty({ message: 'Password is required' })
  password: string;
}
