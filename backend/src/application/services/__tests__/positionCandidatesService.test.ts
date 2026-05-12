jest.mock('@prisma/client', () => ({
    PrismaClient: jest.fn(),
}));

import type { PrismaClient } from '@prisma/client';
import { NotFoundError } from '../../errors';
import { getCandidatesByPositionId } from '../positionCandidatesService';

describe('getCandidatesByPositionId', () => {
    let positionFindUnique: jest.Mock;
    let applicationFindMany: jest.Mock;
    let prisma: Pick<PrismaClient, 'position' | 'application'>;

    beforeEach(() => {
        positionFindUnique = jest.fn();
        applicationFindMany = jest.fn();
        prisma = {
            position: {
                findUnique: positionFindUnique,
            },
            application: {
                findMany: applicationFindMany,
            },
        } as unknown as Pick<PrismaClient, 'position' | 'application'>;
    });

    it('lanza NotFoundError con código 404 cuando la posición no existe', async () => {
        expect.assertions(2);
        positionFindUnique.mockResolvedValue(null);

        try {
            await getCandidatesByPositionId(prisma, 999);
        } catch (error) {
            expect(error).toBeInstanceOf(NotFoundError);
            expect(error).toMatchObject({ statusCode: 404, message: 'Position not found' });
            return;
        }
        throw new Error('Se esperaba NotFoundError');
    });

    it('devuelve array vacío cuando la posición existe pero no hay candidatos', async () => {
        positionFindUnique.mockResolvedValue({ id: 1 });
        applicationFindMany.mockResolvedValue([]);

        const result = await getCandidatesByPositionId(prisma, 1);

        expect(result).toEqual([]);
        expect(applicationFindMany).toHaveBeenCalledWith({
            where: { positionId: 1 },
            include: {
                candidate: true,
                interviewStep: true,
                interviews: true,
            },
        });
    });

    it('devuelve fullName, currentInterviewStep (nombre del paso) y averageScore', async () => {
        positionFindUnique.mockResolvedValue({ id: 1 });
        applicationFindMany.mockResolvedValue([
            {
                candidate: { firstName: 'Ana', lastName: 'García' },
                interviewStep: { name: 'Entrevista técnica' },
                interviews: [{ score: 8 }, { score: 10 }],
            },
        ]);

        const result = await getCandidatesByPositionId(prisma, 1);

        expect(result).toEqual([
            {
                fullName: 'Ana García',
                currentInterviewStep: 'Entrevista técnica',
                averageScore: 9,
            },
        ]);
    });

    it('averageScore es null cuando todas las entrevistas tienen score null', async () => {
        positionFindUnique.mockResolvedValue({ id: 1 });
        applicationFindMany.mockResolvedValue([
            {
                candidate: { firstName: 'Luis', lastName: 'Pérez' },
                interviewStep: { name: 'Screening' },
                interviews: [{ score: null }, { score: null }],
            },
        ]);

        const result = await getCandidatesByPositionId(prisma, 1);

        expect(result[0].averageScore).toBeNull();
    });
});
