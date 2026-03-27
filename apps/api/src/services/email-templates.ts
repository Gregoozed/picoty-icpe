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
