const maskEmail = (email) => {
  if (!email || !email.includes('@')) return '***';
  const [local, domain] = email.split('@');
  if (local.length <= 2) {
    return `${local[0]}***@${domain}`;
  }
  return `${local.slice(0, 2)}${'*'.repeat(Math.min(local.length - 2, 5))}@${domain}`;
};

const maskPhone = (phone) => {
  if (!phone) return '***';
  const cleaned = String(phone).trim();
  if (cleaned.length <= 4) return '*'.repeat(cleaned.length);
  return `${'*'.repeat(Math.max(cleaned.length - 4, 3))}${cleaned.slice(-4)}`;
};

const sanitizePublicJob = (jobDoc) => {
  const job = jobDoc.toObject ? jobDoc.toObject() : jobDoc;
  const providerObj = job.provider && typeof job.provider === 'object' ? job.provider : null;

  return {
    _id: job._id,
    trackingCode: job.trackingCode,
    status: job.status,
    priority: job.priority,
    equipment: job.equipment,
    reportedProblem: job.reportedProblem,
    diagnosticNotes: job.diagnosticNotes,
    estimatedCompletionDate: job.estimatedCompletionDate,
    completedAt: job.completedAt,
    createdAt: job.createdAt,
    updatedAt: job.updatedAt,
    customerSummary: {
      name: job.customerInfo?.name || 'Customer',
      maskedEmail: maskEmail(job.customerInfo?.email),
      maskedPhone: maskPhone(job.customerInfo?.phone),
    },
    providerSummary: providerObj
      ? {
          name: providerObj.name,
          businessName: providerObj.businessName || providerObj.name,
        }
      : null,
  };
};

module.exports = {
  maskEmail,
  maskPhone,
  sanitizePublicJob,
};
