export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const header = `
<div style="background:#C8102E;padding:16px 24px;text-align:center;">
  <span style="color:#fff;font-size:20px;font-weight:bold;">ICPE Picoty</span>
</div>`;

const footer = `
<div style="padding:16px 24px;text-align:center;color:#666;font-size:12px;">
  <p>Cet email a été envoyé automatiquement par la plateforme ICPE Picoty.</p>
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
    const tn = escapeHtml(testName);
    const sn = escapeHtml(siteName);
    const dd = escapeHtml(dueDate);
    return {
      subject: `Rappel : test "${testName}" à réaliser — ${siteName}`,
      html: wrap(`
        <h2 style="color:#1A1A1A;margin:0 0 12px;">Test à réaliser prochainement</h2>
        <p style="color:#333;">Le test <strong>${tn}</strong> pour le site <strong>${sn}</strong> doit être réalisé avant le <strong>${dd}</strong>.</p>
        <p style="color:#333;">Connectez-vous à la plateforme pour le compléter.</p>
      `),
    };
  },

  testOverdue(testName: string, siteName: string): { subject: string; html: string } {
    const tn = escapeHtml(testName);
    const sn = escapeHtml(siteName);
    return {
      subject: `URGENT : test en retard "${testName}" — ${siteName}`,
      html: wrap(`
        <h2 style="color:#EF4444;margin:0 0 12px;">Test en retard</h2>
        <p style="color:#333;">Le test <strong>${tn}</strong> pour le site <strong>${sn}</strong> est <strong style="color:#EF4444;">en retard</strong>.</p>
        <p style="color:#333;">Veuillez le réaliser dès que possible.</p>
      `),
    };
  },

  testReminderManual(testName: string, siteName: string, dueDate: string, adminName: string): { subject: string; html: string } {
    const tn = escapeHtml(testName);
    const sn = escapeHtml(siteName);
    const dd = escapeHtml(dueDate);
    const an = escapeHtml(adminName);
    return {
      subject: `RAPPEL : test en retard "${testName}" — ${siteName}`,
      html: wrap(`
        <h2 style="color:#EF4444;margin:0 0 12px;">Rappel de votre administrateur</h2>
        <p style="color:#333;">Votre administrateur <strong>${an}</strong> vous rappelle que le test <strong>${tn}</strong> pour le site <strong>${sn}</strong> est <strong style="color:#EF4444;">en retard</strong>.</p>
        <p style="color:#333;">Date limite : <strong>${dd}</strong></p>
        <p style="color:#333;">Veuillez le réaliser dès que possible en vous connectant à la plateforme.</p>
      `),
    };
  },

  testNonConform(testName: string, siteName: string, operatorName: string): { subject: string; html: string } {
    const tn = escapeHtml(testName);
    const sn = escapeHtml(siteName);
    const on = escapeHtml(operatorName);
    return {
      subject: `⚠ Test NON CONFORME — ${testName} — ${siteName}`,
      html: wrap(`
        <h2 style="color:#EF4444;margin:0 0 12px;">Alerte Non Conforme</h2>
        <p style="color:#333;">Le test <strong>${tn}</strong> pour le site <strong>${sn}</strong> a été réalisé par <strong>${on}</strong>.</p>
        <p style="color:#EF4444;font-weight:bold;font-size:16px;margin-top:16px;">RÉSULTAT : NON CONFORME</p>
      `),
    };
  },

  testReplayRequested(testName: string, siteName: string, reason: string): { subject: string; html: string } {
    const tn = escapeHtml(testName);
    const sn = escapeHtml(siteName);
    const rs = escapeHtml(reason);
    return {
      subject: `Rejeu demandé — ${testName} — ${siteName}`,
      html: wrap(`
        <h2 style="color:#2563eb;margin:0 0 12px;">Demande de rejeu</h2>
        <p style="color:#333;">Le test <strong>${tn}</strong> pour le site <strong>${sn}</strong> doit être refait.</p>
        <p style="color:#333;">Raison : <strong>${rs}</strong></p>
        <p style="color:#333;margin-top:12px;">Veuillez effectuer ce test à nouveau en vous connectant à la plateforme.</p>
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
            <td style="padding:8px 0;font-weight:bold;vertical-align:top;">Zone / Équipement</td>
            <td style="padding:8px 0;">${opts.equipmentArea}</td>
          </tr>
          <tr>
            <td style="padding:8px 0;font-weight:bold;vertical-align:top;">Description</td>
            <td style="padding:8px 0;white-space:pre-line;">${opts.description}</td>
          </tr>
          ${dateStr ? `<tr><td style="padding:8px 0;font-weight:bold;vertical-align:top;">Date souhaitée</td><td style="padding:8px 0;">${dateStr}</td></tr>` : ''}
          <tr>
            <td style="padding:8px 0;font-weight:bold;vertical-align:top;">Contact sur site</td>
            <td style="padding:8px 0;">${opts.contactName}<br><a href="tel:${opts.contactPhone}" style="color:#C8102E;">${opts.contactPhone}</a></td>
          </tr>
          <tr>
            <td style="padding:8px 0;font-weight:bold;vertical-align:top;">Demandeur</td>
            <td style="padding:8px 0;">${opts.requesterName} (${opts.requesterEmail})</td>
          </tr>
          ${opts.fileCount > 0 ? `<tr><td style="padding:8px 0;font-weight:bold;vertical-align:top;">Pièces jointes</td><td style="padding:8px 0;">${opts.fileCount} fichier${opts.fileCount > 1 ? 's' : ''} attaché${opts.fileCount > 1 ? 's' : ''}</td></tr>` : ''}
        </table>
      `),
    };
  },

  vpExpiringSoon(docName: string, siteName: string, expiresAt: string): { subject: string; html: string } {
    const dn = escapeHtml(docName);
    const sn = escapeHtml(siteName);
    const ea = escapeHtml(expiresAt);
    return {
      subject: `VP bientôt expiré — ${docName} — ${siteName}`,
      html: wrap(`
        <h2 style="color:#F59E0B;margin:0 0 12px;">Document VP bientôt expiré</h2>
        <p style="color:#333;">Le document <strong>${dn}</strong> du site <strong>${sn}</strong> expire le <strong>${ea}</strong>.</p>
        <p style="color:#333;">Veuillez planifier le renouvellement de cette visite périodique.</p>
      `),
    };
  },

  vpExpired(docName: string, siteName: string, expiredAt: string): { subject: string; html: string } {
    const dn = escapeHtml(docName);
    const sn = escapeHtml(siteName);
    const ea = escapeHtml(expiredAt);
    return {
      subject: `⚠ VP EXPIRÉ — ${docName} — ${siteName}`,
      html: wrap(`
        <h2 style="color:#EF4444;margin:0 0 12px;">Document VP expiré</h2>
        <p style="color:#333;">Le document <strong>${dn}</strong> du site <strong>${sn}</strong> a expiré le <strong style="color:#EF4444;">${ea}</strong>.</p>
        <p style="color:#333;">Ce document de visite périodique doit être renouvelé de toute urgence.</p>
      `),
    };
  },

  testCompleted(testName: string, siteName: string, operatorName: string, isConform: boolean): { subject: string; html: string } {
    const statusColor = isConform ? '#22C55E' : '#EF4444';
    const statusLabel = isConform ? 'Conforme' : 'Non conforme';
    const tn = escapeHtml(testName);
    const sn = escapeHtml(siteName);
    const on = escapeHtml(operatorName);
    return {
      subject: `Test réalisé : "${testName}" — ${siteName} (${statusLabel})`,
      html: wrap(`
        <h2 style="color:#1A1A1A;margin:0 0 12px;">Test réalisé</h2>
        <p style="color:#333;">Le test <strong>${tn}</strong> pour le site <strong>${sn}</strong> a été réalisé par <strong>${on}</strong>.</p>
        <p style="color:#333;">Résultat : <strong style="color:${statusColor};">${statusLabel}</strong></p>
      `),
    };
  },
};
