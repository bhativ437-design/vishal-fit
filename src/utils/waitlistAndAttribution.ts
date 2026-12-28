export interface AttributionContext {
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  referralCode?: string;
  landingVariant: 'adaptive' | 'evidence';
  capturedAt: string;
}

export interface WaitlistEntry {
  id: string;
  email: string;
  goal: string;
  consentAccepted: boolean;
  attribution: AttributionContext;
  createdAt: string;
}

const WAITLIST_KEY = 'personall_beta_waitlist_v1';
const ATTRIBUTION_KEY = 'personall_attribution_v1';

export function captureAttributionFromUrl(
  search: string,
  variant: 'adaptive' | 'evidence' = 'adaptive'
): AttributionContext {
  const params = new URLSearchParams(search);
  const ctx: AttributionContext = {
    utmSource: params.get('utm_source') || undefined,
    utmMedium: params.get('utm_medium') || undefined,
    utmCampaign: params.get('utm_campaign') || undefined,
    referralCode: params.get('ref') || undefined,
    landingVariant: variant,
    capturedAt: new Date().toISOString(),
  };
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(ATTRIBUTION_KEY, JSON.stringify(ctx));
    }
  } catch {
    // ignore storage errors
  }
  return ctx;
}

export function getSavedAttribution(): AttributionContext | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(ATTRIBUTION_KEY);
    return raw ? (JSON.parse(raw) as AttributionContext) : null;
  } catch {
    return null;
  }
}

export function getWaitlistEntries(): WaitlistEntry[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(WAITLIST_KEY);
    return raw ? (JSON.parse(raw) as WaitlistEntry[]) : [];
  } catch {
    return [];
  }
}

export function submitWaitlistEntry(input: {
  email: string;
  goal: string;
  consentAccepted: boolean;
  variant?: 'adaptive' | 'evidence';
}): { ok: boolean; message: string; entry?: WaitlistEntry } {
  const email = input.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, message: 'Enter a valid email address.' };
  }
  if (!input.consentAccepted) {
    return { ok: false, message: 'Explicit consent is required to join the waitlist.' };
  }

  const existing = getWaitlistEntries();
  if (existing.some((e) => e.email === email)) {
    return { ok: false, message: 'This email is already on the beta waitlist.' };
  }

  const attribution = getSavedAttribution() ?? {
    landingVariant: input.variant ?? 'adaptive',
    capturedAt: new Date().toISOString(),
  };

  const entry: WaitlistEntry = {
    id: `wl-${Date.now()}`,
    email,
    goal: input.goal.trim() || 'General fitness',
    consentAccepted: true,
    attribution,
    createdAt: new Date().toISOString(),
  };

  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(WAITLIST_KEY, JSON.stringify([...existing, entry]));
  }
  return { ok: true, message: 'Added to controlled beta waitlist.', entry };
}

export function deleteWaitlistEntry(email: string): number {
  const normalized = email.trim().toLowerCase();
  const existing = getWaitlistEntries();
  const next = existing.filter((e) => e.email !== normalized);
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(WAITLIST_KEY, JSON.stringify(next));
  }
  return existing.length - next.length;
}
