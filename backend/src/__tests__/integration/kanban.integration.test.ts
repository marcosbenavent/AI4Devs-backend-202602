/**
 * Tests de integración (Supertest + Prisma real).
 * Requiere base de datos disponible según backend/prisma/schema.prisma / DATABASE_URL.
 */
import request from 'supertest';
import { app, prisma } from '../../index';
import { disconnectPrismaOnce } from '../../test/disconnectPrismaOnce';

jest.setTimeout(30000);

afterAll(async () => {
    await disconnectPrismaOnce(prisma);
});

describe('GET /positions/:positionId/candidates', () => {
    type FixtureIds = {
        companyId: number;
        flowId: number;
        typeId: number;
        stepOneId: number;
        stepTwoId: number;
        positionId: number;
        candidateId: number;
        applicationId: number;
        employeeId: number;
    };

    let ids: FixtureIds;

    const cleanup = async () => {
        if (!ids) return;
        await prisma.interview.deleteMany({ where: { applicationId: ids.applicationId } }).catch(() => undefined);
        await prisma.application.deleteMany({ where: { id: ids.applicationId } }).catch(() => undefined);
        await prisma.position.deleteMany({ where: { id: ids.positionId } }).catch(() => undefined);
        await prisma.interviewStep.deleteMany({ where: { interviewFlowId: ids.flowId } }).catch(() => undefined);
        await prisma.interviewFlow.deleteMany({ where: { id: ids.flowId } }).catch(() => undefined);
        await prisma.interviewType.deleteMany({ where: { id: ids.typeId } }).catch(() => undefined);
        await prisma.employee.deleteMany({ where: { id: ids.employeeId } }).catch(() => undefined);
        await prisma.candidate.deleteMany({ where: { id: ids.candidateId } }).catch(() => undefined);
        await prisma.company.deleteMany({ where: { id: ids.companyId } }).catch(() => undefined);
    };

    beforeEach(async () => {
        const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;

        const company = await prisma.company.create({
            data: { name: `IT-co-${suffix}` },
        });

        const flow = await prisma.interviewFlow.create({
            data: { description: `flow-${suffix}` },
        });

        const interviewType = await prisma.interviewType.create({
            data: { name: `type-${suffix}` },
        });

        const stepOne = await prisma.interviewStep.create({
            data: {
                interviewFlowId: flow.id,
                interviewTypeId: interviewType.id,
                name: 'Screening',
                orderIndex: 0,
            },
        });

        const stepTwo = await prisma.interviewStep.create({
            data: {
                interviewFlowId: flow.id,
                interviewTypeId: interviewType.id,
                name: 'Technical',
                orderIndex: 1,
            },
        });

        const position = await prisma.position.create({
            data: {
                companyId: company.id,
                interviewFlowId: flow.id,
                title: `Role-${suffix}`,
                description: 'Integration role',
                location: 'Remote',
                jobDescription: 'Build features',
            },
        });

        const candidate = await prisma.candidate.create({
            data: {
                firstName: 'Ada',
                lastName: 'Lovelace',
                email: `ada.${suffix}@test.example`,
            },
        });

        const application = await prisma.application.create({
            data: {
                positionId: position.id,
                candidateId: candidate.id,
                applicationDate: new Date(),
                currentInterviewStep: stepOne.id,
            },
        });

        const employee = await prisma.employee.create({
            data: {
                companyId: company.id,
                name: `Rec-${suffix}`,
                email: `rec.${suffix}@test.example`,
                role: 'recruiter',
            },
        });

        await prisma.interview.create({
            data: {
                applicationId: application.id,
                interviewStepId: stepOne.id,
                employeeId: employee.id,
                interviewDate: new Date(),
                score: 9,
            },
        });

        ids = {
            companyId: company.id,
            flowId: flow.id,
            typeId: interviewType.id,
            stepOneId: stepOne.id,
            stepTwoId: stepTwo.id,
            positionId: position.id,
            candidateId: candidate.id,
            applicationId: application.id,
            employeeId: employee.id,
        };
    });

    afterEach(async () => {
        await cleanup();
    });

    it('200: devuelve array de candidatos con fullName, paso y averageScore', async () => {
        const res = await request(app).get(`/positions/${ids.positionId}/candidates`);

        expect(res.status).toBe(200);
        expect(Array.isArray(res.body)).toBe(true);
        expect(res.body).toHaveLength(1);
        expect(res.body[0]).toMatchObject({
            fullName: 'Ada Lovelace',
            currentInterviewStep: 'Screening',
            averageScore: 9,
        });
    });

    it('404: posición inexistente', async () => {
        const nonExistentPositionId = ids.positionId + 100_000_000;

        const res = await request(app).get(`/positions/${nonExistentPositionId}/candidates`);

        expect(res.status).toBe(404);
        expect(res.body).toMatchObject({ error: 'Position not found' });
    });
});

