import { IsNotEmpty, IsNumber, IsOptional, IsString, Max, Min, IsIn } from 'class-validator';

export class CreateAgentDto {
  @IsString()
  @IsNotEmpty()
  nom!: string;

  @IsString()
  @IsNotEmpty()
  telephone!: string;

  @IsOptional()
  @IsString()
  adresse?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  commissionJournaliere?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  pourcentageAgent?: number;
}

export class UpdateAgentDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  nom?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  telephone?: string;

  @IsOptional()
  @IsString()
  adresse?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  commissionJournaliere?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  pourcentageAgent?: number;

  @IsOptional()
  @IsIn(['ACTIF', 'INACTIF'])
  statut?: 'ACTIF' | 'INACTIF';
}