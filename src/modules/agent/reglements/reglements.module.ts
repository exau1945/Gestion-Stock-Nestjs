import { Module } from '@nestjs/common';
import { ReglementsService } from './reglements.service';
import { ReglementsController } from './reglements.controller';

@Module({
  controllers: [ReglementsController],
  providers: [ReglementsService],
})
export class ReglementsModule {}
