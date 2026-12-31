import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from './roles.decorateur';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) { }

  canActivate(context: ExecutionContext): boolean {
    const rolesAutorises = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!rolesAutorises || rolesAutorises.length === 0) return true;

    const { user } = context.switchToHttp().getRequest();
    if (!user || !rolesAutorises.includes(user.role)) {
      throw new ForbiddenException("Vous n'avez pas le droit d'accéder à cette ressource");
    }
    return true;
  }
}