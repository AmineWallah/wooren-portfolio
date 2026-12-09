/**
 * Contact form behavior. Validation is real; sending is not wired up yet.
 * To connect it later, replace `send()` with a POST to the relay endpoint.
 */
const form = document.querySelector<HTMLFormElement>('[data-contact-form]');
const status = form?.querySelector<HTMLElement>('[data-contact-status]');

export type ContactPayload = {
  firstName: string;
  lastName: string;
  email: string;
  subject: string;
  message: string;
  website: string; // spam trap, must stay empty
};

async function send(_payload: ContactPayload): Promise<void> {
  throw new Error('not-connected');
}

if (form && status) {
  const fields = [...form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input[required], textarea[required]')];

  fields.forEach((field) =>
    field.addEventListener('input', () => {
      if (field.checkValidity()) field.removeAttribute('aria-invalid');
    }),
  );

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const invalid = fields.filter((field) => !field.checkValidity());
    fields.forEach((field) =>
      invalid.includes(field) ? field.setAttribute('aria-invalid', 'true') : field.removeAttribute('aria-invalid'),
    );
    if (invalid.length > 0) {
      status.textContent = 'Please fill in every required field with a valid value.';
      invalid[0].focus();
      return;
    }

    const payload = Object.fromEntries(new FormData(form)) as unknown as ContactPayload;
    try {
      await send(payload);
      status.textContent = 'Thanks! Your message was sent.';
      form.reset();
    } catch {
      status.textContent = "The contact form isn't connected yet. Please reach out through the links at the top of the page.";
    }
  });
}
