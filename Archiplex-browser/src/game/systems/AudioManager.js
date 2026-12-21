// Singleton Audio Manager for Archiplex
// Background Music Loop Order (archiplex original.mp3 intentionally excluded):
//   1. archiplex lofi.mp3
//   2. archiplex lofi.mp3
//   3. archiplex lofi.mp3
//   4. archiplex wearecharliekirk.mp3
//   5. archiplex britneyspears.mp3
//   (repeats forever)

const STORAGE_KEY_SFX = 'archiplex_sfx_volume';
const STORAGE_KEY_MUSIC = 'archiplex_music_volume';

const MUSIC_PLAYLIST = [
    { src: '/assets/music/archiplex%20lofi.mp3', label: 'Lofi (1/3)' },
    { src: '/assets/music/archiplex%20lofi.mp3', label: 'Lofi (2/3)' },
    { src: '/assets/music/archiplex%20lofi.mp3', label: 'Lofi (3/3)' },
    { src: '/assets/music/archiplex%20wearecharliekirk.mp3', label: 'VR Charlie Kirk' },
    { src: '/assets/music/archiplex%20britneyspears.mp3', label: 'Britney Spears' }
];

const SFX_PATHS = {
    click: '/assets/sfx/archiplex%20click.wav',
    click_return: '/assets/sfx/archiplex%20click_return.wav',
    road_place: '/assets/sfx/archiplex%20road_place.wav',
    road_delete: '/assets/sfx/archiplex%20road_delete.wav',
    pipe_place: '/assets/sfx/archiplex%20pipe_place.wav',
    pipe_delete: '/assets/sfx/archiplex%20pipe_delete.wav',
    repair: '/assets/sfx/archiplex%20repair.wav',
    car: '/assets/sfx/archiplex%20car.wav',
    horn1: '/assets/sfx/archiplex%20horn1.wav',
    horn2: '/assets/sfx/archiplex%20horn2.wav'
};

function loadSavedVolume(key, fallback) {
    try {
        const raw = localStorage.getItem(key);
        if (raw == null) return fallback;
        const val = parseFloat(raw);
        if (Number.isFinite(val)) return Math.max(0, Math.min(1, val));
    } catch {}
    return fallback;
}

class AudioManager {
    constructor() {
        this.playlistIndex = 0;
        this.musicAudio = null;
        this.musicStarted = false;
        this.musicVolume = loadSavedVolume(STORAGE_KEY_MUSIC, 0.35);
        this.sfxVolume = loadSavedVolume(STORAGE_KEY_SFX, 0.65);
        this.musicMuted = this.musicVolume <= 0;
        this.sfxMuted = this.sfxVolume <= 0;
        this.sfxPool = new Map();
        this.hudEl = null;
        this.unlockBound = null;
        this.listeners = new Set();

        this.preloadSfx();
        this.createMusicHUD();
        this.setupAutoplayUnlock();
    }

    onChange(fn) {
        this.listeners.add(fn);
        return () => this.listeners.delete(fn);
    }

    emitChange() {
        for (const fn of this.listeners) {
            try { fn({ sfxVolume: this.sfxVolume, musicVolume: this.musicVolume, musicMuted: this.musicMuted }); } catch {}
        }
    }

    setSfxVolume(vol) {
        const clamped = Math.max(0, Math.min(1, Number(vol)));
        this.sfxVolume = Number.isFinite(clamped) ? clamped : 0.65;
        this.sfxMuted = this.sfxVolume <= 0.001;
        for (const audio of this.sfxPool.values()) {
            audio.volume = this.sfxVolume;
        }
        try { localStorage.setItem(STORAGE_KEY_SFX, String(this.sfxVolume)); } catch {}
        this.emitChange();
    }

    setMusicVolume(vol) {
        const clamped = Math.max(0, Math.min(1, Number(vol)));
        this.musicVolume = Number.isFinite(clamped) ? clamped : 0.35;
        this.musicMuted = this.musicVolume <= 0.001;
        if (this.musicAudio) {
            this.musicAudio.volume = this.musicMuted ? 0 : this.musicVolume;
            if (!this.musicMuted && this.musicStarted && this.musicAudio.paused) {
                this.musicAudio.play().catch(() => {});
            }
        }
        try { localStorage.setItem(STORAGE_KEY_MUSIC, String(this.musicVolume)); } catch {}
        this.updateHUD();
        this.emitChange();
    }

    preloadSfx() {
        for (const [key, src] of Object.entries(SFX_PATHS)) {
            const audio = new Audio(src);
            audio.preload = 'auto';
            audio.volume = this.sfxVolume;
            this.sfxPool.set(key, audio);
        }
    }

    setupAutoplayUnlock() {
        if (typeof window === 'undefined') return;
        this.unlockBound = () => {
            if (!this.musicStarted) {
                this.startMusic();
            }
        };
        window.addEventListener('pointerdown', this.unlockBound, { once: true, capture: true });
        window.addEventListener('keydown', this.unlockBound, { once: true, capture: true });
    }

