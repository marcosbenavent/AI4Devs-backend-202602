import type { PrismaClient } from '@prisma/client';
import { NotFoundError } from '../errors';

export type StageUpdatePayload = {
    applicationId: number;
    interviewStepId: number;
};

/**
 * Actualiza el paso actual de una candidatura validando que pertenezca al candidato.
 */
export async function updateCandidateStage(
    prisma: Pick<PrismaClient, 'application'>,
    candidateId: number,
    payload: StageUpdatePayload
) {
    const application = await prisma.application.findUnique({
        where: { id: payload.applicationId },
        include: { candidate: true },
    });

    if (!application) {
        throw new NotFoundError('Application not found');
    }

    if (application.candidateId !== candidateId) {
        throw new NotFoundError('Application not found');
    }

    const updated = await prisma.application.update({
        where: { id: payload.applicationId },
        data: { currentInterviewStep: payload.interviewStepId },
        include: { interviewStep: true },
    });

    return {
        message: 'Stage updated successfully',
        application: {
            id: updated.id,
            currentInterviewStep: updated.interviewStep.name,
        },
    };
}
