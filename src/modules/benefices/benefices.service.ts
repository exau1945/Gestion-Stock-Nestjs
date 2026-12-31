import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class BeneficesService {
  constructor(private prisma: PrismaService) { }

  async getBenefices(compteId: string, debut?: string, fin?: string) {
    const maintenant = new Date();
    const dateDebut = debut
      ? new Date(debut)
      : new Date(maintenant.getFullYear(), maintenant.getMonth(), 1);
    const dateFin = fin ? new Date(fin) : new Date(maintenant);
    dateFin.setHours(0, 0, 0, 0);
    dateFin.setDate(dateFin.getDate() + 1); // fin incluse

    const lignes = await this.prisma.ligneVente.findMany({
      where: { vente: { compteId, creeLe: { gte: dateDebut, lt: dateFin } } },
      include: {
        produit: { select: { id: true, nom: true } },
        vente: { select: { dotationId: true } },
      },
    });

    let chiffreAffaires = 0;
    let cout = 0;
    let beneficeBoutique = 0;
    let beneficeAgents = 0;
    const parProduit = new Map<string, any>();

    for (const l of lignes) {
      const ca = l.prix * l.quantite;
      const c = l.prixAchat * l.quantite;
      const b = ca - c;

      chiffreAffaires += ca;
      cout += c;
      if (l.vente.dotationId) beneficeAgents += b;
      else beneficeBoutique += b;

      const p = parProduit.get(l.produitId) ?? {
        produitId: l.produitId,
        nom: l.produit?.nom,
        quantite: 0,
        chiffreAffaires: 0,
        cout: 0,
        benefice: 0,
      };
      p.quantite += l.quantite;
      p.chiffreAffaires += ca;
      p.cout += c;
      p.benefice += b;
      parProduit.set(l.produitId, p);
    }

    const agents = await this.prisma.dotationAgent.aggregate({
      where: {
        compteId,
        statut: 'CLOTUREE',
        dateRetour: { gte: dateDebut, lt: dateFin },
      },
      _sum: { commission: true, fraisAgent: true },
    });

    const commissions = agents._sum.commission || 0;
    const frais = agents._sum.fraisAgent || 0;
    const beneficeBrut = chiffreAffaires - cout;

    return {
      debut: dateDebut,
      fin: dateFin,
      nombreVentes: new Set(lignes.map((l) => l.venteId)).size,
      chiffreAffaires,
      cout,
      beneficeBrut,
      beneficeBoutique,
      beneficeAgents,
      commissions,
      fraisAgents: frais,
      beneficeNet: beneficeBrut - commissions - frais,
      margePourcent: chiffreAffaires > 0 ? Math.round((beneficeBrut / chiffreAffaires) * 1000) / 10 : 0,
      parProduit: Array.from(parProduit.values()).sort((a, b) => b.benefice - a.benefice),
    };
  }
}