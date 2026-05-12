import type { PrismaClient } from '@prisma/client';
import { NotFoundError } from '../errors';

function computeAverageScore(interviews: { score: number | null }[]): number | null {
    const scores = interviews
        .map((i) => i.score)
        .filter((s): s is number => s !== null && s !== undefined);
    if (scores.length === 0) {
        return null;
    }
    return scores.reduce((a, b) => a + b, 0) / scores.length;
}

/**
 * Candidatos de una posición con nombre completo, nombre del paso actual y media de entrevistas.
 */
export async function getCandidatesByPositionId(
    prisma: Pick<PrismaClient, 'position' | 'application'>,
    positionId: number
) {
    const position = await prisma.position.findUnique({ where: { id: positionId } });
    if (!position) {
        throw new NotFoundError('Position not found');
    }

    const applications = await prisma.application.findMany({
        where: { positionId },
        include: {
            candidate: true,
            interviewStep: true,
            interviews: true,
        },
    });

    return applications.map((app) => ({
        fullName: `${app.candidate.firstName} ${app.candidate.lastName}`.trim(),
        currentInterviewStep: app.interviewStep.name,
        averageScore: computeAverageScore(app.interviews),
    }));
}
