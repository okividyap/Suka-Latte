// CoffeeFlow POS - Audit Trail Service (PRD Section 3.1 & 9.2)

class AuditService {
  constructor() {
    this.logs = this.loadLogs();
  }

  loadLogs() {
    try {
      const saved = localStorage.getItem('coffeeflow_audit_logs');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return [
      {
        id: 'aud-init-01',
        actor_name: 'System Bootstrap',
        action: 'OUTLET_INITIALIZED',
        entity_type: 'OUTLET',
        entity_id: 'outlet-01',
        details: 'CoffeeFlow POS v1.0 diinisialisasi untuk outlet Sanur (Asia/Makassar WITA).',
        created_at: new Date(Date.now() - 3600000).toISOString()
      }
    ];
  }

  saveLogs() {
    try {
      localStorage.setItem('coffeeflow_audit_logs', JSON.stringify(this.logs.slice(0, 200)));
    } catch (e) {}
  }

  log(actorName, action, entityType, entityId, details, beforeData = null, afterData = null) {
    const entry = {
      id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      actor_name: actorName || 'System',
      action,
      entity_type: entityType,
      entity_id: entityId,
      details,
      before_data: beforeData,
      after_data: afterData,
      created_at: new Date().toISOString()
    };
    this.logs.unshift(entry);
    this.saveLogs();
    return entry;
  }

  getLogs() {
    return this.logs;
  }
}

export const auditService = new AuditService();
