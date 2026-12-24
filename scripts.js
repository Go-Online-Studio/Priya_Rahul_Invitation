/* ============================================================
   Cinematic Wedding Invitation — JS Engine
   Pure Vanilla JS + GSAP 3.12.5 / ScrollTrigger
   ============================================================ */

/* ----------------------------------------------------------
   0. Single Source of Truth Configuration
   ---------------------------------------------------------- */
var CONFIG = {
  bride: {
    title: 'सौ.कां.',
    name: 'प्रिया',
    nameEn: 'Priya',
    parents: 'सुपुत्री श्री मंगरु यादव एवं श्रीमती उर्मिला यादव',
    grandparents: 'स्व. रामलाल यादव एवं स्व. श्रीमती चिरई देवी'
  },
  groom: {
    title: 'चि.',
    name: 'राहुल',
    nameEn: 'Rahul',
    parents: 'सुपुत्र श्री राजेश कुमार एवं श्रीमती कौशल्या देवी',
    grandparents: 'श्री फलई प्रसाद एवं स्व. श्रीमती जुगुरा देवी'
  },
  hosts: ['स्व. श्री रामवृक्ष यादव', 'श्री मंगरु यादव'],
  familyLine: 'समस्त यादव परिवार',
  weddingDateLabel: '3 March 2027',
  countdownTargetISO: '2027-03-03T19:00:00+05:30',
  venue: {
    heading: 'शुभ स्थल',
    address: 'ग्राम : उमसही, पो. बासपार मिश्र, महाराजगंज, उ.प्र.',
    mapPinUrl: 'TBD' // Exact pin pending; falls back to Google Maps search URL
  },
  phones: ['99350 42596', '84236 35209'],
  whatsappNumber: '919935042596',
  rsvpReplyBy: 'TBD', // Hidden while TBD
  events: [
    { id: 'mehndi',     name: 'मेंहदी',                date: '2027-03-01', day: 'Monday',    time: 'शाम 4:00' },
    { id: 'sangeet',    name: 'संगीत',                 date: '2027-03-01', day: 'Monday',    time: 'शाम 7:00' },
    { id: 'haldi',      name: 'हल्दी व मटकोड़',         date: '2027-03-02', day: 'Tuesday',   time: 'शाम 5:00' },
    { id: 'wedding',    name: 'शुभ विवाह',             date: '2027-03-03', day: 'Wednesday', time: 'रात्रि में' },
    { id: 'preetibhoj', name: 'आशीर्वाद एवं प्रीतिभोज', date: '2027-03-03', day: 'Wednesday', time: 'शाम 7:00' },
    { id: 'vidai',      name: 'कन्या विदाई',           date: '2027-03-04', day: 'Thursday',  time: 'सुबह 9:00' }
  ]
};

var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Apply dynamic CONFIG fields (map URL, optional reply-by line) */
(function hydrateConfigUI() {
  var mapBtn = document.getElementById('venue-map-btn');
  if (mapBtn) {
    var hasExactPin = CONFIG.venue.mapPinUrl && CONFIG.venue.mapPinUrl !== 'TBD';
    mapBtn.href = hasExactPin
      ? CONFIG.venue.mapPinUrl
      : 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(CONFIG.venue.address);
  }

  var replyByEl = document.getElementById('rsvp-reply-by');
  if (replyByEl && CONFIG.rsvpReplyBy && CONFIG.rsvpReplyBy !== 'TBD') {
    replyByEl.textContent = 'Kindly reply by ' + CONFIG.rsvpReplyBy + '. ';
    replyByEl.hidden = false;
  }
})();

/* ----------------------------------------------------------
   1. Dynamic Viewport Height Fix
   ---------------------------------------------------------- */
function setActualVh() {
  var vh = window.innerHeight * 0.01;
  document.documentElement.style.setProperty('--vh', vh + 'px');
}
setActualVh();

/* ----------------------------------------------------------
   2. Scroll Restoration
   ---------------------------------------------------------- */
if ('scrollRestoration' in history) {
  history.scrollRestoration = 'manual';
}
window.scrollTo(0, 0);

