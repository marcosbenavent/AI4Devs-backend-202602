jest.mock('@prisma/client', () => ({
    PrismaClient: jest.fn(),
}));

import type { PrismaClient } from '@prisma/client';
import { NotFoundError } from '../../errors';
import { updateCandidateStage } from '../candidateStageService';

describe('updateCandidateStage', () => {
    let applicationFindUnique: jest.Mock;
    let applicationUpdate: jest.Mock;
    let prisma: Pick<PrismaClient, 'application'>;

    beforeEach(() => {
        applicationFindUnique = jest.fn();
        applicationUpdate = jest.fn();
        prisma = {
            application: {
                findUnique: applicationFindUnique,
                update: applicationUpdate,
            },
        } as unknown as Pick<PrismaClient, 'application'>;
    });

    it('lanza NotFoundError con código 404 cuando la application no existe', async () => {
        expect.assertions(2);
        applicationFindUnique.mockResolvedValue(null);

        try {
            await updateCandidateStage(prisma, 10, {
                applicationId: 50,
                interviewStepId: 3,
            });
        } catch (error) {
            expect(error).toBeInstanceOf(NotFoundError);
            expect(error).toMatchObject({ statusCode: 404, message: 'Application not found' });
            return;
        }
        throw new Error('Se esperaba NotFoundError');
    });

    it('lanza NotFoundError con código 404 cuando la application no pertenece al candidato', async () => {
        expect.assertions(2);
        applicationFindUnique.mockResolvedValue({
            id: 50,
            candidateId: 99,
            candidate: {},
        });

        try {
            await updateCandidateStage(prisma, 10, {
                applicationId: 50,
                interviewStepId: 3,
            });
        } catch (error) {
            expect(error).toBeInstanceOf(NotFoundError);
            expect(error).toMatchObject({ statusCode: 404, message: 'Application not found' });
            return;
        }
        throw new Error('Se esperaba NotFoundError');
    });

    it('actualización válida devuelve la application con el nuevo interviewStep (nombre)', async () => {
        applicationFindUnique.mockResolvedValue({
            id: 50,
            candidateId: 10,
            candidate: {},
        });

        applicationUpdate.mockResolvedValue({
            id: 50,
            currentInterviewStep: 7,
            interviewStep: { name: 'Oferta' },
        });

        const result = await updateCandidateStage(prisma, 10, {
            applicationId: 50,
            interviewStepId: 7,
        });

        expect(result).toEqual({
            message: 'Stage updated successfully',
            application: {
                id: 50,
                currentInterviewStep: 'Oferta',
            },
        });

        expect(applicationUpdate).toHaveBeenCalledWith({
            where: { id: 50 },
            data: { currentInterviewStep: 7 },
            include: { interviewStep: true },
        });
    });
});
