import type { PrismaClient } from '@prisma/client';

let disconnected = false;

/**
 * Garantiza una sola desconexión al final de la suite de tests.
 * Espera a que `$disconnect()` resuelva antes de marcar el flag.
 */
export async function disconnectPrismaOnce(prisma: PrismaClient): Promise<void> {
    if (disconnected) {
        return;
    }
    await prisma.$disconnect();
    disconnected = true;
}