window.addEventListener('beforeunload', function () { window.scrollTo(0, 0); });
window.addEventListener('resize', function () {
  setActualVh();
  if (!document.body.classList.contains('unlocked')) window.scrollTo(0, 0);
});
window.addEventListener('orientationchange', function () {
  setTimeout(setActualVh, 200);
  if (!document.body.classList.contains('unlocked')) window.scrollTo(0, 0);
});

/* ----------------------------------------------------------
   3. Ultra-Fast Loader (Don't block tap screen on video; max 900ms)
   ---------------------------------------------------------- */
(function () {
  var loader = document.getElementById('global-loader');
  if (!loader) return;
  var done = false;

  function hideLoader() {
    if (done) return;
    done = true;
    loader.classList.add('hidden');
    setTimeout(function () {
      if (loader && loader.parentNode) loader.parentNode.removeChild(loader);
    }, 500);
  }

  function whenImageLoaded(img) {
    if (!img) return Promise.resolve();
    if (img.complete && img.naturalWidth > 0) return Promise.resolve();
    return new Promise(function (resolve) {
      img.addEventListener('load', resolve, { once: true });
      img.addEventListener('error', resolve, { once: true });
    });
  }

  // Only wait for first-section images; video buffers in parallel behind the tap screen
  var secIntroImages = Array.from(document.querySelectorAll('#sec-intro img'));
  Promise.all(secIntroImages.map(whenImageLoaded)).then(hideLoader).catch(hideLoader);

  // Strict cap so tap screen appears almost immediately even on slow 3G
  setTimeout(hideLoader, 900);
})();

/* ----------------------------------------------------------
   4. Intro Video Logic
   ---------------------------------------------------------- */
var introLayer = document.getElementById('intro-layer');
var introVideo = document.getElementById('intro-video');
var tapScreen  = document.getElementById('tap-screen');
var mfab       = document.getElementById('mfab');
var scrollInd  = document.getElementById('scroll-indicator');
var bgAudio    = document.getElementById('bg-music');

var musicPlaying = false;
var appRevealed  = false;

function safePlayVideo() {
  if (!introVideo) {
    revealApp();
    return;
  }
  introVideo.muted = false;
  introVideo.volume = 1.0;
  if (bgAudio) { bgAudio.pause(); bgAudio.currentTime = 0; }
  var p = introVideo.play();
  if (p) {
    p.catch(function () {
      introVideo.muted = true;
      introVideo.play().catch(function () { revealApp(); });
    });
  }
}

if (tapScreen) {
  tapScreen.addEventListener('click', function () {
    // Unlock audio context on user gesture
    if (bgAudio) {
      bgAudio.muted = true;
      bgAudio.play().then(function () { bgAudio.pause(); }).catch(function () {});
      bgAudio.muted = false;
      bgAudio.currentTime = 0;
    }

    if (introVideo) introVideo.classList.add('playing');
    safePlayVideo();

    tapScreen.style.opacity = '0';
    tapScreen.style.pointerEvents = 'none';
    setTimeout(function () { tapScreen.classList.add('hidden'); }, 1000);
  }, { once: true });
}

if (introVideo) {
  introVideo.addEventListener('pause', function () {
    if (!introVideo.ended && introVideo.classList.contains('playing') && !appRevealed) {
      introVideo.play().catch(function () {});
    }
  });

  introVideo.addEventListener('timeupdate', function () {
    if (!introVideo.duration) return;
    var remaining = introVideo.duration - introVideo.currentTime;
    if (remaining < 1.2 && introVideo.style.opacity !== '0') {
      introVideo.style.transition = 'opacity 1s ease';
      introVideo.style.opacity = '0';
    }
  });

  introVideo.addEventListener('ended', function () {
    revealApp();
  });

  introVideo.addEventListener('error', function () {
    revealApp();
  });
}

function revealApp() {
  if (appRevealed) return;
  appRevealed = true;

  if (introLayer) {
    introLayer.classList.add('fade-out');
    setTimeout(function () { introLayer.classList.add('hidden'); }, 1600);
  }

  setTimeout(function () {
    initGSAPAnimations();
    document.body.classList.add('unlocked');
    if (mfab) mfab.classList.add('visible');
    if (scrollInd) scrollInd.classList.add('visible');
    initImageScrollRefresh();
    startBgMusic();
  }, 800);
}

/* ----------------------------------------------------------
   5. Music FAB & Scroll Indicator
   ---------------------------------------------------------- */
