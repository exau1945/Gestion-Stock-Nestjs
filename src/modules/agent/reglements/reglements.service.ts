import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { ClotureMoisDto } from './dto/reglement.dto';

@Injectable()
export class ReglementsService {
    constructor(private prisma: PrismaService) { }

    async findAll(compteId: string, agentId?: string, statut?: 'A_PAYER' | 'PAYE') {
        return this.prisma.reglementMensuel.findMany({
            where: {
                compteId,
                ...(agentId ? { agentId } : {}),
                ...(statut ? { statut } : {}),
            },
            include: { agent: true },
            orderBy: [{ annee: 'desc' }, { mois: 'desc' }],
        });
    }

    // Calcul sans enregistrer (pour afficher avant de clôturer)
    async apercu(agentId: string, annee: number, mois: number, compteId: string) {
        const agent = await this.prisma.agent.findFirst({ where: { id: agentId, compteId } });
        if (!agent) throw new NotFoundException('Agent introuvable');

        const debut = new Date(annee, mois - 1, 1);
        const fin = new Date(annee, mois, 1);

        const agg = await this.prisma.dotationAgent.aggregate({
            where: { compteId, agentId, statut: 'CLOTUREE', dateRetour: { gte: debut, lt: fin } },
            _sum: { beneficeRetenu: true, commission: true, ecart: true },
            _count: true,
        });

        const beneficeTotal = agg._sum.beneficeRetenu || 0;
        const partAgent = Math.round((beneficeTotal * agent.pourcentageAgent) / 100);

        return {
            agent: { id: agent.id, nom: agent.nom },
            annee,
            mois,
            nombreDotations: agg._count,
            totalCommissions: agg._sum.commission || 0,
            totalEcarts: agg._sum.ecart || 0,
            beneficeTotal,
            pourcentageAgent: agent.pourcentageAgent,
            partAgent,
            partEntreprise: beneficeTotal - partAgent,
        };
    }

    async cloturer(dto: ClotureMoisDto, compteId: string) {
        const existant = await this.prisma.reglementMensuel.findFirst({
            where: { agentId: dto.agentId, annee: dto.annee, mois: dto.mois },
        });
        if (existant) throw new BadRequestException('Ce mois est déjà clôturé pour cet agent');

        const calc = await this.apercu(dto.agentId, dto.annee, dto.mois, compteId);

        if (calc.nombreDotations === 0) {
            throw new BadRequestException('Aucune dotation clôturée pour ce mois');
        }

        return this.prisma.reglementMensuel.create({
            data: {
                compteId,
                agentId: dto.agentId,
                annee: dto.annee,
                mois: dto.mois,
                beneficeTotal: calc.beneficeTotal,
                pourcentageAgent: calc.pourcentageAgent,
                partAgent: calc.partAgent,
                partEntreprise: calc.partEntreprise,
            },
            include: { agent: true },
        });
    }

    async payer(id: string, compteId: string) {
        const r = await this.prisma.reglementMensuel.findFirst({
            where: { id, compteId },
            include: { agent: true },
        });
        if (!r) throw new NotFoundException('Règlement introuvable');
        if (r.statut === 'PAYE') throw new BadRequestException('Déjà payé');

        const operations: any[] = [
            this.prisma.reglementMensuel.update({
                where: { id },
                data: { statut: 'PAYE', payeLe: new Date() },
            }),
        ];

        if (r.partAgent > 0) {
            operations.push(
                this.prisma.mouvementCaisse.create({
                    data: {
                        compteId,
                        type: 'SORTIE',
                        source: 'AGENT_PAIEMENT',
                        montant: r.partAgent,
                        motif: `Part mensuelle ${r.mois}/${r.annee} — ${r.agent.nom}`,
                        reglementId: id,
                    },
                }),
            );
        }

        await this.prisma.$transaction(operations);
        return { message: 'Règlement payé' };
    }

    // Annuler un règlement (erreur) : supprime aussi le mouvement de caisse lié
    async annuler(id: string, compteId: string) {
        const r = await this.prisma.reglementMensuel.findFirst({ where: { id, compteId } });
        if (!r) throw new NotFoundException('Règlement introuvable');

        await this.prisma.$transaction([
            this.prisma.mouvementCaisse.deleteMany({ where: { reglementId: id } }),
            this.prisma.reglementMensuel.delete({ where: { id } }),
        ]);

        return { message: 'Règlement annulé' };
    }
}