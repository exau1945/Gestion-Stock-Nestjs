import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Put,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from 'src/common/gards/auth/auth.guard';
import { CreateAgentDto, UpdateAgentDto } from './dto/agent.dto';
import { AgentsService } from './agent.service';
import { Roles } from 'src/common/gards/roles/roles.decorateur';
import { RolesGuard } from 'src/common/gards/roles/roles.guard';

@UseGuards(AuthGuard, RolesGuard)
@Roles('SUPER_ADMIN', 'SUPER_ADMIN_SAGE_066062594', 'ADMIN', 'GESTIONNAIRE')
@Controller('agents')
export class AgentsController {
  constructor(private readonly agentsService: AgentsService) { }

  @Get()
  findAll(@Req() req: any) {
    return this.agentsService.findAll(req.user.compteId);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Req() req: any) {
    return this.agentsService.findOne(id, req.user.compteId);
  }

  @Post()
  create(@Body() dto: CreateAgentDto, @Req() req: any) {
    return this.agentsService.create(dto, req.user.compteId);
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() dto: UpdateAgentDto, @Req() req: any) {
    return this.agentsService.update(id, dto, req.user.compteId);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @Req() req: any) {
    return this.agentsService.remove(id, req.user.compteId);
  }
}