function startBgMusic() {
  if (!bgAudio) return;
  bgAudio.volume = 0.45;
  bgAudio.play().then(function () {
    musicPlaying = true;
    updateFabIcon(true);
  }).catch(function () {
    musicPlaying = false;
    updateFabIcon(false);
  });
}

function updateFabIcon(isOn) {
  var iconOn  = document.getElementById('icon-on');
  var iconOff = document.getElementById('icon-off');
  if (isOn) {
    if (mfab) mfab.classList.add('playing');
    if (iconOn) iconOn.style.display = 'block';
    if (iconOff) iconOff.style.display = 'none';
  } else {
    if (mfab) mfab.classList.remove('playing');
    if (iconOn) iconOn.style.display = 'none';
    if (iconOff) iconOff.style.display = 'block';
  }
}

window.toggleMusic = function () {
  if (!bgAudio) return;
  if (musicPlaying) {
    bgAudio.pause();
    musicPlaying = false;
    updateFabIcon(false);
  } else {
    bgAudio.play().then(function () {
      musicPlaying = true;
      updateFabIcon(true);
    }).catch(function () {
      musicPlaying = false;
      updateFabIcon(false);
    });
  }
};

if (scrollInd) {
  function scrollToInvite() {
    var next = document.getElementById('sec-invite');
    if (next) next.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
  }
  scrollInd.addEventListener('click', scrollToInvite);
  scrollInd.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      scrollToInvite();
    }
  });
}

window.addEventListener('scroll', function () {
  if (!scrollInd) return;
  if (window.scrollY > 60) {
    scrollInd.classList.add('hidden-after-scroll');
  } else {
    scrollInd.classList.remove('hidden-after-scroll');
  }
}, { passive: true });

/* ----------------------------------------------------------
   6. ScrollTrigger Refresh after Lazy Images Load
   ---------------------------------------------------------- */
var refreshAttached = false;
function initImageScrollRefresh() {
  if (refreshAttached) return;
  refreshAttached = true;
  if (typeof ScrollTrigger === 'undefined') return;

  var refreshTimer = null;
  function scheduleRefresh() {
    if (refreshTimer) clearTimeout(refreshTimer);
    refreshTimer = setTimeout(function () {
      if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();
    }, 150);
  }

  document.querySelectorAll('#app img').forEach(function (img) {
    if (!img.complete) {
      img.addEventListener('load', scheduleRefresh, { once: true });
      img.addEventListener('error', scheduleRefresh, { once: true });
    }
  });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(scheduleRefresh);
  }
}

/* ----------------------------------------------------------
   7. GSAP Animations Master Init (with safe fallback)
   ---------------------------------------------------------- */
