import { Module } from '@nestjs/common';
import { DotationsService } from './dotation.service';
import { DotationsController } from './dotation.controller';

@Module({
  controllers: [DotationsController],
  providers: [DotationsService],
})
export class DotationModule {}
