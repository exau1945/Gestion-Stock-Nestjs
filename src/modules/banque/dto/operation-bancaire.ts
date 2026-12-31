import { IsNotEmpty, IsNumber, IsOptional, IsPositive, IsString } from 'class-validator';

export class CreateOperationBancaireDto {
  @IsNumber()
  @IsPositive()
  montant!: number;

  @IsString()
  @IsNotEmpty()
  banque!: string;

  @IsOptional()
  @IsString()
  reference?: string;

  @IsOptional()
  @IsString()
  note?: string;
}