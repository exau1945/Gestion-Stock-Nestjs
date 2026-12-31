import { Type } from 'class-transformer';
import {
  IsArray,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ArrayMinSize,
  ValidateNested,
} from 'class-validator';

export class LigneDotationDto {
  @IsString()
  @IsNotEmpty()
  produitId!: string;

  @IsInt()
  @Min(1)
  quantite!: number;
}

export class CreateDotationDto {
  @IsString()
  @IsNotEmpty()
  agentId!: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => LigneDotationDto)
  lignes!: LigneDotationDto[];
}

export class LigneRetourDto {
  @IsString()
  @IsNotEmpty()
  ligneId!: string;

  @IsInt()
  @Min(0)
  quantiteVendue!: number;

  @IsInt()
  @Min(0)
  quantiteRetournee!: number;
}

export class RetourDotationDto {
  @IsNumber()
  @Min(0)
  montantRemis!: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  frais?: number;

  @IsOptional()
  @IsString()
  motifFrais?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => LigneRetourDto)
  lignes!: LigneRetourDto[];
}