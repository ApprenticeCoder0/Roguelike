export interface ServerMaintenanceState {
  updating: boolean;
  message: string;
  updatedAt: string;
  updatedBy: string | null;
}

const DEFAULT_MAINTENANCE_MESSAGE =
  'Servidor em Atualização — O modo Co-op Online está temporariamente pausado durante a manutenção.';

const DEFAULT_NORMAL_MESSAGE = 'Servidor operacional.';

export class ServerStatusController {
  private state: ServerMaintenanceState;

  constructor(initialUpdating: boolean = process.env.SERVER_UPDATING === 'true') {
    this.state = {
      updating: initialUpdating,
      message: initialUpdating ? DEFAULT_MAINTENANCE_MESSAGE : DEFAULT_NORMAL_MESSAGE,
      updatedAt: new Date().toISOString(),
      updatedBy: initialUpdating ? 'env:SERVER_UPDATING' : null,
    };
  }

  public getStatus(): ServerMaintenanceState {
    return { ...this.state };
  }

  public isUpdating(): boolean {
    return this.state.updating;
  }

  public isCoopBlocked(): boolean {
    return this.state.updating;
  }

  public setUpdating(
    updating: boolean,
    customMessage?: string,
    updatedBy: string | null = 'admin'
  ): ServerMaintenanceState {
    const trimmed = typeof customMessage === 'string' ? customMessage.trim().slice(0, 140) : '';
    this.state = {
      updating: Boolean(updating),
      message:
        trimmed ||
        (updating ? DEFAULT_MAINTENANCE_MESSAGE : DEFAULT_NORMAL_MESSAGE),
      updatedAt: new Date().toISOString(),
      updatedBy,
    };
    return this.getStatus();
  }
}
