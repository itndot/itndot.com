'use strict';
(() => {
  // Mobile menu: the header links stay a plain row without JS; JS turns them into a toggled panel.
  const header = document.querySelector('.page-home .header');
  const menuButton = header && header.querySelector('.nav-toggle');
  if (menuButton) {
    document.body.classList.add('nav-js');
    menuButton.hidden = false;
    const setMenu = (open, restoreFocus = false) => {
      header.classList.toggle('nav-open', open);
      menuButton.setAttribute('aria-expanded', String(open));
      if (!open && restoreFocus) menuButton.focus({preventScroll:true});
    };
    menuButton.addEventListener('click', () => setMenu(menuButton.getAttribute('aria-expanded') !== 'true'));
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && header.classList.contains('nav-open')) {event.preventDefault(); setMenu(false, true);}
    });
    document.addEventListener('click', event => {
      if (header.classList.contains('nav-open') && !header.contains(event.target)) setMenu(false);
    });
    matchMedia('(min-width: 641px)').addEventListener('change', event => {if (event.matches) setMenu(false);});
  }
  const cards = [...document.querySelectorAll('[data-flip-card]')];
  if (!cards.length) return;
  let current = null;
  const setOpen = (card, open, {focus} = {}) => {
    const {toggle, back, front} = card.parts;
    if (card.classList.contains('is-open') === open) return;
    card.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    back.inert = !open;
    front.inert = open;
    if (open) back.removeAttribute('aria-hidden'); else back.setAttribute('aria-hidden', 'true');
    if (open) {
      current = card;
      back.querySelector('.tile-detail').focus({preventScroll:true});
    } else {
      if (current === card) current = null;
      if (focus) toggle.focus({preventScroll:true});
    }
  };
  for (const card of cards) {
    const front = card.querySelector('.flip-front');
    const back = card.querySelector('.flip-back');
    const marker = front.querySelector('.tile-open');
    const label = front.querySelector('.tile-link').getAttribute('aria-label');
    // Without JS the + is a decoration and the whole tile is a link; with JS it becomes a real button.
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = marker.className;
    toggle.textContent = marker.textContent;
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-controls', back.id);
    toggle.setAttribute('aria-label', `Details and consultation: ${label}`);
    marker.replaceWith(toggle);
    card.parts = {front, back, toggle};
    card.classList.add('is-enhanced');
    toggle.addEventListener('click', () => {
      if (current && current !== card) setOpen(current, false);
      setOpen(card, true);
    });
    back.querySelector('.tile-close').addEventListener('click', () => setOpen(card, false, {focus:true}));
    card.addEventListener('keydown', event => {
      if (event.key === 'Escape' && card.classList.contains('is-open')) {event.preventDefault(); setOpen(card, false, {focus:true});}
    });
    // Only a real move of focus to another place closes the card. Pointer clicks that
    // leave focus nowhere (Safari does not focus links and buttons) and the lead form
    // dialog taking focus must not count, or the target is lost mid-click.
    card.addEventListener('focusout', event => {
      const next = event.relatedTarget;
      if (next && !card.contains(next) && !next.closest('dialog')) setOpen(card, false);
    });
  }
  document.addEventListener('click', event => {
    if (!current || current.contains(event.target) || event.target.closest('dialog') || document.querySelector('dialog[open]')) return;
    setOpen(current, false);
  });
})();