    startMusic() {
        if (this.musicStarted && this.musicAudio) {
            if (!this.musicMuted && this.musicAudio.paused) {
                this.musicAudio.play().catch(() => {});
            }
            return;
        }
        this.musicStarted = true;
        this.playTrack(this.playlistIndex);
    }

    playTrack(index) {
        this.playlistIndex = ((index % MUSIC_PLAYLIST.length) + MUSIC_PLAYLIST.length) % MUSIC_PLAYLIST.length;
        const track = MUSIC_PLAYLIST[this.playlistIndex];

        if (this.musicAudio) {
            this.musicAudio.onended = null;
            this.musicAudio.pause();
            this.musicAudio.src = '';
        }

        const audio = new Audio(track.src);
        audio.volume = this.musicMuted ? 0 : this.musicVolume;
        audio.onended = () => {
            this.playTrack(this.playlistIndex + 1);
        };
        this.musicAudio = audio;
        this.updateHUD();

        audio.play().catch(() => {
            // Autoplay blocked until next user gesture
            this.musicStarted = false;
            this.setupAutoplayUnlock();
        });
    }

    nextTrack() {
        this.musicStarted = true;
        this.playTrack(this.playlistIndex + 1);
    }

    toggleMusicMute() {
        this.musicMuted = !this.musicMuted;
        if (this.musicAudio) {
            this.musicAudio.volume = this.musicMuted ? 0 : this.musicVolume;
            if (!this.musicMuted && this.musicAudio.paused) {
                this.musicAudio.play().catch(() => {});
            }
        } else if (!this.musicMuted) {
            this.startMusic();
        }
        this.updateHUD();
        this.emitChange();
    }

    playSfx(name, volumeScale = 1) {
        if (this.sfxMuted || this.sfxVolume <= 0.001) return;
        const template = this.sfxPool.get(name);
        if (!template) return;

        try {
            const clone = template.cloneNode();
            clone.volume = Math.max(0, Math.min(1, this.sfxVolume * volumeScale));
            clone.play().catch(() => {});
        } catch {
            // Ignore audio errors
        }
    }

    playHorn() {
        const key = Math.random() < 0.5 ? 'horn1' : 'horn2';
        this.playSfx(key, 0.75);
    }

    setHudVisible(visible) {
        if (this.hudEl) {
            this.hudEl.style.display = visible ? 'flex' : 'none';
        }
    }

    createMusicHUD() {
        if (typeof document === 'undefined' || document.getElementById('archiplex-music-hud')) return;

        const el = document.createElement('div');
        el.id = 'archiplex-music-hud';
        el.style.cssText = [
            'position: fixed',
            'top: 44px',
            'left: 12px',
            'z-index: 9998',
            'display: none',
            'align-items: center',
            'gap: 6px',
            'background: rgba(18, 30, 26, 0.85)',
            'border: 1px solid #4c755e',
            'border-radius: 3px',
            'padding: 3px 7px',
            'font-family: monospace',
            'font-size: 10px',
            'color: #d6eadc',
            'user-select: none'
        ].join(';');

        ['mousedown', 'mouseup', 'pointerdown', 'pointerup', 'wheel', 'click'].forEach(evt => {
            el.addEventListener(evt, e => e.stopPropagation());
        });

        const muteBtn = document.createElement('button');
        muteBtn.dataset.role = 'mute';
        muteBtn.style.cssText = 'background:transparent;border:none;color:#a5e3b9;cursor:pointer;font-family:monospace;font-size:11px;padding:0 2px;';
        muteBtn.onclick = () => this.toggleMusicMute();

        const label = document.createElement('span');
        label.dataset.role = 'label';

        const skipBtn = document.createElement('button');
        skipBtn.textContent = '»';
        skipBtn.title = 'Next Track';
        skipBtn.style.cssText = 'background:transparent;border:none;color:#a5e3b9;cursor:pointer;font-family:monospace;font-size:12px;padding:0 2px;';
        skipBtn.onclick = () => this.nextTrack();

        el.appendChild(muteBtn);
        el.appendChild(label);
        el.appendChild(skipBtn);
        document.body.appendChild(el);
        this.hudEl = el;
        this.updateHUD();
    }

    updateHUD() {
        if (!this.hudEl) return;
        const muteBtn = this.hudEl.querySelector('[data-role="mute"]');
        const label = this.hudEl.querySelector('[data-role="label"]');
        const track = MUSIC_PLAYLIST[this.playlistIndex];
        if (muteBtn) muteBtn.textContent = this.musicMuted ? '🔇' : '♪';
        if (label) label.textContent = track ? track.label : 'Music';
    }
}

const audioManager = new AudioManager();
export default audioManager;
