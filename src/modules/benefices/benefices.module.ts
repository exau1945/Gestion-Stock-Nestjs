import { Module } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { BeneficesController } from './benefices.controller';
import { BeneficesService } from './benefices.service';

@Module({
  controllers: [BeneficesController],
  providers: [BeneficesService, PrismaService],
})
export class BeneficesModule { }