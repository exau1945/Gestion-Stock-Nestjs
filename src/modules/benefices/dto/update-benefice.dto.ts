import { PartialType } from '@nestjs/mapped-types';
import { CreateBeneficeDto } from './create-benefice.dto';

export class UpdateBeneficeDto extends PartialType(CreateBeneficeDto) {}