function initGSAPAnimations() {
  if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') {
    // Fallback: .reveal defaults to opacity: 1 in CSS, so content stays visible.
    return;
  }

  gsap.registerPlugin(ScrollTrigger);

  if (reducedMotion) {
    // Ensure hands and signboard settle cleanly with no motion
    var gh = document.getElementById('girl-hand');
    var bh = document.getElementById('groom-hand');
    if (gh) gsap.set(gh, { left: '0%', opacity: 1 });
    if (bh) gsap.set(bh, { right: '0%', opacity: 1 });
    return;
  }

  // ---- TEXT REVEAL ANIMATIONS (GSAP alone) ----
  document.querySelectorAll('.reveal').forEach(function (el) {
    gsap.fromTo(el,
      { opacity: 0, y: 30, scale: 0.94, filter: 'blur(5px)' },
      {
        opacity: 1, y: 0, scale: 1, filter: 'blur(0px)',
        duration: 0.85,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: el,
          start: 'top 90%',
          toggleActions: 'play none none none',
          once: true
        }
      }
    );
  });

  // ---- SECTION 1: HAND MERGE ANIMATION ----
  var girlHand  = document.getElementById('girl-hand');
  var groomHand = document.getElementById('groom-hand');
  if (girlHand && groomHand) {
    gsap.timeline({
      scrollTrigger: {
        trigger: '#sec-intro',
        start: 'top 50%',
        once: true
      }
    })
      .to(girlHand, { left: '0%', opacity: 1, duration: 2, ease: 'power2.out' }, 0)
      .to(groomHand, { right: '0%', opacity: 1, duration: 2, ease: 'power2.out' }, 0);
  }

  // ---- SECTION 3: MEHNDI 3D SWING ANIMATION ----
  var swingCouple = document.getElementById('swing-couple');
  if (swingCouple) {
    gsap.set(swingCouple.parentElement, { perspective: 800 });
    gsap.to(swingCouple, {
      rotationX: 15,
      duration: 2.5,
      ease: 'sine.inOut',
      yoyo: true,
      repeat: -1,
      transformOrigin: 'top center'
    });
  }

  // ---- SECTION 4: SANGEET ANIMATIONS ----
  var malaHand = document.getElementById('mala-hand');
  if (malaHand) {
    gsap.timeline({ repeat: -1 })
      .to(malaHand, { rotation: -90, duration: 1.1, ease: 'sine.inOut' })
      .to(malaHand, { rotation: -11, duration: 1.0, ease: 'sine.inOut' })
      .to(malaHand, { rotation: 8,   duration: 1.2, ease: 'power1.inOut' })
      .to(malaHand, { rotation: 4,   duration: 0.35, ease: 'sine.inOut' })
      .to(malaHand, { rotation: 8,   duration: 0.35, ease: 'sine.inOut' })
      .to(malaHand, { rotation: 0,   duration: 1.0, ease: 'sine.inOut' });
  }

  var rangoliHand = document.getElementById('rangoli-hand');
  if (rangoliHand) {
    gsap.to(rangoliHand, {
      rotation: -5,
      duration: 2,
      ease: 'sine.inOut',
      yoyo: true,
      repeat: -1,
      transformOrigin: 'top left'
    });
  }

  // ---- SECTION 5: HALDI HEAD SWAY ANIMATION ----
  var haldiBackHead  = document.getElementById('haldi-back-head');
  var haldiFrontHead = document.getElementById('haldi-front-head');
  if (haldiBackHead && haldiFrontHead) {
    gsap.to([haldiBackHead, haldiFrontHead], {
      rotation: 5,
      duration: 1.8,
      ease: 'sine.inOut',
      yoyo: true,
      repeat: -1,
      transformOrigin: 'bottom center'
    });
  }

  // ---- SECTION 6: WEDDING DAY SCROLL ANIMATION ----
  var weddingCouple = document.getElementById('wedding-couple');
  if (weddingCouple) {
    gsap.to(weddingCouple, {
      y: '-22vh',
      scale: 0.4,
      ease: 'none',
      scrollTrigger: {
        trigger: '#sec-wedding',
        start: 'top 50%',
        end: 'bottom 40%',
        toggleActions: 'play none none reset',
        scrub: true
      }
    });
  }

  // ---- SECTION 7: VIDAI DOLI & FAMILY ----
  var vidaiDoli = document.getElementById('vidai-doli');
  if (vidaiDoli) {
    // Scroll-scrubbed gentle travel from centre toward right
    gsap.fromTo(vidaiDoli,
      { xPercent: -5 },
      {
        xPercent: 12,
        ease: 'none',
        scrollTrigger: {
          trigger: '#sec-vidai',
          start: 'top 80%',
          end: 'bottom 15%',
          scrub: true,
          invalidateOnRefresh: true
        }
      }
    );
    // Gentle 3px vertical walking bob on the inner img so it composes cleanly with scrub
    var vidaiDoliImg = vidaiDoli.querySelector('img');
    if (vidaiDoliImg) {
      gsap.to(vidaiDoliImg, {
        y: -3,
        duration: 0.9,
        ease: 'sine.inOut',
        yoyo: true,
        repeat: -1
      });
    }
  }

  var vidaiFamily = document.getElementById('vidai-family');
  if (vidaiFamily) {
    gsap.to(vidaiFamily, {
      rotation: 1.4,
      duration: 2.6,
      ease: 'sine.inOut',
      yoyo: true,
      repeat: -1,
      transformOrigin: '25% 72%'
    });
  }

  // ---- SECTION 8: VENUE SIGNBOARD PENDULUM & PARALLAX ----
  var signboard = document.getElementById('venue-signboard');
  if (signboard) {
    var signTL = gsap.timeline({
      scrollTrigger: {
        trigger: '#sec-venue',
        start: 'top 62%',
        once: true
      }
    });
    signTL
      .fromTo(signboard,
        { yPercent: -24, opacity: 0, rotation: -6 },
        { yPercent: 0, opacity: 1, rotation: 5, duration: 0.75, ease: 'power2.out' }
      )
      .to(signboard, { rotation: -3.2, duration: 0.55, ease: 'sine.inOut' })
      .to(signboard, { rotation: 1.8,  duration: 0.5,  ease: 'sine.inOut' })
      .to(signboard, { rotation: -0.8, duration: 0.45, ease: 'sine.inOut' })
      .to(signboard, { rotation: 0,    duration: 0.4,  ease: 'sine.out' });
  }

  var venueBg = document.getElementById('venue-bg');
  var venueGate = document.getElementById('venue-gate');
  if (venueBg) {
    gsap.fromTo(venueBg,
      { yPercent: -3 },
      {
        yPercent: 3,
        ease: 'none',
        scrollTrigger: {
          trigger: '#sec-venue',
          start: 'top bottom',
          end: 'bottom top',
          scrub: true
        }
      }
    );
  }
  if (venueGate) {
    gsap.fromTo(venueGate,
      { yPercent: 2.5 },
      {
        yPercent: -2.5,
        ease: 'none',
        scrollTrigger: {
          trigger: '#sec-venue',
          start: 'top bottom',
          end: 'bottom top',
          scrub: true
        }
      }
    );
  }

  requestAnimationFrame(function () {
    ScrollTrigger.refresh(true);
    setTimeout(function () { ScrollTrigger.refresh(true); }, 600);
  });
}

