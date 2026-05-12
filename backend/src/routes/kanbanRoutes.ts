import { Router, Request, Response, NextFunction } from 'express';
import { NotFoundError } from '../application/errors';
import { updateCandidateStage } from '../application/services/candidateStageService';
import { getCandidatesByPositionId } from '../application/services/positionCandidatesService';

const router = Router();

router.get('/positions/:positionId/candidates', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const positionId = parseInt(req.params.positionId, 10);
        if (Number.isNaN(positionId)) {
            return res.status(400).json({ error: 'Invalid position id' });
        }
        const result = await getCandidatesByPositionId(req.prisma, positionId);
        return res.status(200).json(result);
    } catch (error) {
        if (error instanceof NotFoundError) {
            return res.status(404).json({ error: error.message });
        }
        return next(error);
    }
});

router.put('/candidates/:candidateId/stage', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const candidateId = parseInt(req.params.candidateId, 10);
        if (Number.isNaN(candidateId)) {
            return res.status(400).json({ error: 'Invalid candidate id' });
        }
        const body = req.body as Record<string, unknown>;
        const applicationId = body.applicationId;
        const interviewStepId = body.interviewStepId;
        if (
            typeof applicationId !== 'number' ||
            typeof interviewStepId !== 'number' ||
            Number.isNaN(applicationId) ||
            Number.isNaN(interviewStepId)
        ) {
            return res.status(400).json({ error: 'applicationId and interviewStepId are required as integers' });
        }
        const result = await updateCandidateStage(req.prisma, candidateId, {
            applicationId,
            interviewStepId,
        });
        return res.status(200).json(result);
    } catch (error) {
        if (error instanceof NotFoundError) {
            return res.status(404).json({ error: error.message });
        }
        return next(error);
    }
});

export default router;
