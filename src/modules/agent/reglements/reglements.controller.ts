import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from 'src/common/gards/auth/auth.guard';
import { Roles } from 'src/common/gards/roles/roles.decorateur';
import { RolesGuard } from 'src/common/gards/roles/roles.guard';
import { ClotureMoisDto } from './dto/reglement.dto';
import { ReglementsService } from './reglements.service';

@UseGuards(AuthGuard, RolesGuard)
@Roles('SUPER_ADMIN', 'SUPER_ADMIN_SAGE_066062594', 'ADMIN', 'GESTIONNAIRE')
@Controller('reglements')
export class ReglementsController {
  constructor(private readonly reglementsService: ReglementsService) { }

  @Get()
  findAll(
    @Req() req: any,
    @Query('agentId') agentId?: string,
    @Query('statut') statut?: 'A_PAYER' | 'PAYE',
  ) {
    return this.reglementsService.findAll(req.user.compteId, agentId, statut);
  }

  // GET /reglements/apercu?agentId=...&annee=2026&mois=7
  @Get('apercu')
  apercu(
    @Req() req: any,
    @Query('agentId') agentId: string,
    @Query('annee') annee: string,
    @Query('mois') mois: string,
  ) {
    return this.reglementsService.apercu(agentId, Number(annee), Number(mois), req.user.compteId);
  }

  @Post('cloture')
  cloturer(@Body() dto: ClotureMoisDto, @Req() req: any) {
    return this.reglementsService.cloturer(dto, req.user.compteId);
  }

  @Post(':id/payer')
  payer(@Param('id') id: string, @Req() req: any) {
    return this.reglementsService.payer(id, req.user.compteId);
  }

  @Delete(':id')
  annuler(@Param('id') id: string, @Req() req: any) {
    return this.reglementsService.annuler(id, req.user.compteId);
  }
}