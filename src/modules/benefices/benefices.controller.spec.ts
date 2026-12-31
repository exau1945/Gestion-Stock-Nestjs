import { Test, TestingModule } from '@nestjs/testing';
import { BeneficesController } from './benefices.controller';
import { BeneficesService } from './benefices.service';

describe('BeneficesController', () => {
  let controller: BeneficesController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [BeneficesController],
      providers: [BeneficesService],
    }).compile();

    controller = module.get<BeneficesController>(BeneficesController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
