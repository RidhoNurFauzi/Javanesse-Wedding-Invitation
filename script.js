/* ==========================================================================
   Undangan Pernikahan Digital — Habib & Adiba
   100% Pure Vanilla JavaScript (Tanpa React, jQuery, atau library eksternal)
   ========================================================================== */

(function () {
  "use strict";

  /* ------------------------------------------------------------------------
     KONFIGURASI UTAMA (Ubah sesuai kebutuhan acara Anda)
     ------------------------------------------------------------------------ */
  const CONFIG = {
    brideName: "Adiba Putri Syakilla",
    groomName: "Habib Yulianto",
    eventTitle: "Pernikahan Habib & Adiba",
    // Format ISO 8601 zona waktu WIB (+07:00)
    eventDateISO: "2026-11-22T10:00:00+07:00",
    eventEndISO: "2026-11-22T14:00:00+07:00",
    venue: "Sportorium UMY, Daerah Istimewa Yogyakarta",
    storageKey: "habib_adiba_rsvp_wishes_v1",
  };

  /* ------------------------------------------------------------------------
     1. PARSE NAMA TAMU DARI PARAMETER URL (?to=Nama+Tamu)
     ------------------------------------------------------------------------ */
  function initGuestName() {
    const params = new URLSearchParams(window.location.search);
    const rawGuest = params.get("to") || params.get("kepada") || "";
    const cleaned = rawGuest.trim().replace(/\s+/g, " ");
    const guestLabel = cleaned || "Nama Tamu";

    const coverGuestEl = document.getElementById("guest-name");
    if (coverGuestEl) {
      coverGuestEl.textContent = guestLabel;
    }

    const rsvpNameInput = document.getElementById("rsvp-name");
    if (rsvpNameInput && cleaned) {
      rsvpNameInput.value = cleaned;
    }
  }

  /* ------------------------------------------------------------------------
     2. FALLBACK GAMBAR ELEGAN (Mencegah broken image frame)
     ------------------------------------------------------------------------ */
  function initImageFallbacks() {
    const photos = document.querySelectorAll(".js-photo");
    photos.forEach((img) => {
      img.addEventListener("error", () => {
        const label = img.getAttribute("data-fallback-label") || "Habib & Adiba";
        const fallback = document.createElement("div");
        fallback.className = "photo-fallback";
        fallback.setAttribute("role", "img");
        fallback.setAttribute("aria-label", img.alt || label);

        const title = document.createElement("strong");
        title.textContent = label;
        const caption = document.createElement("span");
        caption.textContent = "Ganti Foto di index.html";

        fallback.appendChild(title);
        fallback.appendChild(caption);

        if (img.classList.contains("cover-photo") || img.classList.contains("countdown-photo")) {
          fallback.style.position = "absolute";
          fallback.style.inset = "0";
        }
        img.replaceWith(fallback);
      });
    });
  }

  /* ------------------------------------------------------------------------
     3. KONTROL MUSIK LATAR (MP3 Custom atau Web Audio Pentatonis Jawa)
     ------------------------------------------------------------------------ */
  const musicController = {
    audioEl: document.getElementById("bg-music"),
    discBtn: document.getElementById("music-disc-btn"),
    coverMuteBtn: document.getElementById("cover-mute-btn"),
    isPlaying: false,
    isMutedPreference: false,
    ctx: null,
    timerId: null,
    noteIndex: 0,
    // Tangga nada pentatonis lembut bernuansa Jawa (Slendro / Pelog feel)
    melodyHz: [261.63, 293.66, 329.63, 392.0, 440.0, 392.0, 329.63, 293.66, 261.63, 329.63, 392.0, 523.25],

    hasCustomSource() {
      return Boolean(this.audioEl && this.audioEl.querySelector("source[src]"));
    },

    updateButtons() {
      if (this.discBtn) {
        this.discBtn.classList.toggle("is-playing", this.isPlaying);
        this.discBtn.setAttribute(
          "aria-label",
          this.isPlaying ? "Jeda musik latar" : "Putar musik latar"
        );
      }
      if (this.coverMuteBtn) {
        this.coverMuteBtn.classList.toggle("is-muted", this.isMutedPreference);
      }
    },

    playChimeNote(freq) {
      if (!this.ctx || this.ctx.state !== "running") return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const overtone = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);

      overtone.type = "triangle";
      overtone.frequency.setValueAtTime(freq * 2, now);

      const overtoneGain = this.ctx.createGain();
      overtoneGain.gain.setValueAtTime(0.08, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.06, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.6);

      osc.connect(gain);
      overtone.connect(overtoneGain);
      overtoneGain.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      overtone.start(now);
      osc.stop(now + 2.65);
      overtone.stop(now + 2.65);
    },

    startSynth() {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;

      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }

      this.playChimeNote(this.melodyHz[this.noteIndex % this.melodyHz.length]);
      this.noteIndex += 1;

      if (this.timerId) clearInterval(this.timerId);
      this.timerId = window.setInterval(() => {
        if (!this.isPlaying) return;
        const freq = this.melodyHz[this.noteIndex % this.melodyHz.length];
        this.playChimeNote(freq);
        this.noteIndex += 1;
      }, 1650);
    },

    stopSynth() {
      if (this.timerId) {
        clearInterval(this.timerId);
        this.timerId = null;
      }
    },

    play() {
      if (this.hasCustomSource()) {
        this.audioEl.play().catch(() => {});
      } else {
        this.startSynth();
      }
      this.isPlaying = true;
      this.isMutedPreference = false;
      this.updateButtons();
    },

    pause() {
      if (this.hasCustomSource()) {
        this.audioEl.pause();
      } else {
        this.stopSynth();
      }
      this.isPlaying = false;
      this.updateButtons();
    },

    toggle() {
      if (this.isPlaying) {
        this.pause();
      } else {
        this.play();
      }
    },
  };

  function initMusicControls() {
    const discBtn = document.getElementById("music-disc-btn");
    const coverMuteBtn = document.getElementById("cover-mute-btn");

    if (discBtn) {
      discBtn.addEventListener("click", () => {
        musicController.toggle();
      });
    }

    if (coverMuteBtn) {
      coverMuteBtn.addEventListener("click", () => {
        musicController.isMutedPreference = !musicController.isMutedPreference;
        if (musicController.isMutedPreference) {
          musicController.pause();
        }
        musicController.updateButtons();
      });
    }
  }

  /* ------------------------------------------------------------------------
     4. TRANSISI PEMBUKA: COVER -> GUNUNGAN -> AIR TERJUN -> SAVE THE DATE
     ------------------------------------------------------------------------ */
  function initCoverReveal() {
    const openBtn = document.getElementById("btn-open");
    const cover = document.getElementById("cover-overlay");
    if (!openBtn || !cover) return;

    openBtn.addEventListener("click", () => {
      cover.classList.add("is-opened");
      document.body.classList.remove("is-locked");
      document.body.classList.add("is-revealed");
      window.scrollTo({ top: 0, behavior: "instant" });

      if (!musicController.isMutedPreference) {
        musicController.play();
      }
    });
  }

  /* ------------------------------------------------------------------------
     5. SCROLL REVEAL & POP-UP BUNGA (IntersectionObserver)
     ------------------------------------------------------------------------ */
  function initScrollReveal() {
    const targets = document.querySelectorAll(".reveal");
    const florals = document.querySelectorAll(".section-floral");

    if (!("IntersectionObserver" in window)) {
      targets.forEach((el) => el.classList.add("is-visible"));
      florals.forEach((el) => el.classList.add("is-bloomed"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.14,
        rootMargin: "0px 0px -36px 0px",
      }
    );

    targets.forEach((el) => observer.observe(el));

    const floralObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-bloomed");
            obs.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.08,
        rootMargin: "0px 0px -20px 0px",
      }
    );

    florals.forEach((el) => floralObserver.observe(el));
  }

  /* ------------------------------------------------------------------------
     6. COUNTDOWN TIMER OTOMATIS
     ------------------------------------------------------------------------ */
  function pad2(num) {
    return String(num).padStart(2, "0");
  }

  function initCountdown() {
    const daysEl = document.getElementById("cd-days");
    const hoursEl = document.getElementById("cd-hours");
    const minutesEl = document.getElementById("cd-minutes");
    const secondsEl = document.getElementById("cd-seconds");
    const statusEl = document.getElementById("countdown-status");
    if (!daysEl || !hoursEl || !minutesEl || !secondsEl) return;

    const targetMs = new Date(CONFIG.eventDateISO).getTime();

    function updateTimer() {
      const nowMs = Date.now();
      const diff = targetMs - nowMs;
      const isPast = diff <= 0;
      const absDiff = Math.abs(diff);

      const days = Math.floor(absDiff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((absDiff / (1000 * 60 * 60)) % 24);
      const minutes = Math.floor((absDiff / (1000 * 60)) % 60);
      const seconds = Math.floor((absDiff / 1000) % 60);

      daysEl.textContent = pad2(days);
      hoursEl.textContent = pad2(hours);
      minutesEl.textContent = pad2(minutes);
      secondsEl.textContent = pad2(seconds);

      if (statusEl) {
        statusEl.textContent = isPast ? "Alhamdulillah Telah Berlangsung" : "Menuju Hari Bahagia";
      }
    }

    updateTimer();
    window.setInterval(updateTimer, 1000);
  }

  /* ------------------------------------------------------------------------
     7. SAVE THE DATE (.ics Kalender)
     ------------------------------------------------------------------------ */
  function toICSStamp(iso) {
    return new Date(iso).toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  }

  function initSaveTheDate() {
    const btn = document.getElementById("btn-save-date");
    if (!btn) return;

    btn.addEventListener("click", () => {
      const icsLines = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//Undangan Digital//Habib & Adiba//ID",
        "BEGIN:VEVENT",
        "UID:habib-adiba-20261122@undangan",
        `DTSTAMP:${toICSStamp(new Date().toISOString())}`,
        `DTSTART:${toICSStamp(CONFIG.eventDateISO)}`,
        `DTEND:${toICSStamp(CONFIG.eventEndISO)}`,
        `SUMMARY:${CONFIG.eventTitle}`,
        `LOCATION:${CONFIG.venue}`,
        `DESCRIPTION:Dengan memohon rahmat Allah SWT, kami mengundang Bapak/Ibu/Saudara/i pada acara pernikahan ${CONFIG.groomName} & ${CONFIG.brideName}.`,
        "END:VEVENT",
        "END:VCALENDAR",
      ].join("\r\n");

      const blob = new Blob([icsLines], { type: "text/calendar;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "save-the-date-habib-adiba.ics";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);

      showToast("Pengingat kalender (.ics) diunduh");
    });
  }

  /* ------------------------------------------------------------------------
     8. TOAST NOTIFIKASI
     ------------------------------------------------------------------------ */
  let toastTimeout = null;
  function showToast(message) {
    const toast = document.getElementById("toast");
    if (!toast) return;

    toast.textContent = message;
    toast.classList.add("is-visible");

    if (toastTimeout) clearTimeout(toastTimeout);
    toastTimeout = window.setTimeout(() => {
      toast.classList.remove("is-visible");
    }, 2400);
  }

  /* ------------------------------------------------------------------------
     9. AMPLOP DIGITAL (Expand/Collapse + Copy Nomor Rekening)
     ------------------------------------------------------------------------ */
  function copyTextToClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise((resolve, reject) => {
      try {
        const temp = document.createElement("textarea");
        temp.value = text;
        temp.style.position = "fixed";
        temp.style.opacity = "0";
        document.body.appendChild(temp);
        temp.focus();
        temp.select();
        const ok = document.execCommand("copy");
        temp.remove();
        if (ok) resolve();
        else reject(new Error("Copy failed"));
      } catch (err) {
        reject(err);
      }
    });
  }

  function initGiftAndCopy() {
    const toggleBtn = document.getElementById("btn-toggle-gift");
    const panel = document.getElementById("gift-panel");

    if (toggleBtn && panel) {
      toggleBtn.addEventListener("click", () => {
        const isHidden = panel.hasAttribute("hidden");
        if (isHidden) {
          panel.removeAttribute("hidden");
          toggleBtn.setAttribute("aria-expanded", "true");
        } else {
          panel.setAttribute("hidden", "");
          toggleBtn.setAttribute("aria-expanded", "false");
        }
      });
    }

    const copyButtons = document.querySelectorAll("[data-copy]");
    copyButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const value = btn.getAttribute("data-copy") || "";
        const label = btn.getAttribute("data-label") || "Teks";
        const textSpan = btn.querySelector("span");
        const originalText = textSpan ? textSpan.textContent : "";

        copyTextToClipboard(value)
          .then(() => {
            btn.classList.add("is-copied");
            if (textSpan) textSpan.textContent = "Tersalin";
            showToast(`${label} berhasil disalin`);
            window.setTimeout(() => {
              btn.classList.remove("is-copied");
              if (textSpan) textSpan.textContent = originalText;
            }, 1900);
          })
          .catch(() => {
            showToast("Gagal menyalin otomatis, silakan salin manual");
          });
      });
    });
  }

  /* ------------------------------------------------------------------------
     10. LIGHTBOX GALERI FOTO
     ------------------------------------------------------------------------ */
  function initLightbox() {
    const lightbox = document.getElementById("lightbox");
    const imgEl = document.getElementById("lightbox-img");
    const captionEl = document.getElementById("lightbox-caption");
    const closeBtn = document.getElementById("lightbox-close");
    const prevBtn = document.getElementById("lightbox-prev");
    const nextBtn = document.getElementById("lightbox-next");
    const items = Array.from(document.querySelectorAll(".gallery-item"));

    if (!lightbox || !imgEl || items.length === 0) return;

    let currentIndex = 0;

    function getGallerySources() {
      return items.map((btn, idx) => {
        const img = btn.querySelector("img");
        return {
          src: img ? img.src : "",
          alt: img ? img.alt : `Foto galeri ${idx + 1}`,
        };
      });
    }

    function openAt(index) {
      const list = getGallerySources();
      currentIndex = (index + list.length) % list.length;
      const entry = list[currentIndex];
      if (!entry.src) {
        showToast("Foto placeholder sedang tidak tersedia");
        return;
      }
      imgEl.src = entry.src;
      imgEl.alt = entry.alt;
      if (captionEl) captionEl.textContent = `${currentIndex + 1} / ${list.length} · ${entry.alt}`;
      lightbox.removeAttribute("hidden");
    }

    function close() {
      lightbox.setAttribute("hidden", "");
    }

    items.forEach((btn, idx) => {
      btn.addEventListener("click", () => openAt(idx));
    });

    if (closeBtn) closeBtn.addEventListener("click", close);
    if (prevBtn) prevBtn.addEventListener("click", () => openAt(currentIndex - 1));
    if (nextBtn) nextBtn.addEventListener("click", () => openAt(currentIndex + 1));

    lightbox.addEventListener("click", (ev) => {
      if (ev.target === lightbox) close();
    });

    document.addEventListener("keydown", (ev) => {
      if (lightbox.hasAttribute("hidden")) return;
      if (ev.key === "Escape") close();
      if (ev.key === "ArrowLeft") openAt(currentIndex - 1);
      if (ev.key === "ArrowRight") openAt(currentIndex + 1);
    });
  }

  /* ------------------------------------------------------------------------
     11. MODAL LIVE STREAMING
     ------------------------------------------------------------------------ */
  function initStreamModal() {
    const openBtn = document.getElementById("btn-stream");
    const modal = document.getElementById("stream-modal");
    const closeBtn = document.getElementById("stream-modal-close");
    if (!openBtn || !modal) return;

    openBtn.addEventListener("click", () => modal.removeAttribute("hidden"));
    if (closeBtn) {
      closeBtn.addEventListener("click", () => modal.setAttribute("hidden", ""));
    }
    modal.addEventListener("click", (ev) => {
      if (ev.target === modal) modal.setAttribute("hidden", "");
    });
    document.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape" && !modal.hasAttribute("hidden")) {
        modal.setAttribute("hidden", "");
      }
    });
  }

  /* ------------------------------------------------------------------------
     12. FORM RSVP & BUKU TAMU (LocalStorage, aman via textContent)
     ------------------------------------------------------------------------ */
  function loadWishes() {
    try {
      const raw = localStorage.getItem(CONFIG.storageKey);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveWishes(list) {
    try {
      localStorage.setItem(CONFIG.storageKey, JSON.stringify(list));
    } catch {
      // Abaikan jika penyimpanan browser penuh / diblokir
    }
  }

  function formatTimestamp(iso) {
    try {
      const date = new Date(iso);
      return date.toLocaleString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "";
    }
  }

  function renderWishes(list) {
    const listEl = document.getElementById("wishes-list");
    const totalEl = document.getElementById("total-comments");
    const hadirEl = document.getElementById("count-hadir");
    const tidakEl = document.getElementById("count-tidak");
    if (!listEl) return;

    let hadirCount = 0;
    let tidakCount = 0;
    list.forEach((w) => {
      if (w.status === "Hadir") hadirCount += 1;
      else if (w.status === "Tidak Hadir") tidakCount += 1;
    });

    if (totalEl) totalEl.textContent = String(list.length);
    if (hadirEl) hadirEl.textContent = String(hadirCount);
    if (tidakEl) tidakEl.textContent = String(tidakCount);

    listEl.innerHTML = "";

    list.forEach((item) => {
      const card = document.createElement("article");
      card.className = "wish-item";

      const head = document.createElement("div");
      head.className = "wish-head";

      const nameEl = document.createElement("strong");
      nameEl.className = "wish-name";
      nameEl.textContent = item.name;

      const metaEl = document.createElement("span");
      metaEl.className = `wish-meta ${item.status === "Hadir" ? "is-hadir" : "is-tidak"}`;
      metaEl.textContent = item.status;

      head.appendChild(nameEl);
      head.appendChild(metaEl);

      const textEl = document.createElement("p");
      textEl.className = "wish-text";
      textEl.textContent = item.message;

      const timeEl = document.createElement("p");
      timeEl.className = "wish-time";
      timeEl.textContent = formatTimestamp(item.createdAt);

      card.appendChild(head);
      card.appendChild(textEl);
      if (timeEl.textContent) card.appendChild(timeEl);

      listEl.appendChild(card);
    });
  }

  function initRSVP() {
    const form = document.getElementById("rsvp-form");
    const nameInput = document.getElementById("rsvp-name");
    const messageInput = document.getElementById("rsvp-message");
    const statusSelect = document.getElementById("rsvp-status");
    const errorEl = document.getElementById("form-error");
    if (!form || !nameInput || !messageInput || !statusSelect) return;

    let wishes = loadWishes();
    renderWishes(wishes);

    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      if (errorEl) errorEl.textContent = "";

      const name = nameInput.value.trim();
      const message = messageInput.value.trim();
      const status = statusSelect.value;

      if (!name) {
        if (errorEl) errorEl.textContent = "Silakan isi nama Anda terlebih dahulu.";
        nameInput.focus();
        return;
      }
      if (!message) {
        if (errorEl) errorEl.textContent = "Silakan tuliskan ucapan atau do'a Anda.";
        messageInput.focus();
        return;
      }
      if (!status) {
        if (errorEl) errorEl.textContent = "Silakan pilih konfirmasi kehadiran.";
        statusSelect.focus();
        return;
      }

      const newEntry = {
        id: `${Date.now()}`,
        name,
        message,
        status,
        createdAt: new Date().toISOString(),
      };

      wishes = [newEntry, ...wishes];
      saveWishes(wishes);
      renderWishes(wishes);

      messageInput.value = "";
      statusSelect.value = "";
      showToast("Terima kasih atas ucapan & konfirmasi Anda");
    });
  }

  /* ------------------------------------------------------------------------
     INISIALISASI SAAT DOM SIAP
     ------------------------------------------------------------------------ */
  document.addEventListener("DOMContentLoaded", () => {
    initGuestName();
    initImageFallbacks();
    initMusicControls();
    initCoverReveal();
    initScrollReveal();
    initCountdown();
    initSaveTheDate();
    initGiftAndCopy();
    initLightbox();
    initStreamModal();
    initRSVP();
  });
})();