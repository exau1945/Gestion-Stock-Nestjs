import { Test, TestingModule } from '@nestjs/testing';
import { BeneficesService } from './benefices.service';

describe('BeneficesService', () => {
  let service: BeneficesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [BeneficesService],
    }).compile();

    service = module.get<BeneficesService>(BeneficesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
