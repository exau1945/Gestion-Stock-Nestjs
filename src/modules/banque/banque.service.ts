import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateOperationBancaireDto } from './dto/operation-bancaire';

@Injectable()
export class BanqueService {
  constructor(private prisma: PrismaService) { }

  // ================= SOLDES (caisse + banque) =================
  async getSoldes(compteId: string) {
    const caisse = await this.prisma.mouvementCaisse.groupBy({
      by: ['type'],
      where: { compteId },
      _sum: { montant: true },
    });

    const banque = await this.prisma.operationBancaire.groupBy({
      by: ['type'],
      where: { compteId },
      _sum: { montant: true },
    });

    const entrees = caisse.find((c) => c.type === 'ENTREE')?._sum.montant || 0;
    const sorties = caisse.find((c) => c.type === 'SORTIE')?._sum.montant || 0;
    const depots = banque.find((b) => b.type === 'DEPOT')?._sum.montant || 0;
    const retraits = banque.find((b) => b.type === 'RETRAIT')?._sum.montant || 0;

    return {
      soldeCaisse: entrees - sorties,
      soldeBanque: depots - retraits,
    };
  }

  async findAll(compteId: string) {
    return this.prisma.operationBancaire.findMany({
      where: { compteId },
      include: { utilisateur: { select: { id: true, nom: true } } },
      orderBy: { creeLe: 'desc' },
    });
  }

  // ================= DÉPÔT : caisse -> banque =================
  async deposer(dto: CreateOperationBancaireDto, compteId: string, utilisateurId: string) {
    const { soldeCaisse } = await this.getSoldes(compteId);

    if (dto.montant > soldeCaisse) {
      throw new BadRequestException(
        `Solde de caisse insuffisant (${soldeCaisse.toLocaleString('fr-FR')} FCFA)`,
      );
    }

    const operationId = randomUUID();

    const [operation] = await this.prisma.$transaction([
      this.prisma.operationBancaire.create({
        data: {
          id: operationId,
          compteId,
          utilisateurId,
          type: 'DEPOT',
          montant: dto.montant,
          banque: dto.banque,
          reference: dto.reference,
          note: dto.note,
        },
      }),
      this.prisma.mouvementCaisse.create({
        data: {
          compteId,
          type: 'SORTIE',
          source: 'DEPOT_BANQUE',
          montant: dto.montant,
          motif: `Dépôt en banque — ${dto.banque}`,
          operationBancaireId: operationId,
        },
      }),
    ]);

    return operation;
  }

  // ================= RETRAIT : banque -> caisse =================
  async retirer(dto: CreateOperationBancaireDto, compteId: string, utilisateurId: string) {
    const { soldeBanque } = await this.getSoldes(compteId);

    if (dto.montant > soldeBanque) {
      throw new BadRequestException(
        `Solde bancaire insuffisant (${soldeBanque.toLocaleString('fr-FR')} FCFA)`,
      );
    }

    const operationId = randomUUID();

    const [operation] = await this.prisma.$transaction([
      this.prisma.operationBancaire.create({
        data: {
          id: operationId,
          compteId,
          utilisateurId,
          type: 'RETRAIT',
          montant: dto.montant,
          banque: dto.banque,
          reference: dto.reference,
          note: dto.note,
        },
      }),
      this.prisma.mouvementCaisse.create({
        data: {
          compteId,
          type: 'ENTREE',
          source: 'RETRAIT_BANQUE',
          montant: dto.montant,
          motif: `Retrait de la banque — ${dto.banque}`,
          operationBancaireId: operationId,
        },
      }),
    ]);

    return operation;
  }

  // ================= ANNULER (erreur de saisie) =================
  async annuler(id: string, compteId: string) {
    const op = await this.prisma.operationBancaire.findFirst({ where: { id, compteId } });
    if (!op) throw new NotFoundException('Opération introuvable');

    await this.prisma.$transaction([
      this.prisma.mouvementCaisse.deleteMany({ where: { operationBancaireId: id } }),
      this.prisma.operationBancaire.delete({ where: { id } }),
    ]);

    return { message: 'Opération annulée avec succès' };
  }
}