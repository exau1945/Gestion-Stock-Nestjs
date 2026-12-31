import { Module } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { BanqueController } from './banque.controller';
import { BanqueService } from './banque.service';

@Module({
  controllers: [BanqueController],
  providers: [BanqueService, PrismaService],
})
export class BanqueModule { }