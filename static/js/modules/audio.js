export class SoundEngine {
    constructor(enabled = true) {
        this.enabled = enabled;
        this.ctx = null;
        this._initGestureUnlock();
    }

    _initGestureUnlock() {
        const unlock = async () => {
            if (!this.ctx) {
                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                if (!AudioCtx) return;
                this.ctx = new AudioCtx();
            }
            if (this.ctx.state === 'suspended') {
                await this.ctx.resume().catch(() => {});
            }
            if (this.ctx && this.ctx.state === 'running') {
                document.removeEventListener('click', unlock);
                document.removeEventListener('keydown', unlock);
            }
        };
        document.addEventListener('click', unlock);
        document.addEventListener('keydown', unlock);
    }

    setEnabled(enabled) {
        this.enabled = Boolean(enabled);
    }

    async playMove(isCapture = false) {
        if (!this.enabled || !this.ctx) return;
        try {
            if (this.ctx.state === 'suspended') {
                await this.ctx.resume();
            }
            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();

            osc.type = 'triangle';
            osc.frequency.setValueAtTime(isCapture ? 260 : 195, now);
            osc.frequency.exponentialRampToValueAtTime(isCapture ? 65 : 52, now + 0.09);

            gain.gain.setValueAtTime(isCapture ? 0.5 : 0.38, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.11);

            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + 0.11);
        } catch {
            // Audio playback is optional
        }
    }
}
