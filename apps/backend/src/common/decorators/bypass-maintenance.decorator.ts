import { SetMetadata } from '@nestjs/common';

export const BYPASS_MAINTENANCE_KEY = 'bypassMaintenance';

/**
 * Lets a route work while the system is closed for maintenance
 * (login, token refresh, profile and the status endpoint itself).
 */
export const BypassMaintenance = () => SetMetadata(BYPASS_MAINTENANCE_KEY, true);
