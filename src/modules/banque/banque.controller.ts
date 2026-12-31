import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from 'src/common/gards/auth/auth.guard';
import { Roles } from 'src/common/gards/roles/roles.decorateur';
import { RolesGuard } from 'src/common/gards/roles/roles.guard';
import { BanqueService } from './banque.service';
import { CreateOperationBancaireDto } from './dto/operation-bancaire';


@UseGuards(AuthGuard, RolesGuard)
@Roles('SUPER_ADMIN', 'SUPER_ADMIN_SAGE_066062594', 'ADMIN', 'GESTIONNAIRE')
@Controller('banque')
export class BanqueController {
  constructor(private readonly banqueService: BanqueService) { }

  @Get('soldes')
  getSoldes(@Req() req: any) {
    return this.banqueService.getSoldes(req.user.compteId);
  }

  @Get()
  findAll(@Req() req: any) {
    return this.banqueService.findAll(req.user.compteId);
  }

  @Post('depot')
  deposer(@Body() dto: CreateOperationBancaireDto, @Req() req: any) {
    // ← adapte si ton token expose l'id utilisateur sous un autre nom
    const utilisateurId = req.user.id || req.user.userId || req.user.sub;
    return this.banqueService.deposer(dto, req.user.compteId, utilisateurId);
  }

  @Post('retrait')
  retirer(@Body() dto: CreateOperationBancaireDto, @Req() req: any) {
    const utilisateurId = req.user.id || req.user.userId || req.user.sub;
    return this.banqueService.retirer(dto, req.user.compteId, utilisateurId);
  }

  @Delete(':id')
  annuler(@Param('id') id: string, @Req() req: any) {
    return this.banqueService.annuler(id, req.user.compteId);
  }
}