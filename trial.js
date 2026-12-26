// Only in the iPhone trial: a small bar with facts about the phone, and a camera and QR check.
(() => {
  const installed = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  const version = (navigator.userAgent.match(/Version\/([\d.]+)/) || [])[1];
  const fa = (s) => String(s).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d]);
  const facts = [version ? `سافاری ${fa(version)}` : 'مرورگر دیگر', installed ? 'نصب‌شده' : 'نصب نشده'];
  let opened = '';
  addEventListener('flutter-first-frame', () => {
    opened = `باز شدن: ${fa((performance.now() / 1000).toFixed(1))} ثانیه`;
    show();
  });

  const root = document.createElement('div');
  root.attachShadow({ mode: 'open' }).innerHTML = `
    <style>
      * { box-sizing: border-box; font-family: Vazirmatn, -apple-system, sans-serif; }
      .bar { position: fixed; inset: auto 0 0 0; z-index: 9999; display: flex; gap: 8px; align-items: center;
        padding: 8px 12px calc(8px + env(safe-area-inset-bottom)); background: #fff; color: #0B2433;
        border-top: 1px solid #D6E3E6; font-size: 13px; }
      .bar span { flex: 1; }
      button { min-height: 44px; padding: 0 16px; border: 0; border-radius: 22px; background: #0B3C5D; color: #fff; font-size: 14px; }
      .plain { background: #D9F2F3; color: #0B2433; }
      .panel { position: fixed; inset: 0; z-index: 10000; background: #fff; color: #0B2433; padding: 24px 16px;
        padding-top: calc(24px + env(safe-area-inset-top)); display: flex; flex-direction: column; gap: 16px; }
      .panel[hidden] { display: none; }
      video { width: 100%; flex: 1; min-height: 0; object-fit: cover; border-radius: 16px; background: #0B2433; }
      p { margin: 0; font-size: 16px; line-height: 1.8; overflow-wrap: anywhere; }
      small { font-size: 13px; }
    </style>
    <div class="bar" dir="rtl"><span></span><button id="open">امتحان دوربین</button></div>
    <div class="panel" dir="rtl" hidden>
      <p id="said" role="status"></p><video playsinline muted></video>
      <small></small><button id="close" class="plain">بستن</button>
    </div>`;
  document.body.append(root);
  const $ = (q) => root.shadowRoot.querySelector(q);
  const video = $('video');
  let stream, isOn = false;

  function show() {
    const text = [...facts, opened].filter(Boolean).join(' · ');
    $('.bar span').textContent = text;
    $('small').textContent = text;
  }
  show();
  // Only on the first screen, and out of the way of the keyboard.
  setInterval(() => {
    const isFirst = !location.hash || /^#\/(sign-in)?$/.test(location.hash);
    const isTyping = visualViewport && visualViewport.height < innerHeight * 0.8;
    $('.bar').style.display = isFirst && !isTyping ? '' : 'none';
  }, 300);

  $('#open').onclick = async () => {
    $('.panel').hidden = false;
    isOn = true;
    $('#said').textContent = 'اگر اجازه دوربین خواست، قبول کنید.';
    try {
      const got = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (!isOn) return got.getTracks().forEach((t) => t.stop());
      stream = got;
      video.srcObject = stream;
      await video.play();
      $('#said').textContent = 'دوربین باز شد ✓ حالا آن را روی یک کد QR بگیرید.';
      read();
    } catch (error) {
      if (isOn) $('#said').textContent = `دوربین باز نشد ✗ (${error.name || error})`;
    }
  };
  $('#close').onclick = () => {
    isOn = false;
    stream?.getTracks().forEach((t) => t.stop());
    stream = undefined;
    $('.panel').hidden = true;
  };

  const canvas = document.createElement('canvas');
  function read() {
    if (!isOn) return;
    if (video.videoWidth) {
      const scale = Math.min(1, 640 / Math.max(video.videoWidth, video.videoHeight));
      canvas.width = video.videoWidth * scale;
      canvas.height = video.videoHeight * scale;
      const c = canvas.getContext('2d', { willReadFrequently: true });
      c.drawImage(video, 0, 0, canvas.width, canvas.height);
      const found = jsQR(c.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height);
      if (found) {
        $('#said').textContent = 'دوربین باز شد ✓ کد QR خوانده شد ✓';
        return;
      }
    }
    setTimeout(read, 150);
  }
})();
