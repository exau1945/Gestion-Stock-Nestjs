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
import { RolesGuard } from 'src/common/gards/roles/roles.guard';
import { CreateDotationDto, RetourDotationDto } from '../dto/dotation.dto';
import { Roles } from 'src/common/gards/roles/roles.decorateur';
import { DotationsService } from './dotation.service';

@UseGuards(AuthGuard, RolesGuard)
@Roles('SUPER_ADMIN', 'SUPER_ADMIN_SAGE_066062594', 'ADMIN', 'GESTIONNAIRE')
@Controller('dotations')
export class DotationsController {
  constructor(private readonly dotationsService: DotationsService) { }

  @Get()
  findAll(
    @Req() req: any,
    @Query('statut') statut?: 'EN_COURS' | 'CLOTUREE',
    @Query('agentId') agentId?: string,
  ) {
    return this.dotationsService.findAll(req.user.compteId, statut, agentId);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Req() req: any) {
    return this.dotationsService.findOne(id, req.user.compteId);
  }

  @Post()
  create(@Body() dto: CreateDotationDto, @Req() req: any) {
    // adapte si ton token expose l'id utilisateur sous un autre nom
    const utilisateurId = req.user.id || req.user.userId || req.user.sub;
    return this.dotationsService.create(dto, req.user.compteId, utilisateurId);
  }

  @Post(':id/retour')
  retour(@Param('id') id: string, @Body() dto: RetourDotationDto, @Req() req: any) {
    return this.dotationsService.enregistrerRetour(id, dto, req.user.compteId);
  }

  @Delete(':id')
  annuler(@Param('id') id: string, @Req() req: any) {
    return this.dotationsService.annuler(id, req.user.compteId);
  }
}