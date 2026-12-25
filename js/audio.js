/*
 * HALCYON ARCHIMEDES - Audio Module
 * Procedural Web Audio API synthesizer (works offline without external audio files).
 */
(function (global) {
  'use strict';

  const HA = (global.HA = global.HA || {});

  const AudioManager = {
    ctx: null,
    muted: false,
    masterVolume: 0.7,

    unlock: function () {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') this.ctx.resume();
        return;
      }
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    },

    toggleMute: function () {
      this.muted = !this.muted;
      if (HA.HUD) HA.HUD.updateMuteButton();
    },

    playTone: function (freq, duration, type, gainPeak) {
      if (this.muted || this.masterVolume <= 0) return;
      this.unlock();
      if (!this.ctx) return;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime((gainPeak || 0.12) * this.masterVolume, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    },

    playSplash: function (intensity) {
      if (this.muted) return;
      this.unlock();
      if (!this.ctx) return;

      const vol = Math.max(0.04, Math.min(0.22, (intensity || 0.6) * 0.18));
      const now = this.ctx.currentTime;
      const bufferSize = Math.floor(this.ctx.sampleRate * 0.22);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
      }

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(680, now);
      filter.frequency.exponentialRampToValueAtTime(220, now + 0.2);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      noise.start(now);
    },

    playCollect: function () {
      this.playTone(587.33, 0.18, 'triangle', 0.14); // D5
      setTimeout(() => this.playTone(880, 0.28, 'sine', 0.12), 70); // A5
    },

    playLevelComplete: function () {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => {
        setTimeout(() => this.playTone(n, 0.38, 'triangle', 0.13), idx * 90);
      });
    },

    playClick: function () {
      this.playTone(440, 0.08, 'sine', 0.06);
    },

    playWarning: function () {
      this.playTone(220, 0.18, 'sawtooth', 0.07);
    },

    playDefeat: function () {
      const notes = [392.0, 349.23, 293.66, 220.0];
      notes.forEach((n, idx) => {
        setTimeout(() => this.playTone(n, 0.34, 'triangle', 0.12), idx * 100);
      });
    }
  };

  HA.AUDIO = AudioManager;
})(window);
