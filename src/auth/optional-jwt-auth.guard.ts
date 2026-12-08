import { ExecutionContext, Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/**
 * JWT if present; invalid/expired/missing token never blocks the request.
 */
@Injectable()
export class OptionalJwtAuthGuard extends AuthGuard('jwt') {
  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<{
      headers?: { authorization?: string | string[] };
    }>();
    const raw = request.headers?.authorization;
    const header = Array.isArray(raw) ? raw[0] || '' : raw || '';
    // passport-jwt accepts any casing; skip strategy only when header is absent
    if (!/^bearer\s+/i.test(header.trim())) {
      return true;
    }
    return super.canActivate(context) as boolean | Promise<boolean>;
  }

  handleRequest<TUser>(err: Error | null, user: TUser): TUser | null {
    // Do not throw — treat bad/expired tokens as anonymous
    if (err || !user) return null;
    return user;
  }
}
