const header = `
<div style="background:#C8102E;padding:16px 24px;text-align:center;">
  <span style="color:#fff;font-size:20px;font-weight:bold;">ICPE Picoty</span>
</div>`;

const footer = `
<div style="padding:16px 24px;text-align:center;color:#666;font-size:12px;">
  <p>Cet email a ete envoye automatiquement par la plateforme ICPE Picoty.</p>
</div>`;

function wrap(content: string): string {
  return `<!DOCTYPE html><html><body style="margin:0;padding:0;font-family:Arial,sans-serif;background:#f5f5f5;">
<div style="max-width:600px;margin:20px auto;background:#fff;border-radius:8px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.1);">
${header}
<div style="padding:24px;">${content}</div>
${footer}
</div></body></html>`;
}

export const emailTemplates = {
  testDueSoon(testName: string, siteName: string, dueDate: string): { subject: string; html: string } {
    return {
      subject: `Rappel : test "${testName}" a realiser — ${siteName}`,
      html: wrap(`
        <h2 style="color:#1A1A1A;margin:0 0 12px;">Test a realiser prochainement</h2>
        <p style="color:#333;">Le test <strong>${testName}</strong> pour le site <strong>${siteName}</strong> doit etre realise avant le <strong>${dueDate}</strong>.</p>
        <p style="color:#333;">Connectez-vous a la plateforme pour le completer.</p>
      `),
    };
  },

  testOverdue(testName: string, siteName: string): { subject: string; html: string } {
    return {
      subject: `URGENT : test en retard "${testName}" — ${siteName}`,
      html: wrap(`
        <h2 style="color:#EF4444;margin:0 0 12px;">Test en retard</h2>
        <p style="color:#333;">Le test <strong>${testName}</strong> pour le site <strong>${siteName}</strong> est <strong style="color:#EF4444;">en retard</strong>.</p>
        <p style="color:#333;">Veuillez le realiser des que possible.</p>
      `),
    };
  },

  testReminderManual(testName: string, siteName: string, dueDate: string, adminName: string): { subject: string; html: string } {
    return {
      subject: `RAPPEL : test en retard "${testName}" — ${siteName}`,
      html: wrap(`
        <h2 style="color:#EF4444;margin:0 0 12px;">Rappel de votre administrateur</h2>
        <p style="color:#333;">Votre administrateur <strong>${adminName}</strong> vous rappelle que le test <strong>${testName}</strong> pour le site <strong>${siteName}</strong> est <strong style="color:#EF4444;">en retard</strong>.</p>
        <p style="color:#333;">Date limite : <strong>${dueDate}</strong></p>
        <p style="color:#333;">Veuillez le realiser des que possible en vous connectant a la plateforme.</p>
      `),
    };
  },

  testNonConform(testName: string, siteName: string, operatorName: string): { subject: string; html: string } {
    return {
      subject: `⚠ Test NON CONFORME — ${testName} — ${siteName}`,
      html: wrap(`
        <h2 style="color:#EF4444;margin:0 0 12px;">Alerte Non Conforme</h2>
        <p style="color:#333;">Le test <strong>${testName}</strong> pour le site <strong>${siteName}</strong> a ete realise par <strong>${operatorName}</strong>.</p>
        <p style="color:#EF4444;font-weight:bold;font-size:16px;margin-top:16px;">RESULTAT : NON CONFORME</p>
      `),
    };
  },

  testReplayRequested(testName: string, siteName: string, reason: string): { subject: string; html: string } {
    return {
      subject: `Rejeu demande — ${testName} — ${siteName}`,
      html: wrap(`
        <h2 style="color:#2563eb;margin:0 0 12px;">Demande de rejeu</h2>
        <p style="color:#333;">Le test <strong>${testName}</strong> pour le site <strong>${siteName}</strong> doit etre refait.</p>
        <p style="color:#333;">Raison : <strong>${reason}</strong></p>
        <p style="color:#333;margin-top:12px;">Veuillez effectuer ce test a nouveau en vous connectant a la plateforme.</p>
      `),
    };
  },

  interventionRequest(opts: {
    siteName: string;
    siteAddress: string | null;
    urgency: 'urgente' | 'sous_48h' | 'planifiable';
    equipmentArea: string;
    description: string;
    preferredDate: string | null;
    contactName: string;
    contactPhone: string;
    requesterName: string;
    requesterEmail: string;
    fileCount: number;
  }): { subject: string; html: string } {
    const urgencyMap = {
      urgente: { label: 'URGENTE', color: '#EF4444', bg: '#FEE2E2' },
      sous_48h: { label: 'SOUS 48H', color: '#F59E0B', bg: '#FEF3C7' },
      planifiable: { label: 'PLANIFIABLE', color: '#6B7280', bg: '#F3F4F6' },
    };
    const u = urgencyMap[opts.urgency];
    const dateStr = opts.preferredDate
      ? new Date(opts.preferredDate).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' })
      : null;
    return {
      subject: `[INTERVENTION ${u.label}] ${opts.siteName} — ${opts.equipmentArea}`,
      html: wrap(`
        <div style="display:inline-block;padding:4px 12px;border-radius:4px;background:${u.bg};color:${u.color};font-weight:bold;font-size:13px;margin-bottom:16px;">
          ${u.label}
        </div>
        <h2 style="color:#1A1A1A;margin:0 0 16px;">Demande d'intervention</h2>

        <table style="width:100%;border-collapse:collapse;font-size:14px;color:#333;">
          <tr>
            <td style="padding:8px 0;font-weight:bold;width:140px;vertical-align:top;">Site</td>
            <td style="padding:8px 0;">${opts.siteName}${opts.siteAddress ? `<br><span style="color:#888;font-size:12px;">${opts.siteAddress}</span>` : ''}</td>
          </tr>
          <tr>
            <td style="padding:8px 0;font-weight:bold;vertical-align:top;">Zone / Equipement</td>
            <td style="padding:8px 0;">${opts.equipmentArea}</td>
          </tr>
          <tr>
            <td style="padding:8px 0;font-weight:bold;vertical-align:top;">Description</td>
            <td style="padding:8px 0;white-space:pre-line;">${opts.description}</td>
          </tr>
          ${dateStr ? `<tr><td style="padding:8px 0;font-weight:bold;vertical-align:top;">Date souhaitee</td><td style="padding:8px 0;">${dateStr}</td></tr>` : ''}
          <tr>
            <td style="padding:8px 0;font-weight:bold;vertical-align:top;">Contact sur site</td>
            <td style="padding:8px 0;">${opts.contactName}<br><a href="tel:${opts.contactPhone}" style="color:#C8102E;">${opts.contactPhone}</a></td>
          </tr>
          <tr>
            <td style="padding:8px 0;font-weight:bold;vertical-align:top;">Demandeur</td>
            <td style="padding:8px 0;">${opts.requesterName} (${opts.requesterEmail})</td>
          </tr>
          ${opts.fileCount > 0 ? `<tr><td style="padding:8px 0;font-weight:bold;vertical-align:top;">Pieces jointes</td><td style="padding:8px 0;">${opts.fileCount} fichier${opts.fileCount > 1 ? 's' : ''} attache${opts.fileCount > 1 ? 's' : ''}</td></tr>` : ''}
        </table>
      `),
    };
  },

  testCompleted(testName: string, siteName: string, operatorName: string, isConform: boolean): { subject: string; html: string } {
    const statusColor = isConform ? '#22C55E' : '#EF4444';
    const statusLabel = isConform ? 'Conforme' : 'Non conforme';
    return {
      subject: `Test realise : "${testName}" — ${siteName} (${statusLabel})`,
      html: wrap(`
        <h2 style="color:#1A1A1A;margin:0 0 12px;">Test realise</h2>
        <p style="color:#333;">Le test <strong>${testName}</strong> pour le site <strong>${siteName}</strong> a ete realise par <strong>${operatorName}</strong>.</p>
        <p style="color:#333;">Resultat : <strong style="color:${statusColor};">${statusLabel}</strong></p>
      `),
    };
  },
};
