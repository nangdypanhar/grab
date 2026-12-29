import {
  applyDecorators,
  CanActivate,
  createParamDecorator,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ApiCookieAuth } from '@nestjs/swagger';
import type { Request } from 'express';
import { SESSION_COOKIE } from '../common/http.js';
import { isStaff, type Actor } from '../database/db.js';
import { PortalService, type Portal } from './portal.service.js';
import { SessionsService, type SessionUser } from './sessions.service.js';

export type Who = 'any' | 'organizer' | 'staff' | 'admin';
type SignedRequest = Request & { user?: SessionUser; portal?: Portal };

const allowed: Record<Who, (actor: Actor) => boolean> = {
  any: () => true,
  organizer: (actor) => actor.role === 'organizer',
  staff: isStaff,
  admin: (actor) => actor.role === 'admin',
};

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly portals: PortalService,
    private readonly sessions: SessionsService,
  ) {}

  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<SignedRequest>();
    const portal = await this.portals.of(request);
    const user = await this.sessions.resolve(request, portal);
    if (!user) throw new UnauthorizedException('Sign in to continue');
    const who = this.reflector.getAllAndOverride<Who>('who', [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!allowed[who](user))
      throw new ForbiddenException('You are not allowed to do this');
    request.user = user;
    request.portal = portal;
    return true;
  }
}

/** A route for a signed-in person of this portal. */
export const SignedIn = (who: Who = 'any') =>
  applyDecorators(
    SetMetadata('who', who),
    UseGuards(SessionGuard),
    ApiCookieAuth(SESSION_COOKIE),
  );

export const CurrentUser = createParamDecorator(
  (_, context: ExecutionContext) =>
    context.switchToHttp().getRequest<SignedRequest>().user!,
);
export const CurrentPortal = createParamDecorator(
  (_, context: ExecutionContext) =>
    context.switchToHttp().getRequest<SignedRequest>().portal!,
);
