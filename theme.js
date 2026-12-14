(() => {
  const storageKey = 'yb-portfolio-theme';
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
  const clickSoundUrl = new URL('assets/click.wav', document.currentScript.src);
  let preference = null;
  let toggle;

  function readPreference() {
    try {
      const value = localStorage.getItem(storageKey);
      preference = value === 'dark' || value === 'light' ? value : null;
    } catch {
      // Keep the current in-memory choice when storage is unavailable.
    }
  }

  function updateTheme() {
    const theme = preference ?? (systemTheme.matches ? 'dark' : 'light');
    document.documentElement.dataset.theme = theme;
    if (!toggle) return;
    document.querySelectorAll('img[data-dark-src]').forEach(image => {
      if (theme === 'dark') image.srcset = image.dataset.darkSrc;
      else image.removeAttribute('srcset');
    });
    toggle.setAttribute('aria-pressed', String(theme === 'dark'));
    toggle.title = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
  }

  // Apply the saved palette before the first paint, including on case-study pages.
  readPreference();
  updateTheme();
  systemTheme.addEventListener('change', updateTheme);
  window.addEventListener('pageshow', () => { readPreference(); updateTheme(); });
  window.addEventListener('storage', event => {
    if (event.key === storageKey || event.key === null) {
      readPreference();
      updateTheme();
    }
  });

  document.addEventListener('DOMContentLoaded', () => {
    toggle = document.querySelector('.theme-toggle');
    if (!toggle) return;
    const icons = document.createElement('span');
    icons.className = 'theme-icons';
    icons.setAttribute('aria-hidden', 'true');
    icons.append(...toggle.children);
    toggle.append(icons);
    // Restore the click sound pattern adapted from https://devchauhan.in.
    const clickSound = new Audio(clickSoundUrl.href);
    clickSound.volume = 0.5;
    clickSound.preload = 'auto';
    toggle.hidden = false;
    updateTheme();
    toggle.addEventListener('click', () => {
      clickSound.currentTime = 0;
      clickSound.play().catch(() => {
        // The theme still switches if audio playback is unavailable.
      });
      toggle.classList.add('theme-toggle-animated');
      preference = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      updateTheme();
      try {
        localStorage.setItem(storageKey, preference);
      } catch {
        // The toggle still works for this page if saving the choice is blocked.
      }
    });
  });
})();
