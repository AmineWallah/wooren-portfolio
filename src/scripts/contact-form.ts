/**
 * Contact form: validates in the browser, then posts JSON to the relay Worker (CONTACT_ENDPOINT).
 * Rate limit: the relay enforces 1 message per visitor per 2 hours by IP. The browser also
 * remembers it (localStorage) so returning visitors get the message before typing everything again.
 */
import { CONTACT_ENDPOINT } from '../config/site';

const form = document.querySelector<HTMLFormElement>('[data-contact-form]');
const status = form?.querySelector<HTMLElement>('[data-contact-status]');
const submit = form?.querySelector<HTMLButtonElement>('button[type="submit"]');

const NEXT_ALLOWED_KEY = 'contact:nextAllowedAt';

type SendResult =
  | { kind: 'sent'; retryAfter: number }
  | { kind: 'rate_limited'; retryAfter: number }
  | { kind: 'invalid'; fields: string[] }
  | { kind: 'not_connected' }
  | { kind: 'failed' };

const storage = {
  get(): number {
    try {
      return Number(localStorage.getItem(NEXT_ALLOWED_KEY)) || 0;
    } catch {
      return 0;
    }
  },
  set(timestamp: number) {
    try {
      localStorage.setItem(NEXT_ALLOWED_KEY, String(timestamp));
    } catch {
      // Storage unavailable (private mode etc.): the server limit still applies
    }
  },
};

function waitText(seconds: number): string {
  const minutes = Math.ceil(seconds / 60);
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'}`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours} h ${rest} min` : `${hours} hour${hours === 1 ? '' : 's'}`;
}

async function send(payload: Record<string, FormDataEntryValue>): Promise<SendResult> {
  if (!CONTACT_ENDPOINT) return { kind: 'not_connected' };
  try {
    const res = await fetch(CONTACT_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const body = (await res.json().catch(() => ({}))) as { retryAfter?: number; fields?: string[] };
    if (res.ok) return { kind: 'sent', retryAfter: body.retryAfter ?? 7200 };
    if (res.status === 429) return { kind: 'rate_limited', retryAfter: body.retryAfter ?? 7200 };
    if (res.status === 400 && body.fields) return { kind: 'invalid', fields: body.fields };
    return { kind: 'failed' };
  } catch {
    return { kind: 'failed' };
  }
}

if (form && status && submit) {
  const fields = [
    ...form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input[required], textarea[required]'),
  ];

  const markInvalid = (names: string[]) =>
    fields.forEach((field) =>
      names.includes(field.name) ? field.setAttribute('aria-invalid', 'true') : field.removeAttribute('aria-invalid'),
    );

  fields.forEach((field) =>
    field.addEventListener('input', () => {
      if (field.checkValidity()) field.removeAttribute('aria-invalid');
    }),
  );

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const invalid = fields.filter((field) => !field.checkValidity());
    markInvalid(invalid.map((field) => field.name));
    if (invalid.length > 0) {
      status.textContent = 'Please fill in every required field with a valid value.';
      invalid[0].focus();
      return;
    }

    const waitMs = storage.get() - Date.now();
    if (waitMs > 0) {
      status.textContent = `You already sent a message recently. You can send another in ${waitText(waitMs / 1000)}.`;
      return;
    }

    submit.disabled = true;
    status.textContent = 'Sending…';
    const result = await send(Object.fromEntries(new FormData(form)));
    submit.disabled = false;

    switch (result.kind) {
      case 'sent':
        storage.set(Date.now() + result.retryAfter * 1000);
        form.reset();
        status.textContent = 'Thanks! Your message was sent.';
        break;
      case 'rate_limited':
        storage.set(Date.now() + result.retryAfter * 1000);
        status.textContent = `You already sent a message recently. You can send another in ${waitText(result.retryAfter)}.`;
        break;
      case 'invalid':
        markInvalid(result.fields);
        status.textContent = 'Some fields look wrong. Please check the highlighted ones.';
        break;
      case 'not_connected':
        status.textContent =
          "The contact form isn't connected yet. Please reach out through the links at the top of the page.";
        break;
      default:
        status.textContent = "Sorry, your message couldn't be sent. Please try again later.";
    }
  });
}
