import { Module } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { AgentsController } from './agent.controller';
import { AgentsService } from './agent.service';
import { DotationsController } from './dotation/dotation.controller';
import { DotationsService } from './dotation/dotation.service';
import { ReglementsController } from './reglements/reglements.controller';
import { ReglementsService } from './reglements/reglements.service';

@Module({
  controllers: [AgentsController, DotationsController, ReglementsController],
  providers: [AgentsService, DotationsService, ReglementsService, PrismaService],
})
export class AgentsModule { }