/* ----------------------------------------------------------
   8. Countdown Timer (ISO with +05:30 IST timezone)
   ---------------------------------------------------------- */
(function initCountdown() {
  var target = new Date(CONFIG.countdownTargetISO).getTime();

  var dEl       = document.getElementById('cd-days');
  var hEl       = document.getElementById('cd-hours');
  var mEl       = document.getElementById('cd-mins');
  var sEl       = document.getElementById('cd-secs');
  var headingEl = document.getElementById('countdown-heading');
  var gridEl    = document.getElementById('countdown-grid');
  var arrivedEl = document.getElementById('countdown-arrived');
  if (!dEl) return;

  function pad(n) { return String(n).padStart(2, '0'); }

  var tid = null;
  function tick() {
    var dist = target - Date.now();
    if (dist <= 0) {
      if (tid) clearInterval(tid);
      if (headingEl) headingEl.style.display = 'none';
      if (gridEl) gridEl.style.display = 'none';
      if (arrivedEl) arrivedEl.hidden = false;
      return;
    }
    dEl.textContent = pad(Math.floor(dist / 86400000));
    hEl.textContent = pad(Math.floor((dist % 86400000) / 3600000));
    mEl.textContent = pad(Math.floor((dist % 3600000) / 60000));
    sEl.textContent = pad(Math.floor((dist % 60000) / 1000));
  }

  tick();
  tid = setInterval(tick, 1000);
})();

/* ----------------------------------------------------------
   9. RSVP — Attendance, Event Chips, Alerts, WhatsApp Send
   ---------------------------------------------------------- */
var rsvpAttendance = 'yes';

window.toggleAttendance = function (val) {
  rsvpAttendance = val;
  var yesBtn    = document.querySelector('.att-btn.yes');
  var noBtn     = document.querySelector('.att-btn.no');
  var eventsGrp = document.getElementById('events-group');

  if (val === 'yes') {
    yesBtn && yesBtn.classList.add('active');
    noBtn  && noBtn.classList.remove('active');
    if (eventsGrp) eventsGrp.style.display = 'block';
  } else {
    noBtn  && noBtn.classList.add('active');
    yesBtn && yesBtn.classList.remove('active');
    if (eventsGrp) eventsGrp.style.display = 'none';
  }
};

document.querySelectorAll('.event-chip').forEach(function (chip) {
  function toggleChip() {
    chip.classList.toggle('active');
    chip.setAttribute('aria-checked', chip.classList.contains('active') ? 'true' : 'false');
  }
  chip.addEventListener('click', toggleChip);
  chip.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      toggleChip();
    }
  });
});

