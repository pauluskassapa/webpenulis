const genreButtons = document.querySelectorAll('[data-genre-filter]');
const workCards = document.querySelectorAll('[data-work-card]');

genreButtons.forEach((button) => {
  button.addEventListener('click', () => {
    const genre = button.dataset.genreFilter;
    genreButtons.forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
    workCards.forEach((card) => { card.hidden = genre !== 'Semua' && card.dataset.genre !== genre; });
  });
});

const blurbAnimations = new WeakMap();
document.querySelectorAll('.work-dialog').forEach((dialog) => {
  const blurb = dialog.querySelector('.work-blurb');
  const paragraphs = [...(blurb?.querySelectorAll('p') ?? [])];
  const originalText = paragraphs.map((paragraph) => Array.from(paragraph.textContent ?? ''));
  const totalCharacters = originalText.reduce((total, text) => total + text.length, 0);
  let frameId = 0;

  blurbAnimations.set(dialog, () => {
    if (!blurb || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    cancelAnimationFrame(frameId);
    blurb.style.minHeight = `${blurb.getBoundingClientRect().height}px`;
    paragraphs.forEach((paragraph) => { paragraph.textContent = ''; });
    blurb.classList.add('is-typing');
    const millisecondsPerCharacter = Math.max(8, Math.min(24, 6000 / totalCharacters));
    const startedAt = performance.now();

    const typeNext = (now) => {
      let remaining = Math.min(totalCharacters, Math.floor((now - startedAt) / millisecondsPerCharacter));
      paragraphs.forEach((paragraph, index) => {
        const visible = Math.min(remaining, originalText[index].length);
        paragraph.textContent = originalText[index].slice(0, visible).join('');
        remaining -= visible;
      });
      if (now - startedAt < totalCharacters * millisecondsPerCharacter) {
        frameId = requestAnimationFrame(typeNext);
      } else {
        blurb.classList.remove('is-typing');
        blurb.style.minHeight = '';
      }
    };
    frameId = requestAnimationFrame(typeNext);
  });

  dialog.addEventListener('close', () => {
    cancelAnimationFrame(frameId);
    paragraphs.forEach((paragraph, index) => { paragraph.textContent = originalText[index].join(''); });
    blurb?.classList.remove('is-typing');
    if (blurb) blurb.style.minHeight = '';
  });
  dialog.querySelector('[data-dialog-close]')?.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
});

document.querySelectorAll('[data-work-open]').forEach((button) => {
  button.addEventListener('click', () => {
    const dialog = document.getElementById(`work-${button.dataset.workOpen}`);
    if (!dialog) return;
    dialog.showModal();
    blurbAnimations.get(dialog)?.();
  });
});

const tiktokWrap = document.querySelector('[data-tiktok-wrap]');
const tiktokButton = document.querySelector('[data-tiktok-toggle]');
const tiktokPopover = document.querySelector('[data-tiktok-popover]');
let embedLoaded = false;
const setTikTokOpen = (open) => {
  if (!tiktokButton || !tiktokPopover) return;
  tiktokPopover.hidden = !open;
  tiktokButton.setAttribute('aria-expanded', String(open));
  if (open && !embedLoaded) {
    const script = document.createElement('script');
    script.src = 'https://www.tiktok.com/embed.js';
    script.async = true;
    document.body.appendChild(script);
    embedLoaded = true;
  }
};
const hasHoverPointer = window.matchMedia('(hover: hover) and (pointer: fine)');
tiktokWrap?.addEventListener('mouseenter', () => { if (hasHoverPointer.matches) setTikTokOpen(true); });
tiktokWrap?.addEventListener('mouseleave', () => { if (hasHoverPointer.matches) setTikTokOpen(false); });
tiktokButton?.addEventListener('click', () => {
  setTikTokOpen(hasHoverPointer.matches || (tiktokPopover?.hidden ?? true));
});
tiktokWrap?.addEventListener('focusout', (event) => {
  if (!tiktokWrap.contains(event.relatedTarget)) setTikTokOpen(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') setTikTokOpen(false);
});

const form = document.querySelector('#contact-form');
const status = document.querySelector('#form-status');
form?.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!form.reportValidity() || !status) return;
  const button = form.querySelector('button[type="submit"]');
  if (button) button.disabled = true;
  status.textContent = 'Mengirim...';
  try {
    const response = await fetch(form.action, {
      method: 'POST',
      body: JSON.stringify(Object.fromEntries(new FormData(form))),
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    });
    const result = await response.json();
    if (!response.ok || result.success === false || result.success === 'false') {
      const reason = typeof result.message === 'string' ? result.message : '';
      throw new Error(reason || 'Pengiriman gagal. Coba lagi atau gunakan tombol email di atas.');
    }
    status.textContent = 'Pesan diterima. Terima kasih!';
    form.reset();
  } catch (error) {
    status.textContent = error instanceof Error && error.message
      ? error.message
      : 'Pesan belum terkirim. Coba lagi atau gunakan tombol email di atas.';
  } finally {
    if (button) button.disabled = false;
  }
});
