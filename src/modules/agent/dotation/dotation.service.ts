import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateDotationDto, RetourDotationDto } from '../dto/dotation.dto';

@Injectable()
export class DotationsService {
  constructor(private prisma: PrismaService) { }

  private include = {
    agent: true,
    utilisateur: { select: { id: true, nom: true } },
    lignes: { include: { produit: true } },
  };

  async findAll(compteId: string, statut?: 'EN_COURS' | 'CLOTUREE', agentId?: string) {
    return this.prisma.dotationAgent.findMany({
      where: {
        compteId,
        ...(statut ? { statut } : {}),
        ...(agentId ? { agentId } : {}),
      },
      include: this.include,
      orderBy: { creeLe: 'desc' },
    });
  }

  async findOne(id: string, compteId: string) {
    const dotation = await this.prisma.dotationAgent.findFirst({
      where: { id, compteId },
      include: this.include,
    });
    if (!dotation) throw new NotFoundException('Dotation introuvable');
    return dotation;
  }

  // ================= NOUVELLE DOTATION =================
  async create(dto: CreateDotationDto, compteId: string, utilisateurId: string) {
    const agent = await this.prisma.agent.findFirst({
      where: { id: dto.agentId, compteId },
    });
    if (!agent) throw new NotFoundException('Agent introuvable');
    if (agent.statut !== 'ACTIF') throw new BadRequestException("Cet agent n'est pas actif");

    const quantites = new Map<string, number>();
    for (const l of dto.lignes) {
      quantites.set(l.produitId, (quantites.get(l.produitId) || 0) + l.quantite);
    }
    const produitIds = Array.from(quantites.keys());

    const produits = await this.prisma.produit.findMany({
      where: { id: { in: produitIds }, compteId },
    });
    if (produits.length !== produitIds.length) {
      throw new BadRequestException('Un ou plusieurs produits sont introuvables');
    }

    const entrees = await this.prisma.entreeStock.groupBy({
      by: ['produitId'],
      where: { produitId: { in: produitIds } },
      _sum: { quantite: true },
    });
    const sorties = await this.prisma.sortieStock.groupBy({
      by: ['produitId'],
      where: { produitId: { in: produitIds } },
      _sum: { quantite: true },
    });
    const entreesMap = new Map(entrees.map((e) => [e.produitId, e._sum.quantite || 0]));
    const sortiesMap = new Map(sorties.map((s) => [s.produitId, s._sum.quantite || 0]));

    for (const p of produits) {
      const stock = (entreesMap.get(p.id) || 0) - (sortiesMap.get(p.id) || 0);
      if (stock < (quantites.get(p.id) || 0)) {
        throw new BadRequestException(`Stock insuffisant pour ${p.nom} (disponible : ${stock})`);
      }
    }

    const achats = await this.prisma.entreeStock.findMany({
      where: { produitId: { in: produitIds }, raison: 'ACHAT' },
      orderBy: { creeLe: 'desc' },
    });
    const prixAchatMap = new Map<string, number>();
    for (const a of achats) {
      if (!prixAchatMap.has(a.produitId)) prixAchatMap.set(a.produitId, a.prixAchat);
    }

    const lignes = produits.map((p) => ({
      produitId: p.id,
      quantiteSortie: quantites.get(p.id) || 0,
      prixVente: p.prix,
      prixAchat: prixAchatMap.get(p.id) ?? 0,
    }));

    const [dotation] = await this.prisma.$transaction([
      this.prisma.dotationAgent.create({
        data: {
          compteId,
          agentId: dto.agentId,
          utilisateurId,
          notes: dto.notes,
          lignes: { create: lignes },
        },
        include: this.include,
      }),
      this.prisma.sortieStock.createMany({
        data: lignes.map((l) => ({
          produitId: l.produitId,
          quantite: l.quantiteSortie,
          raison: 'DOTATION_AGENT',
        })),
      }),
    ]);

    return dotation;
  }

