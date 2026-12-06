/* URHC — Interactions, Formulaires Réels, Données JSON & Accessibilité */

document.addEventListener('DOMContentLoaded', () => {
  document.documentElement.classList.replace('no-js', 'js');

  /* ----------------------------------------------------------
     1. Année dynamique dans le pied de page
     ---------------------------------------------------------- */
  const currentYear = String(new Date().getFullYear());
  document.querySelectorAll('[data-current-year]').forEach((el) => {
    el.textContent = currentYear;
  });

  /* ----------------------------------------------------------
     2. En-tête fixe au défilement
     ---------------------------------------------------------- */
  const header = document.getElementById('header');
  const handleScroll = () => {
    if (!header) return;
    header.classList.toggle('scrolled', window.scrollY > 40);
  };
  window.addEventListener('scroll', handleScroll, { passive: true });
  handleScroll();

  /* ----------------------------------------------------------
     3. Tiroir de navigation mobile avec piège de focus (Focus Trap)
     ---------------------------------------------------------- */
  const mobileToggle = document.getElementById('mobileToggle');
  const mobileDrawer = document.getElementById('mobileDrawer');
  const mobileOverlay = document.getElementById('mobileOverlay');
  const mobileClose = document.getElementById('mobileClose');

  const getFocusableElements = (container) => {
    if (!container) return [];
    return Array.from(
      container.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    ).filter((el) => el.offsetParent !== null);
  };

  const openDrawer = () => {
    if (!mobileDrawer) return;
    mobileDrawer.classList.add('open');
    mobileOverlay?.classList.add('open');
    mobileToggle?.setAttribute('aria-expanded', 'true');
    mobileDrawer.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    mobileClose?.focus();
  };

  const closeDrawer = (restoreFocus = true) => {
    if (!mobileDrawer) return;
    mobileDrawer.classList.remove('open');
    mobileOverlay?.classList.remove('open');
    mobileToggle?.setAttribute('aria-expanded', 'false');
    mobileDrawer.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (restoreFocus) {
      mobileToggle?.focus();
    }
  };

  if (mobileDrawer) {
    mobileDrawer.setAttribute('aria-hidden', 'true');
  }

  mobileToggle?.addEventListener('click', openDrawer);
  mobileClose?.addEventListener('click', () => closeDrawer(true));
  mobileOverlay?.addEventListener('click', () => closeDrawer(true));

  document.addEventListener('keydown', (e) => {
    if (!mobileDrawer?.classList.contains('open')) return;

    if (e.key === 'Escape') {
      e.preventDefault();
      closeDrawer(true);
      return;
    }

    if (e.key === 'Tab') {
      const focusables = getFocusableElements(mobileDrawer);
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  /* ----------------------------------------------------------
     4. Notifications Toast accessibles (aria-live)
     ---------------------------------------------------------- */
  let toastTimeout = null;
  const showToast = (message) => {
    let toast = document.getElementById('toastNotification');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'toastNotification';
      toast.className = 'toast-notification';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      toast.setAttribute('aria-atomic', 'true');
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add('show');
    if (toastTimeout) clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      toast.classList.remove('show');
    }, 5000);
  };

  /* ----------------------------------------------------------
     5. Boutons de montants prédéfinis (donner.html)
     ---------------------------------------------------------- */
  const givingBtns = document.querySelectorAll('.giving-amount-btn');
  const customAmountInput = document.getElementById('customAmount');

  givingBtns.forEach((btn) => {
    btn.addEventListener('click', function () {
      givingBtns.forEach((b) => {
        b.classList.remove('active');
        b.setAttribute('aria-pressed', 'false');
      });
      this.classList.add('active');
      this.setAttribute('aria-pressed', 'true');
      if (customAmountInput) {
        customAmountInput.value = this.getAttribute('data-amount') || '';
        customAmountInput.dispatchEvent(new Event('change'));
      }
    });
  });

  if (customAmountInput) {
    customAmountInput.addEventListener('input', () => {
      givingBtns.forEach((b) => {
        b.classList.remove('active');
        b.setAttribute('aria-pressed', 'false');
      });
    });
  }

  /* ----------------------------------------------------------
     6. Validation & Envoi réel des formulaires via Web3Forms
     ---------------------------------------------------------- */
  const isValidEmail = (val) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val.trim());

  // Format téléphone béninois (+229 01 XX XX XX XX ou +229 XX XX XX XX, avec ou sans indicatif)
  const isValidBeninPhone = (val) => {
    const cleaned = val.replace(/[\s().-]/g, '');
    return /^(?:(?:\+|00)229)?(?:01)?\d{8}$/.test(cleaned);
  };

  const setFieldError = (field, message) => {
    const group = field.closest('.form-group') || field.closest('.form-consent');
    if (!group) return;
    let errEl = group.querySelector('.form-field-error');
    if (message) {
      field.setAttribute('aria-invalid', 'true');
      if (!errEl) {
        errEl = document.createElement('span');
        errEl.className = 'form-field-error';
        errEl.setAttribute('role', 'alert');
        errEl.id = `${field.id || field.name}-error`;
        group.appendChild(errEl);
      }
      errEl.textContent = message;
      field.setAttribute('aria-describedby', errEl.id);
    } else {
      field.removeAttribute('aria-invalid');
      field.removeAttribute('aria-describedby');
      if (errEl) errEl.remove();
    }
  };

  const validateForm = (form) => {
    let valid = true;
    let firstInvalid = null;

    form.querySelectorAll('input, select, textarea').forEach((field) => {
      if (field.type === 'hidden' || field.name === 'botcheck') return;
      setFieldError(field, '');

      const value = field.type === 'checkbox' ? field.checked : field.value.trim();

      if (field.hasAttribute('required')) {
        if (field.type === 'checkbox' && !value) {
          setFieldError(field, 'Veuillez accepter la politique de confidentialité pour continuer.');
          valid = false;
          if (!firstInvalid) firstInvalid = field;
          return;
        }
        if (field.type !== 'checkbox' && !value) {
          setFieldError(field, 'Ce champ est obligatoire.');
          valid = false;
          if (!firstInvalid) firstInvalid = field;
          return;
        }
      }

      if (typeof value === 'string' && value.length > 0) {
        if (field.dataset.validate === 'contact') {
          if (!isValidEmail(value) && !isValidBeninPhone(value)) {
            setFieldError(
              field,
              'Indiquez un e-mail valide ou un numéro de téléphone béninois valide (ex. +229 01 XX XX XX XX).'
            );
            valid = false;
            if (!firstInvalid) firstInvalid = field;
          }
        } else if (field.type === 'email' && !isValidEmail(value)) {
          setFieldError(field, 'Veuillez saisir une adresse e-mail valide.');
          valid = false;
          if (!firstInvalid) firstInvalid = field;
        } else if (field.type === 'number') {
          const min = Number(field.getAttribute('min'));
          if (!Number.isNaN(min) && Number(value) < min) {
            setFieldError(field, `Le montant minimum est de ${min} FCFA.`);
            valid = false;
            if (!firstInvalid) firstInvalid = field;
          }
        }
      }
    });

    if (firstInvalid) firstInvalid.focus();
    return valid;
  };

  document.querySelectorAll('form[data-web3forms]').forEach((form) => {
    form.setAttribute('novalidate', 'novalidate');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      const statusEl = form.querySelector('.form-status');
      const submitBtn = form.querySelector('button[type="submit"]');
      const btnSpan = submitBtn?.querySelector('span');
      const defaultBtnLabel = btnSpan ? btnSpan.textContent : submitBtn?.textContent || 'Envoyer';

      const showStatus = (type, msg) => {
        if (statusEl) {
          statusEl.className = `form-status is-visible form-status-${type}`;
          statusEl.textContent = msg;
        }
        showToast(msg);
      };

      if (!validateForm(form)) {
        showStatus('error', 'Veuillez corriger les champs signalés avant d’envoyer le formulaire.');
        return;
      }

      // Vérification anti-spam honeypot
      const hp = form.querySelector('input[name="botcheck"]');
      if (hp && hp.checked) {
        showStatus('error', 'Soumission bloquée par la protection anti-spam.');
        return;
      }

      const accessKeyInput = form.querySelector('input[name="access_key"]');
      const accessKey = accessKeyInput ? accessKeyInput.value.trim() : '';

      if (!accessKey || accessKey.startsWith('A_COMPLETER')) {
        showStatus(
          'error',
          'Envoi impossible : la clé Web3Forms n’est pas encore configurée sur ce site. Veuillez contacter directement le secrétariat.'
        );
        return;
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.setAttribute('aria-busy', 'true');
        if (btnSpan) btnSpan.textContent = 'Envoi en cours…';
      }
      if (statusEl) {
        statusEl.className = 'form-status';
        statusEl.textContent = '';
      }

      try {
        const formData = new FormData(form);
        const payload = {};
        formData.forEach((val, key) => {
          payload[key] = val;
        });

        const response = await fetch(form.action || 'https://api.web3forms.com/submit', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json'
          },
          body: JSON.stringify(payload)
        });

        let result = null;
        try {
          result = await response.json();
        } catch {
          result = null;
        }

        if (response.ok && result && result.success === true) {
          const successMsg =
            form.dataset.successMessage ||
            'Votre message a bien été transmis au secrétariat. Merci.';
          showStatus('success', successMsg);
          form.reset();
        } else {
          const errDetail =
            (result && result.message) ||
            `Erreur serveur (code ${response.status}). Veuillez réessayer ultérieurement.`;
          showStatus('error', `Échec de l’envoi : ${errDetail}`);
        }
      } catch {
        showStatus(
          'error',
          'Connexion impossible : vérifiez votre accès Internet et réessayez. Aucune donnée n’a été transmise.'
        );
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.removeAttribute('aria-busy');
          if (btnSpan) btnSpan.textContent = defaultBtnLabel;
        }
      }
    });
  });

  /* ----------------------------------------------------------
     7. Prédications pilotées par data/predications.json (Lot A2)
     ---------------------------------------------------------- */
  const escapeHtml = (str) =>
    String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const createSermonCard = (item) => {
    const article = document.createElement('article');
    article.className = 'editorial-card filterable-item';
    article.setAttribute('data-category', item.categorie || 'autre');

    const metaParts = [item.categorieLabel || item.serie];
    if (item.duree) metaParts.push(item.duree);
    if (item.date) metaParts.push(item.date);

    let mediaHtml = '';
    if (item.youtubeId) {
      const safeId = escapeHtml(item.youtubeId);
      mediaHtml += `
        <div class="video-lite" data-youtube-id="${safeId}" data-video-title="${escapeHtml(item.titre)}">
          <button type="button" class="video-lite-btn" aria-label="Charger et regarder la vidéo : ${escapeHtml(item.titre)}">
            <span class="video-lite-play" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="currentColor" width="24" height="24"><polygon points="6 4 20 12 6 20 6 4"></polygon></svg>
            </span>
            <span>Lire la vidéo (YouTube)</span>
          </button>
        </div>`;
    } else if (item.facebookVideoUrl) {
      const safeFb = escapeHtml(item.facebookVideoUrl);
      mediaHtml += `
        <div class="video-lite" data-facebook-url="${safeFb}" data-video-title="${escapeHtml(item.titre)}">
          <button type="button" class="video-lite-btn" aria-label="Charger la vidéo Facebook : ${escapeHtml(item.titre)}">
            <span class="video-lite-play" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="currentColor" width="24" height="24"><polygon points="6 4 20 12 6 20 6 4"></polygon></svg>
            </span>
            <span>Lire la vidéo (Facebook)</span>
          </button>
        </div>`;
    }

    if (item.audioUrl) {
      mediaHtml += `
        <audio class="sermon-audio" controls preload="none" src="${escapeHtml(item.audioUrl)}" aria-label="Écouter : ${escapeHtml(item.titre)}">
          Votre navigateur ne supporte pas la lecture audio HTML5.
        </audio>`;
    }

    const pdfHtml = item.pdfUrl
      ? `<a href="${escapeHtml(item.pdfUrl)}" class="btn btn-secondary btn-block" download><span>Notes d'étude (PDF)</span></a>`
      : '';

    const preacherLine = item.predicateur
      ? `<p style="font-size: 0.84rem; color: var(--text-muted); margin-bottom: 0.6rem;"><strong>Prédicateur :</strong> ${escapeHtml(item.predicateur)}</p>`
      : '';

    const refLine = item.reference
      ? `<p style="font-size: 0.82rem; color: var(--red-urhc); font-weight: 700; margin-bottom: 0.7rem;">Référence : ${escapeHtml(item.reference)}</p>`
      : '';

    article.innerHTML = `
      <div class="card-body">
        <div class="card-meta">
          <span>${metaParts.map(escapeHtml).join(' • ')}</span>
        </div>
        <h3 class="card-title">${escapeHtml(item.titre)}</h3>
        ${preacherLine}
        ${refLine}
        <p class="card-text">${escapeHtml(item.resume)}</p>
        <div style="margin-top: auto; display: flex; flex-direction: column; gap: 0.65rem;">
          ${mediaHtml}
          ${pdfHtml}
        </div>
      </div>`;

    // Activation au clic du lecteur vidéo lite (YouTube / Facebook)
    const videoBox = article.querySelector('.video-lite');
    if (videoBox) {
      const btn = videoBox.querySelector('.video-lite-btn');
      btn?.addEventListener('click', () => {
        const ytId = videoBox.getAttribute('data-youtube-id');
        const fbUrl = videoBox.getAttribute('data-facebook-url');
        const title = videoBox.getAttribute('data-video-title') || 'Vidéo de prédication';
        const iframe = document.createElement('iframe');
        iframe.title = title;
        iframe.loading = 'lazy';
        iframe.allowFullscreen = true;
        iframe.referrerPolicy = 'strict-origin-when-cross-origin';
        if (ytId) {
          iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(ytId)}?autoplay=1&rel=0`;
          iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
        } else if (fbUrl) {
          iframe.src = `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(fbUrl)}&show_text=false`;
        }
        videoBox.innerHTML = '';
        videoBox.appendChild(iframe);
      });
    }

    return article;
  };

  const sermonsGrid = document.getElementById('sermonsGrid');
  const homeSermonsGrid = document.getElementById('homeSermonsGrid');

  if (sermonsGrid || homeSermonsGrid) {
    fetch('data/predications.json')
      .then((res) => {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then((data) => {
        const all = Array.isArray(data.predications) ? data.predications : [];
        // Masquer proprement tout message sans aucun média ni PDF
        const published = all.filter(
          (p) => Boolean(p.audioUrl || p.youtubeId || p.facebookVideoUrl || p.pdfUrl)
        );

        const renderTarget = (container, limit) => {
          if (!container) return;
          container.innerHTML = '';
          const subset = limit ? published.slice(0, limit) : published;
          if (subset.length === 0) {
            container.classList.remove('grid-3');
            container.innerHTML = `
              <div class="empty-state-box">
                <h3 style="font-family: var(--font-serif); font-size: 1.35rem; color: var(--blue-primary); margin-bottom: 0.6rem;">
                  Enregistrements en cours de mise en ligne
                </h3>
                <p style="font-size: 0.94rem; color: var(--text-muted); margin-bottom: 1.2rem;">
                  Les fichiers audio, vidéos et notes d'étude des prédications seront publiés ici dès leur mise à disposition par le secrétariat média.
                </p>
                <a href="contact.html" class="btn btn-secondary"><span>Contacter le secrétariat</span></a>
              </div>`;
            return;
          }
          subset.forEach((item) => container.appendChild(createSermonCard(item)));
        };

        renderTarget(sermonsGrid, null);
        renderTarget(homeSermonsGrid, 3);
      })
      .catch(() => {
        const fallbackHtml = `
          <div class="empty-state-box">
            <p style="font-size: 0.94rem; color: var(--text-muted);">
              Impossible de charger la liste des prédications pour le moment. Veuillez actualiser la page ou réessayer ultérieurement.
            </p>
          </div>`;
        if (sermonsGrid) {
          sermonsGrid.classList.remove('grid-3');
          sermonsGrid.innerHTML = fallbackHtml;
        }
        if (homeSermonsGrid) {
          homeSermonsGrid.classList.remove('grid-3');
          homeSermonsGrid.innerHTML = fallbackHtml;
        }
      });
  }

  /* ----------------------------------------------------------
     8. Événements pilotés par data/evenements.json (Lot B2 + C2)
     ---------------------------------------------------------- */
  const eventsUpcomingGrid = document.getElementById('eventsUpcomingGrid');
  const eventsPastSection = document.getElementById('eventsPastSection');
  const eventsPastGrid = document.getElementById('eventsPastGrid');
  const homeEventsGrid = document.getElementById('homeEventsGrid');
  const eventSelect = document.getElementById('event-choice');

  const createEventCard = (ev, isPast) => {
    const article = document.createElement('article');
    article.className = 'editorial-card filterable-item';
    article.setAttribute('data-category', ev.categorie || 'autre');
    article.setAttribute('data-date', ev.endDate || ev.startDate || '');
    const borderColor = ev.accentColor || 'var(--blue-primary)';
    article.style.borderLeft = `4px solid ${borderColor}`;

    const actionHtml = isPast
      ? `<span style="font-size: 0.82rem; font-weight: 700; color: var(--text-light); text-transform: uppercase; letter-spacing: 0.06em;">Événement terminé</span>`
      : `<a href="#formulaire-evenement" class="btn btn-primary btn-block event-register-link" data-event-id="${escapeHtml(ev.id)}">
           <span>${escapeHtml(ev.ctaLabel || 'Renseignements & inscription')}</span>
         </a>`;

    article.innerHTML = `
      <div class="card-body">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 1rem; flex-wrap: wrap; margin-bottom: 0.8rem;">
          <span class="section-tag" style="color: ${escapeHtml(borderColor)};">${escapeHtml(ev.typeLabel)}</span>
          <div style="background: ${escapeHtml(borderColor)}; color: #FFF; padding: 0.35rem 0.85rem; font-weight: 700; font-size: 0.8rem;">
            ${escapeHtml(ev.dateDisplay)}
          </div>
        </div>
        <h3 class="card-title">${escapeHtml(ev.titre)}</h3>
        <p class="card-text">${escapeHtml(ev.description)}</p>
        <div style="background: var(--bg-surface); padding: 0.85rem; font-size: 0.82rem; color: var(--text-muted); margin-bottom: 1.4rem;">
          <strong>Lieu :</strong> ${escapeHtml(ev.lieu)}
        </div>
        <div style="margin-top: auto;">${actionHtml}</div>
      </div>`;

    return article;
  };

  if (eventsUpcomingGrid || homeEventsGrid) {
    fetch('data/evenements.json')
      .then((res) => {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then((data) => {
        const list = Array.isArray(data.evenements) ? data.evenements : [];
        const todayIso = new Date().toISOString().slice(0, 10);

        const upcoming = list.filter((ev) => (ev.endDate || ev.startDate || '') >= todayIso);
        const past = list.filter((ev) => (ev.endDate || ev.startDate || '') < todayIso);

        if (eventsUpcomingGrid) {
          eventsUpcomingGrid.innerHTML = '';
          if (upcoming.length === 0) {
            eventsUpcomingGrid.classList.remove('grid-2');
            eventsUpcomingGrid.innerHTML = `
              <div class="empty-state-box">
                <h3 style="font-family: var(--font-serif); font-size: 1.35rem; color: var(--blue-primary); margin-bottom: 0.6rem;">
                  Aucun événement à venir publié pour le moment
                </h3>
                <p style="font-size: 0.94rem; color: var(--text-muted);">
                  Les prochaines dates de conventions et séminaires seront annoncées ici prochainement. Nos cultes et rencontres hebdomadaires se poursuivent normalement.
                </p>
              </div>`;
          } else {
            upcoming.forEach((ev) => eventsUpcomingGrid.appendChild(createEventCard(ev, false)));
          }
        }

        if (eventsPastSection && eventsPastGrid) {
          if (past.length > 0) {
            eventsPastSection.hidden = false;
            eventsPastGrid.innerHTML = '';
            past.forEach((ev) => eventsPastGrid.appendChild(createEventCard(ev, true)));
          } else {
            eventsPastSection.hidden = true;
          }
        }

        if (eventSelect) {
          const defaultOpt = '<option value="">Sélectionnez un événement...</option>';
          const opts = upcoming.map(
            (ev) => `<option value="${escapeHtml(ev.id)}">${escapeHtml(ev.titre)} (${escapeHtml(ev.dateDisplay)})</option>`
          );
          opts.push('<option value="autre">Autre événement / renseignement général</option>');
          eventSelect.innerHTML = defaultOpt + opts.join('');
        }

        // Pré-sélectionner l'événement au clic sur le bouton de la carte
        document.querySelectorAll('.event-register-link').forEach((link) => {
          link.addEventListener('click', () => {
            const id = link.getAttribute('data-event-id');
            if (eventSelect && id) {
              eventSelect.value = id;
            }
          });
        });

        // Aperçu sur la page d'accueil
        if (homeEventsGrid) {
          homeEventsGrid.innerHTML = '';
          const homeItems = upcoming.slice(0, 2);
          if (homeItems.length === 0) {
            homeEventsGrid.classList.remove('grid-2');
            homeEventsGrid.innerHTML = `
              <div class="empty-state-box">
                <p style="font-size: 0.94rem; color: var(--text-muted); margin-bottom: 1rem;">
                  Consultez notre calendrier pour découvrir les prochaines dates de conventions et séminaires dès leur publication.
                </p>
                <a href="evenements.html" class="btn btn-secondary"><span>Consulter l'agenda</span></a>
              </div>`;
          } else {
            homeItems.forEach((ev) => {
              const card = document.createElement('article');
              card.className = 'editorial-card';
              card.setAttribute('data-date', ev.endDate || ev.startDate || '');
              const color = ev.accentColor || 'var(--red-urhc)';
              card.innerHTML = `
                <div class="card-body" style="border-left: 4px solid ${escapeHtml(color)};">
                  <div class="card-meta">
                    <span style="color: ${escapeHtml(color)}; font-weight: 800;">${escapeHtml(ev.typeLabel)}</span>
                    <span>•</span>
                    <span>${escapeHtml(ev.dateDisplay)}</span>
                  </div>
                  <h3 class="card-title">${escapeHtml(ev.titre)}</h3>
                  <p class="card-text">${escapeHtml(ev.description)}</p>
                  <div style="display: flex; gap: 0.85rem; align-items: center; margin-top: auto;">
                    <a href="evenements.html" class="btn btn-primary"><span>Détails &amp; Programme</span></a>
                  </div>
                </div>`;
              homeEventsGrid.appendChild(card);
            });
          }
        }
      })
      .catch(() => {
        if (eventsUpcomingGrid) {
          eventsUpcomingGrid.classList.remove('grid-2');
          eventsUpcomingGrid.innerHTML = `
            <div class="empty-state-box">
              <p style="font-size: 0.94rem; color: var(--text-muted);">
                Impossible de charger l'agenda des événements pour le moment.
              </p>
            </div>`;
        }
      });
  }

  /* ----------------------------------------------------------
     9. Filtres de catégories accessibles (Prédications & Événements)
     ---------------------------------------------------------- */
  document.querySelectorAll('.filter-tab').forEach((tab) => {
    tab.addEventListener('click', function () {
      const parent = this.closest('.filter-tabs');
      if (parent) {
        parent.querySelectorAll('.filter-tab').forEach((t) => {
          t.classList.remove('active');
          t.setAttribute('aria-selected', 'false');
        });
      }
      this.classList.add('active');
      this.setAttribute('aria-selected', 'true');

      const filterValue = this.getAttribute('data-filter') || 'tous';
      document.querySelectorAll('.filterable-grid .filterable-item').forEach((item) => {
        const category = item.getAttribute('data-category');
        item.style.display = filterValue === 'tous' || category === filterValue ? 'flex' : 'none';
      });
    });
  });

  /* ----------------------------------------------------------
     10. Carte Google Maps chargée uniquement au clic (Lot A3)
     ---------------------------------------------------------- */
  document.querySelectorAll('[data-map-trigger]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const container = btn.closest('[data-map-container]');
      if (!container) return;
      const query = container.getAttribute('data-map-query') || 'Cotonou, Bénin';
      const iframe = document.createElement('iframe');
      iframe.className = 'map-lite-iframe';
      iframe.title = 'Localisation de l’Église Évangélique URHC sur Google Maps';
      iframe.loading = 'lazy';
      iframe.referrerPolicy = 'no-referrer-when-downgrade';
      iframe.src = `https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed`;
      container.replaceWith(iframe);
    });
  });

  /* ----------------------------------------------------------
     11. Bouton retour en haut de page
     ---------------------------------------------------------- */
  const backToTopBtn = document.getElementById('backToTop');
  if (backToTopBtn) {
    window.addEventListener(
      'scroll',
      () => {
        backToTopBtn.classList.toggle('visible', window.scrollY > 400);
      },
      { passive: true }
    );

    backToTopBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* ----------------------------------------------------------
     12. Apparition progressive au défilement
     ---------------------------------------------------------- */
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!prefersReducedMotion && 'IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08 }
    );

    document.querySelectorAll('.fade-in').forEach((el) => revealObserver.observe(el));
  } else {
    document.querySelectorAll('.fade-in').forEach((el) => el.classList.add('visible'));
  }
});
