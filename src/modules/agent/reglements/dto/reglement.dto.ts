import { IsInt, IsNotEmpty, IsString, Max, Min } from 'class-validator';

export class ClotureMoisDto {
  @IsString()
  @IsNotEmpty()
  agentId!: string;

  @IsInt()
  @Min(2020)
  annee!: number;

  @IsInt()
  @Min(1)
  @Max(12)
  mois!: number;
}