window.showRsvpAlert = function (msg) {
  var box  = document.getElementById('rsvp-alert');
  var text = document.getElementById('rsvp-alert-text');
  if (!box || !text) return;
  text.textContent = msg;
  box.classList.add('show');
  box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
};

window.closeRsvpAlert = function () {
  var box = document.getElementById('rsvp-alert');
  if (box) box.classList.remove('show');
};

window.sendRSVP = function () {
  var nameInput  = document.getElementById('rsvp-name');
  var phoneInput = document.getElementById('rsvp-phone');
  var name  = nameInput  ? nameInput.value.trim()  : '';
  var phone = phoneInput ? phoneInput.value.trim() : '';

  if (!name) {
    window.showRsvpAlert('Please enter your full name before sending RSVP.');
    if (nameInput) nameInput.focus();
    return;
  }
  if (!phone || phone.length < 7) {
    window.showRsvpAlert('Please enter a valid phone number before sending RSVP.');
    if (phoneInput) phoneInput.focus();
    return;
  }
  window.closeRsvpAlert();

  var divider   = '━━━━━━━━━━━━━━━━━━━━━━';
  var attending = rsvpAttendance === 'yes';
  var events    = attending
    ? Array.from(document.querySelectorAll('.event-chip.active')).map(function (c) { return c.textContent.trim(); }).join(', ') || 'None selected'
    : '—';

  var pairLabel = CONFIG.bride.name + ' & ' + CONFIG.groom.name;
  var msg = '';
  msg += '✨ *' + pairLabel + ' — Confirmation* ✨\n';
  msg += divider + '\n\n';
  msg += '👤 *Guest:* ' + name + '\n';
  msg += '📱 *Phone:* ' + phone + '\n\n';
  msg += '💌 *Response:* ' + (attending ? '🎉 Joyfully Attending' : '🥺 Regretfully Unable to Attend') + '\n';
  if (attending) {
    msg += '🗓️ *Events Attending:*\n   ' + events + '\n';
  }
  msg += '\n' + divider + '\n';
  msg += '_Sent via the Wedding Invitation of_\n';
  msg += '_' + pairLabel + ' • ' + CONFIG.weddingDateLabel + '_\n';
  msg += '_' + CONFIG.familyLine + '_\n';
  msg += divider;

  var waBase   = 'https://api.whatsapp.com/send';
  var waUrl    = waBase + '?phone=' + CONFIG.whatsappNumber + '&text=' + encodeURIComponent(msg);

  window.open(waUrl, '_blank', 'noopener,noreferrer');

  if (nameInput)  nameInput.value  = '';
  if (phoneInput) phoneInput.value = '';
};

/* ----------------------------------------------------------
   10. Petal Animations (Section-sized, paused off-screen)
   ---------------------------------------------------------- */
function clamp(val, min, max) {
  return Math.min(Math.max(val, min), max);
}

