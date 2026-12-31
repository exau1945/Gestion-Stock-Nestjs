import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from 'src/common/gards/auth/auth.guard';
import { RolesGuard } from 'src/common/gards/roles/roles.guard';
import { BeneficesService } from './benefices.service';
import { Roles } from 'src/common/gards/roles/roles.decorateur';

@UseGuards(AuthGuard, RolesGuard)
@Roles('SUPER_ADMIN', 'SUPER_ADMIN_SAGE_066062594', 'ADMIN', 'GESTIONNAIRE')
@Controller('benefices')
export class BeneficesController {
  constructor(private readonly beneficesService: BeneficesService) { }

  // GET /benefices?debut=2026-12-01&fin=2026-12-31
  @Get()
  get(@Req() req: any, @Query('debut') debut?: string, @Query('fin') fin?: string) {
    return this.beneficesService.getBenefices(req.user.compteId, debut, fin);
  }
}