  // ================= RETOUR DE L'AGENT =================
  // ================= RETOUR DE L'AGENT =================
  async enregistrerRetour(dotationId: string, dto: RetourDotationDto, compteId: string) {
    const dotation = await this.prisma.dotationAgent.findFirst({
      where: { id: dotationId, compteId },
      include: { lignes: true, agent: true },
    });

    if (!dotation) throw new NotFoundException('Dotation introuvable');
    if (dotation.statut === 'CLOTUREE') {
      throw new BadRequestException('Le retour de cette dotation est déjà enregistré');
    }

    let montantAttendu = 0;
    let coutVendu = 0;
    const majLignes: any[] = [];
    const retours: any[] = [];
    const lignesVendues: { produitId: string; quantite: number; prix: number; prixAchat: number }[] = [];

    for (const l of dotation.lignes) {
      const saisie = dto.lignes.find((x) => x.ligneId === l.id);
      if (!saisie) throw new BadRequestException('Une ligne de la dotation est manquante');

      if (saisie.quantiteVendue + saisie.quantiteRetournee !== l.quantiteSortie) {
        throw new BadRequestException(
          'Pour chaque produit : vendu + retourné doit être égal à la quantité sortie',
        );
      }

      montantAttendu += saisie.quantiteVendue * l.prixVente;
      coutVendu += saisie.quantiteVendue * l.prixAchat;

      if (saisie.quantiteVendue > 0) {
        lignesVendues.push({
          produitId: l.produitId,
          quantite: saisie.quantiteVendue,
          prix: l.prixVente,
          prixAchat: l.prixAchat,
        });
      }

      majLignes.push(
        this.prisma.ligneDotation.update({
          where: { id: l.id },
          data: {
            quantiteVendue: saisie.quantiteVendue,
            quantiteRetournee: saisie.quantiteRetournee,
          },
        }),
      );

      if (saisie.quantiteRetournee > 0) {
        retours.push({
          produitId: l.produitId,
          quantite: saisie.quantiteRetournee,
          prixAchat: l.prixAchat,
          raison: 'RETOUR_AGENT',
        });
      }
    }

    const frais = dto.frais ?? 0;

    // ===== Commission : plafond partagé sur la journée =====
    const maintenant = new Date();
    const debutJour = new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate());
    const finJour = new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate() + 1);

    const dejaVerse = await this.prisma.dotationAgent.aggregate({
      where: {
        compteId,
        agentId: dotation.agentId,
        statut: 'CLOTUREE',
        dateRetour: { gte: debutJour, lt: finJour },
      },
      _sum: { commission: true },
    });

    const restantJour = Math.max(
      dotation.agent.commissionJournaliere - (dejaVerse._sum.commission || 0),
      0,
    );

    const beneficeBrut = montantAttendu - coutVendu;
    const beneficeApresFrais = beneficeBrut - frais;
    const commission = Math.min(restantJour, Math.max(beneficeApresFrais, 0));
    const beneficeRetenu = beneficeApresFrais - commission;
    const ecart = montantAttendu - dto.montantRemis - frais;

    const operations: any[] = [
      ...majLignes,
      this.prisma.dotationAgent.update({
        where: { id: dotationId },
        data: {
          statut: 'CLOTUREE',
          dateRetour: new Date(),
          montantAttendu,
          montantRemis: dto.montantRemis,
          fraisAgent: frais,
          motifFrais: dto.motifFrais,
          ecart,
          beneficeBrut,
          commission,
          beneficeRetenu,
        },
      }),
    ];

    if (retours.length > 0) {
      operations.push(this.prisma.entreeStock.createMany({ data: retours }));
    }

    if (dto.montantRemis > 0) {
      operations.push(
        this.prisma.mouvementCaisse.create({
          data: {
            compteId,
            type: 'ENTREE',
            source: 'AGENT_RETOUR',
            montant: dto.montantRemis,
            motif: `Retour de ${dotation.agent.nom}`,
            dotationId,
          },
        }),
      );
    }

    if (commission > 0) {
      operations.push(
        this.prisma.mouvementCaisse.create({
          data: {
            compteId,
            type: 'SORTIE',
            source: 'AGENT_COMMISSION',
            montant: commission,
            motif: `Commission du jour — ${dotation.agent.nom}`,
            dotationId,
          },
        }),
      );
    }

    // ===== Vente liée au retour (sans sortie de stock ni mouvement de caisse :
    //       déjà faits au départ de l'agent et via AGENT_RETOUR) =====
    if (lignesVendues.length > 0) {
      operations.push(
        this.prisma.vente.create({
          data: {
            compteId,
            utilisateurId: dotation.utilisateurId,
            dotationId,
            montantTotal: montantAttendu,
            lignes: { create: lignesVendues },
            ...(dto.montantRemis > 0
              ? {
                paiements: {
                  create: [{ montant: dto.montantRemis, methodePaiement: 'ESPECE' as const }],
                },
              }
              : {}),
          },
        }),
      );
    }

    await this.prisma.$transaction(operations);

    return { montantAttendu, beneficeBrut, frais, commission, beneficeRetenu, ecart };
  }

  // ================= ANNULER UNE DOTATION EN COURS =================
  async annuler(dotationId: string, compteId: string) {
    const dotation = await this.prisma.dotationAgent.findFirst({
      where: { id: dotationId, compteId },
      include: { lignes: true },
    });

    if (!dotation) throw new NotFoundException('Dotation introuvable');

    // ===== Dotation en cours : on remet simplement la marchandise =====
    if (dotation.statut === 'EN_COURS') {
      await this.prisma.$transaction([
        this.prisma.entreeStock.createMany({
          data: dotation.lignes.map((l) => ({
            produitId: l.produitId,
            quantite: l.quantiteSortie,
            prixAchat: l.prixAchat,
            raison: 'RETOUR_AGENT',
          })),
        }),
        this.prisma.dotationAgent.delete({ where: { id: dotationId } }),
      ]);
      return { message: 'Dotation annulée, le stock a été remis' };
    }

    // ===== Dotation clôturée : on annule aussi l'argent et la vente =====
    if (dotation.dateRetour) {
      const reglement = await this.prisma.reglementMensuel.findFirst({
        where: {
          agentId: dotation.agentId,
          annee: dotation.dateRetour.getFullYear(),
          mois: dotation.dateRetour.getMonth() + 1,
        },
      });
      if (reglement) {
        throw new BadRequestException(
          'Le règlement de ce mois existe déjà : annule-le d\'abord dans la page Règlements',
        );
      }
    }

    const compensations = dotation.lignes
      .filter((l) => l.quantiteVendue > 0)
      .map((l) => ({
        produitId: l.produitId,
        quantite: l.quantiteVendue,
        prixAchat: l.prixAchat,
        raison: 'ANNULATION_DOTATION',
      }));

    const operations: any[] = [
      this.prisma.mouvementCaisse.deleteMany({ where: { dotationId } }),
      this.prisma.paiement.deleteMany({ where: { vente: { dotationId } } }),
      this.prisma.ligneVente.deleteMany({ where: { vente: { dotationId } } }),
      this.prisma.vente.deleteMany({ where: { dotationId } }),
    ];

    if (compensations.length > 0) {
      operations.push(this.prisma.entreeStock.createMany({ data: compensations }));
    }

    operations.push(this.prisma.dotationAgent.delete({ where: { id: dotationId } }));

    await this.prisma.$transaction(operations);

    return { message: 'Dotation clôturée annulée : caisse, vente et stock remis en ordre' };
  }
}