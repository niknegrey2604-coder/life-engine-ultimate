/* LIFE ENGINE: ULTIMATE — Web Audio synthesizer. No sample files. */
var SFX = (function () {
  var ctx = null;
  var master = null;
  var noiseBuf = null;
  var enabled = true;
  var unlocked = false;

  function context() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.18;
      master.connect(ctx.destination);
      var len = ctx.sampleRate * 1;
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      var data = noiseBuf.getChannelData(0);
      for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, gain, delay, slide) {
    var ac = context();
    if (!ac || !enabled) return;
    var t = ac.currentTime + (delay || 0);
    var o = ac.createOscillator();
    var g = ac.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(Math.max(40, freq), t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain || 0.2), t + Math.min(0.03, dur * 0.3));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  function noise(dur, gain, delay, freq, q) {
    var ac = context();
    if (!ac || !enabled || !noiseBuf) return;
    var t = ac.currentTime + (delay || 0);
    var src = ac.createBufferSource();
    src.buffer = noiseBuf;
    var filter = ac.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = freq || 1800;
    filter.Q.value = q || 0.7;
    var g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain || 0.2, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  var songs = {
    click: function () {
      tone(880, 0.05, "square", 0.08);
      tone(1320, 0.04, "square", 0.04, 0.02);
    },
    cash: function () {
      noise(0.08, 0.18, 0, 2400, 2);
      tone(1568, 0.08, "square", 0.1, 0.05);
      tone(2093, 0.12, "square", 0.08, 0.1);
      noise(0.05, 0.12, 0.16, 1800, 3);
    },
    promo: function () {
      [523, 659, 784, 1046].forEach(function (f, i) { tone(f, 0.16, "triangle", 0.12, i * 0.09); });
    },
    siren: function () {
      tone(740, 0.28, "sawtooth", 0.08, 0, 480);
      tone(480, 0.28, "sawtooth", 0.08, 0.28, 760);
      tone(740, 0.28, "sawtooth", 0.07, 0.56, 480);
    },
    heartbeat: function () {
      tone(70, 0.12, "sine", 0.35, 0, 50);
      tone(90, 0.08, "sine", 0.2, 0.16, 60);
      tone(70, 0.12, "sine", 0.3, 0.55, 48);
    },
    fanfare: function () {
      [523, 659, 784, 1046, 784, 1174].forEach(function (f, i) {
        tone(f, 0.2, "square", 0.07, i * 0.12);
        tone(f / 2, 0.2, "triangle", 0.05, i * 0.12);
      });
    },
    year: function () {
      noise(0.25, 0.08, 0, 600, 0.4);
      tone(220, 0.3, "sine", 0.06, 0, 440);
    },
    error: function () {
      tone(180, 0.18, "sawtooth", 0.08, 0, 90);
      tone(140, 0.2, "square", 0.06, 0.12);
    },
    success: function () {
      tone(660, 0.1, "sine", 0.1);
      tone(880, 0.14, "sine", 0.1, 0.08);
    },
    jail: function () {
      noise(0.2, 0.25, 0, 400, 1);
      tone(120, 0.25, "square", 0.1);
      tone(90, 0.3, "triangle", 0.08, 0.1);
    },
    wedding: function () {
      [659, 784, 988, 1174, 988, 784, 1174].forEach(function (f, i) { tone(f, 0.22, "sine", 0.09, i * 0.14); });
    },
    ui: function () {
      tone(540, 0.04, "sine", 0.05);
    },
    chip: function () {
      tone(420, 0.06, "square", 0.06);
      noise(0.05, 0.05, 0.02, 3000, 4);
    },
    punch: function () {
      noise(0.12, 0.22, 0, 200, 0.6);
      tone(90, 0.15, "sine", 0.2, 0, 40);
    },
    notify: function () {
      tone(880, 0.08, "triangle", 0.08);
      tone(1174, 0.12, "triangle", 0.07, 0.09);
    }
  };

  function play(name) {
    if (!enabled || !unlocked) return;
    try { (songs[name] || songs.click)(); } catch (e) { /* autoplay can reject the context */ }
  }

  function unlock() {
    unlocked = true;
    try { context(); } catch (e) { /* no output device */ }
  }

  function setEnabled(v) {
    enabled = !!v;
    if (enabled && unlocked) unlock();
  }

  function isEnabled() { return enabled; }

  return { play: play, setEnabled: setEnabled, isEnabled: isEnabled, unlock: unlock };
})();
