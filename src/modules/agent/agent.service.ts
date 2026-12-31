import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateAgentDto, UpdateAgentDto } from './dto/agent.dto';

@Injectable()
export class AgentsService {
  constructor(private prisma: PrismaService) { }

  async findAll(compteId: string) {
    return this.prisma.agent.findMany({
      where: { compteId },
      orderBy: { creeLe: 'desc' },
    });
  }

  async findOne(id: string, compteId: string) {
    const agent = await this.prisma.agent.findFirst({
      where: { id, compteId },
      include: {
        dotations: { orderBy: { creeLe: 'desc' }, take: 30 },
        reglements: { orderBy: [{ annee: 'desc' }, { mois: 'desc' }], take: 12 },
      },
    });

    if (!agent) throw new NotFoundException('Agent introuvable');
    return agent;
  }

  async create(dto: CreateAgentDto, compteId: string) {
    const existant = await this.prisma.agent.findFirst({
      where: { compteId, telephone: dto.telephone },
    });
    if (existant) {
      throw new BadRequestException('Un agent avec ce téléphone existe déjà');
    }

    return this.prisma.agent.create({
      data: {
        compteId,
        nom: dto.nom,
        telephone: dto.telephone,
        adresse: dto.adresse,
        commissionJournaliere: dto.commissionJournaliere ?? 500,
        pourcentageAgent: dto.pourcentageAgent ?? 50,
      },
    });
  }

  async update(id: string, dto: UpdateAgentDto, compteId: string) {
    await this.findOne(id, compteId);

    if (dto.telephone) {
      const doublon = await this.prisma.agent.findFirst({
        where: { compteId, telephone: dto.telephone, NOT: { id } },
      });
      if (doublon) {
        throw new BadRequestException('Un autre agent utilise déjà ce téléphone');
      }
    }

    return this.prisma.agent.update({ where: { id }, data: dto });
  }

  // Supprime si aucun historique, sinon désactive
  async remove(id: string, compteId: string) {
    await this.findOne(id, compteId);

    const nbDotations = await this.prisma.dotationAgent.count({ where: { agentId: id } });
    const nbReglements = await this.prisma.reglementMensuel.count({ where: { agentId: id } });

    if (nbDotations > 0 || nbReglements > 0) {
      await this.prisma.agent.update({ where: { id }, data: { statut: 'INACTIF' } });
      return { message: "L'agent a un historique : il a été désactivé au lieu d'être supprimé" };
    }

    await this.prisma.agent.delete({ where: { id } });
    return { message: 'Agent supprimé avec succès' };
  }
}