describe('PUT /candidates/:candidateId/stage', () => {
    type StageFixtureIds = {
        companyId: number;
        flowId: number;
        typeId: number;
        stepOneId: number;
        stepTwoId: number;
        positionId: number;
        candidateId: number;
        applicationId: number;
    };

    let ids: StageFixtureIds;

    const cleanup = async () => {
        if (!ids) return;
        await prisma.application.deleteMany({ where: { id: ids.applicationId } }).catch(() => undefined);
        await prisma.position.deleteMany({ where: { id: ids.positionId } }).catch(() => undefined);
        await prisma.interviewStep.deleteMany({ where: { interviewFlowId: ids.flowId } }).catch(() => undefined);
        await prisma.interviewFlow.deleteMany({ where: { id: ids.flowId } }).catch(() => undefined);
        await prisma.interviewType.deleteMany({ where: { id: ids.typeId } }).catch(() => undefined);
        await prisma.candidate.deleteMany({ where: { id: ids.candidateId } }).catch(() => undefined);
        await prisma.company.deleteMany({ where: { id: ids.companyId } }).catch(() => undefined);
    };

    beforeEach(async () => {
        const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;

        const company = await prisma.company.create({
            data: { name: `ST-co-${suffix}` },
        });

        const flow = await prisma.interviewFlow.create({
            data: { description: `st-flow-${suffix}` },
        });

        const interviewType = await prisma.interviewType.create({
            data: { name: `st-type-${suffix}` },
        });

        const stepOne = await prisma.interviewStep.create({
            data: {
                interviewFlowId: flow.id,
                interviewTypeId: interviewType.id,
                name: 'Paso uno',
                orderIndex: 0,
            },
        });

        const stepTwo = await prisma.interviewStep.create({
            data: {
                interviewFlowId: flow.id,
                interviewTypeId: interviewType.id,
                name: 'Paso dos',
                orderIndex: 1,
            },
        });

        const position = await prisma.position.create({
            data: {
                companyId: company.id,
                interviewFlowId: flow.id,
                title: `Job-${suffix}`,
                description: 'Job desc',
                location: 'Madrid',
                jobDescription: 'Develop',
            },
        });

        const candidate = await prisma.candidate.create({
            data: {
                firstName: 'Alan',
                lastName: 'Turing',
                email: `alan.${suffix}@test.example`,
            },
        });

        const application = await prisma.application.create({
            data: {
                positionId: position.id,
                candidateId: candidate.id,
                applicationDate: new Date(),
                currentInterviewStep: stepOne.id,
            },
        });

        ids = {
            companyId: company.id,
            flowId: flow.id,
            typeId: interviewType.id,
            stepOneId: stepOne.id,
            stepTwoId: stepTwo.id,
            positionId: position.id,
            candidateId: candidate.id,
            applicationId: application.id,
        };
    });

    afterEach(async () => {
        await cleanup();
    });

    it('200: actualiza la fase correctamente', async () => {
        const res = await request(app)
            .put(`/candidates/${ids.candidateId}/stage`)
            .send({ applicationId: ids.applicationId, interviewStepId: ids.stepTwoId });

        expect(res.status).toBe(200);
        expect(res.body).toMatchObject({
            message: 'Stage updated successfully',
            application: {
                id: ids.applicationId,
                currentInterviewStep: 'Paso dos',
            },
        });
    });

    it('404: candidato inexistente (param no coincide con la candidatura)', async () => {
        const wrongCandidateId = ids.candidateId + 50_000_000;

        const res = await request(app)
            .put(`/candidates/${wrongCandidateId}/stage`)
            .send({ applicationId: ids.applicationId, interviewStepId: ids.stepTwoId });

        expect(res.status).toBe(404);
        expect(res.body).toMatchObject({ error: 'Application not found' });
    });

    it('400: body incompleto', async () => {
        const res = await request(app).put(`/candidates/${ids.candidateId}/stage`).send({});

        expect(res.status).toBe(400);
        expect(res.body).toMatchObject({
            error: 'applicationId and interviewStepId are required as integers',
        });
    });
});
