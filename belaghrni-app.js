import { AUTHORITIES, URGENCY_LABELS_AR } from './aiClassifier.js';

export function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function generateTicketId() {
  return `BLG-2026-${Math.floor(1000 + Math.random() * 9000)}`;
}

export function renderRejectionMessage(result) {
  const reasonAr =
    result?.rejection_reason_ar ||
    'حدث خطأ في الصورة أو المشكلة المختارة. يرجى إرفاق صورة واضحة لمشكلة بلدية صالحة (حفرة، تسرب ماء/غاز، عمود إنارة، أو كابل).';
  const reasonFr =
    result?.rejection_reason_fr ||
    "Erreur sur la photo ou le problème sélectionné. Veuillez fournir une photo valide d'un problème municipal.";

  return `
    <div class="rejection-card">
      <div class="rejection-head">
        <span class="rejection-icon" aria-hidden="true">⚠️</span>
        <div>
          <strong>لم يتم قبول البلاغ • Signalement non valide</strong>
          <span class="rejection-sub">يرجى التحقق من الصورة أو المشكلة المختارة</span>
        </div>
      </div>
      <p class="rejection-body">${escapeHtml(reasonAr)}</p>
      <p class="rejection-body-fr" dir="ltr">${escapeHtml(reasonFr)}</p>
    </div>
  `;
}

export function renderRoutingCard(result, { ticketId = generateTicketId(), locationLabel = '' } = {}) {
  if (!result?.is_valid_municipal_issue || result.routed_authority === 'Invalid') {
    return renderRejectionMessage(result);
  }

  const authKey = result.routed_authority || 'APC / البلدية';
  const authMeta = AUTHORITIES[authKey] || AUTHORITIES['APC / البلدية'];
  const urgency = (result.urgency || 'Medium').toLowerCase();
  const urgencyClass = ['critical', 'high', 'medium', 'low'].includes(urgency)
    ? `urgency-${urgency}`
    : 'urgency-medium';
  const urgencyAr = URGENCY_LABELS_AR[result.urgency] || result.urgency || 'متوسط';
  const confidencePct = Math.round(
    (Number(result.confidence_score) <= 1
      ? Number(result.confidence_score) * 100
      : Number(result.confidence_score)) || 85
  );
  const hotline = authMeta.hotline;

  return `
    <div class="routing-card">
      <div class="rc-top-row">
        <span class="ticket-pill" dir="ltr">#${escapeHtml(ticketId)}</span>
        <span class="urgency-badge ${urgencyClass}">
          <span>●</span>
          <span>${escapeHtml(urgencyAr)}</span>
          <span dir="ltr">(${escapeHtml(result.urgency || 'Medium')})</span>
        </span>
      </div>

      <div class="rc-authority-box">
        <div>
          <div class="rc-auth-label">الجهة المختصة المحوّل إليها • Autorité assignée</div>
          <div class="rc-auth-name">${escapeHtml(authMeta.fullAr)}</div>
        </div>
        <span class="rc-auth-code" dir="ltr">${escapeHtml(authMeta.code)}</span>
      </div>

      <div class="rc-category-grid">
        <div class="rc-info-cell">
          <span class="rc-cell-label">تصنيف المشكلة • Catégorie</span>
          <div class="rc-cell-val">${escapeHtml(result.issue_category || 'بلاغ بلدي')}</div>
        </div>

        <div class="rc-info-cell">
          <span class="rc-cell-label">نسبة التطابق • Fiabilité</span>
          <div class="rc-cell-val" dir="ltr">${confidencePct}%</div>
          <div class="confidence-bar-track">
            <div class="confidence-bar-fill" style="width: ${Math.min(100, Math.max(10, confidencePct))}%"></div>
          </div>
        </div>
      </div>

      ${
        locationLabel
          ? `<div class="rc-info-cell">
               <span class="rc-cell-label">الموقع المسجل • Localisation</span>
               <div class="rc-cell-val">${escapeHtml(locationLabel)}</div>
             </div>`
          : ''
      }

      <div class="rc-summaries">
        <div class="summary-box">
          <small>الملخص بالعربية (AR)</small>
          <p>${escapeHtml(result.summary_ar)}</p>
        </div>
        <div class="summary-box summary-fr" dir="ltr">
          <small>Résumé en Français (FR)</small>
          <p>${escapeHtml(result.summary_fr)}</p>
        </div>
      </div>

      ${
        result.recommended_action
          ? `<div class="rc-info-cell">
               <span class="rc-cell-label">الإجراء الميداني المقترح • Action recommandée</span>
               <div class="rc-cell-val">${escapeHtml(result.recommended_action)}</div>
             </div>`
          : ''
      }

      <div class="rc-actions-row">
        ${
          hotline
            ? `<a href="tel:${escapeHtml(hotline)}" class="btn-direct-call">
                 <span>📞 اتصال مباشر بـ ${escapeHtml(authMeta.nameAr)}</span>
                 <span dir="ltr">(${escapeHtml(hotline)})</span>
               </a>`
            : ''
        }
        <button
          type="button"
          class="btn-secondary-sm js-copy-ticket"
          data-ticket="${escapeHtml(ticketId)}"
          data-summary="${escapeHtml(`${result.routed_authority}${hotline ? ` (${hotline})` : ''} | ${result.urgency} | ${result.summary_ar} / ${result.summary_fr}`)}"
        >
          نسخ البلاغ
        </button>
      </div>
    </div>
  `;
}
