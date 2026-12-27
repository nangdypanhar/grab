import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/** Put `@UseGuards(JwtAuthGuard)` on a route or controller that needs a signed-in user. */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}