function drawPetalShape(ctx, x, y, rotation, scale, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.scale(scale, scale);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-12, -8, -14, -28, 0, -34);
  ctx.bezierCurveTo(14, -28, 12, -8, 0, 0);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function startPetalCanvas(opts) {
  var canvasEl = document.getElementById(opts.canvasId);
  if (!canvasEl || reducedMotion) return;

  var sectionEl = canvasEl.closest('section') || canvasEl.parentElement;
  if (!sectionEl) return;

  var ctx = canvasEl.getContext('2d');
  var speedMin = opts.speedMin || 0.25;
  var speedMax = opts.speedMax || 0.75;
  var sizeMin  = opts.sizeMin  || 0.16;
  var sizeMax  = opts.sizeMax  || 0.34;
  var colors   = opts.colors;
  var petalCount = clamp(opts.count || 20, 10, 40);

  var w = 0;
  var h = 0;

  function resizeCanvas() {
    var rect = sectionEl.getBoundingClientRect();
    w = Math.max(1, Math.round(rect.width || sectionEl.clientWidth || 390));
    h = Math.max(1, Math.round(rect.height || sectionEl.clientHeight || 680));
    canvasEl.width  = w;
    canvasEl.height = h;
  }
  resizeCanvas();

  function makePetal(init) {
    var p = {};
    p.reset = function (first) {
      var margin = w * 0.08;
      this.x = margin + Math.random() * Math.max(1, w - margin * 2);
      this.y = first ? Math.random() * h - h : -30;
      this.targetOffset = (Math.random() - 0.5) * (w * 0.5);
      this.vy = speedMin + Math.random() * (speedMax - speedMin);
      this.rot = Math.random() * Math.PI * 2;
      this.rs = (Math.random() - 0.5) * 0.02;
      this.scale = sizeMin + Math.random() * (sizeMax - sizeMin);
      this.color = colors[Math.floor(Math.random() * colors.length)];
      this.swaySpeed = 0.005 + Math.random() * 0.015;
      this.swayAmount = 0.4 + Math.random() * 1.2;
    };
    p.update = function () {
      this.y += this.vy;
      var targetX = w / 2 + this.targetOffset;
      this.x += (targetX - this.x) * 0.008;
      this.x += Math.sin(this.y * this.swaySpeed) * this.swayAmount;
      this.rot += this.rs;
      if (this.y > h + 40) this.reset(false);
    };
    p.draw = function () {
      var alpha = 1;
      var fadeStart = h * 0.82;
      if (this.y > fadeStart) {
        alpha = Math.max(0, 1 - (this.y - fadeStart) / Math.max(1, h - fadeStart));
      }
      ctx.globalAlpha = alpha;
      drawPetalShape(ctx, this.x, this.y, this.rot, this.scale, this.color);
      ctx.globalAlpha = 1;
    };
    p.reset(init);
    return p;
  }

  var petals = [];
  for (var i = 0; i < petalCount; i++) petals.push(makePetal(true));

  var rafId = null;
  var active = false;

  function loop() {
    if (!active) {
      rafId = null;
      return;
    }
    ctx.clearRect(0, 0, w, h);
    for (var i = 0; i < petals.length; i++) {
      petals[i].update();
      petals[i].draw();
    }
    rafId = requestAnimationFrame(loop);
  }

  function startLoop() {
    if (active) return;
    resizeCanvas();
    active = true;
    if (!rafId) rafId = requestAnimationFrame(loop);
  }

  function stopLoop() {
    active = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  // Pause off-screen canvases using IntersectionObserver
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) startLoop();
        else stopLoop();
      });
    }, { rootMargin: '80px 0px' });
    io.observe(sectionEl);
  } else {
    startLoop();
  }

  // Keep canvas matched to its section height as lazy images finish loading
  if ('ResizeObserver' in window) {
    var ro = new ResizeObserver(resizeCanvas);
    ro.observe(sectionEl);
  } else {
    window.addEventListener('resize', resizeCanvas);
  }
}

// Initialize petal canvases matching the new section order
startPetalCanvas({
  canvasId: 'canvas-mehndi',
  colors: ['rgba(34, 139, 34, 0.85)', 'rgba(50, 205, 50, 0.8)', 'rgba(0, 128, 0, 0.85)'],
  count: 22
});
startPetalCanvas({
  canvasId: 'canvas-sangeet',
  colors: ['rgba(128, 0, 128, 0.85)', 'rgba(218, 112, 214, 0.85)', 'rgba(148, 0, 211, 0.8)'],
  count: 22
});
startPetalCanvas({
  canvasId: 'canvas-haldi',
  colors: ['rgba(255, 204, 0, 0.9)', 'rgba(255, 153, 0, 0.9)', 'rgba(255, 230, 0, 0.9)'],
  count: 24
});
startPetalCanvas({
  canvasId: 'canvas-wedding',
  colors: ['rgba(220, 20, 60, 0.88)', 'rgba(178, 34, 34, 0.88)', 'rgba(255, 105, 180, 0.82)', 'rgba(255, 182, 193, 0.82)'],
  count: 24
});
startPetalCanvas({
  canvasId: 'canvas-vidai',
  colors: ['rgba(255, 153, 0, 0.88)', 'rgba(255, 204, 0, 0.85)', 'rgba(220, 20, 60, 0.82)', 'rgba(255, 130, 160, 0.82)'],
  count: 24
});
startPetalCanvas({
  canvasId: 'canvas-venue',
  colors: ['rgba(244, 152, 24, 0.9)', 'rgba(255, 198, 42, 0.88)', 'rgba(255, 140, 0, 0.85)'],
  count: 20
});
