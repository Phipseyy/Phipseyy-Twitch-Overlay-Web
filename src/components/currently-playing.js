class CurrentlyPlaying extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
        this.spotifyApi = new SpotifyWebApi();
        this.audioCtx = null;
        this.analyser = null;
        this.mediaStream = null;
        this.source = null;
        this.dominantColor = '#ffffffff';
        this.dataArray = null;
        this.resizeObserver = null;
        this.lastCanvasWidth = 0;
        this.MIN_BAR_WIDTH = CONFIG?.spectralizer?.barWidth ?? 4;
        this.BAR_SPACING = CONFIG?.spectralizer?.barGap ?? 1;
    }

    connectedCallback() {
        this.shadowRoot.innerHTML = `
            <link rel="stylesheet" href="components/currently-playing.css">

            <div class="currently-playing-content">
                <img id="track-artwork">
                <div id="track-info">
                    <canvas id="spectrum-canvas"></canvas>
                    <span id="track-title"></span>
                    <span id="track-artist"></span>
                    <div id="progress-bar">
                        <div id="progress-fill"></div>
                    </div>
                </div>
            </div>
        `;
        this.init();
    }

    disconnectedCallback() {
        if (this.resizeObserver) {
            this.resizeObserver.disconnect();
        }
    }

    async refreshAccessToken() {
        const { client_id, client_secret, refresh_token } = CONFIG.spotify;
        const response = await fetch('https://accounts.spotify.com/api/token', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                'Authorization': 'Basic ' + btoa(client_id + ':' + client_secret)
            },
            body: new URLSearchParams({
                grant_type: 'refresh_token',
                refresh_token
            })
        });
        const data = await response.json();
        if (data.error) throw new Error(data.error);
        this.spotifyApi.setAccessToken(data.access_token);
        return data.expires_in;
    }

    rgbToHsl(r, g, b) {
        r /= 255, g /= 255, b /= 255;
        const max = Math.max(r, g, b), min = Math.min(r, g, b);
        let h, s, l = (max + min) / 2;

        if (max === min) {
            h = s = 0;
        } else {
            const d = max - min;
            s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
            switch (max) {
                case r: h = (g - b) / d + (g < b ? 6 : 0); break;
                case g: h = (b - r) / d + 2; break;
                case b: h = (r - g) / d + 4; break;
            }
            h /= 6;
        }
        return [h, s, l];
    }

    hslToRgb(h, s, l) {
        let r, g, b;

        if (s === 0) {
            r = g = b = l;
        } else {
            const hue2rgb = (p, q, t) => {
                if (t < 0) t += 1;
                if (t > 1) t -= 1;
                if (t < 1/6) return p + (q - p) * 6 * t;
                if (t < 1/2) return q;
                if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
                return p;
            };
            const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
            const p = 2 * l - q;
            r = hue2rgb(p, q, h + 1/3);
            g = hue2rgb(p, q, h);
            b = hue2rgb(p, q, h - 1/3);
        }
        return [r * 255, g * 255, b * 255];
    }

     getAverageColor(imgElement) {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        const width = imgElement.naturalWidth || imgElement.width;
        const height = imgElement.naturalHeight || imgElement.height;

        if (width === 0 || height === 0) {
            return this.dominantColor;
        }

        canvas.width = width;
        canvas.height = height;
        ctx.drawImage(imgElement, 0, 0, width, height);

        let data;
        try {
            data = ctx.getImageData(0, 0, width, height).data;
        } catch (e) {
            console.error("Error loading Image Data:", e);
            return '#ffffffff';
        }

        let r = 0, g = 0, b = 0;
        const pixelCount = data.length / 4;

        for (let i = 0; i < data.length; i += 4) {
            r += data[i];
            g += data[i + 1];
            b += data[i + 2];
        }

        r = r / pixelCount;
        g = g / pixelCount;
        b = b / pixelCount;

        let [h, s, l] = this.rgbToHsl(r, g, b);

        const minLightness = 0.45;
        if (l < minLightness) {
            l = minLightness;
        }

        let [finalR, finalG, finalB] = this.hslToRgb(h, s, l);

        const toHex = c => ('0' + Math.round(c).toString(16)).slice(-2);
        return `#${toHex(finalR)}${toHex(finalG)}${toHex(finalB)}`;
    }

    async updateNowPlaying() {
        try {
            const data = await this.spotifyApi.getMyCurrentPlaybackState();
            if (data?.item) {
                const artwork = this.shadowRoot.querySelector('#track-artwork');
                const trackTitle = this.shadowRoot.querySelector('#track-title');
                const trackArtist = this.shadowRoot.querySelector('#track-artist');
                const progressFill = this.shadowRoot.querySelector('#progress-fill');
                const progressBar = this.shadowRoot.querySelector('#progress-bar');

                trackTitle.textContent = data.item.name;
                trackArtist.textContent = data.item.artists.map(a => a.name).join(', ');

                if (data.is_playing) {
                    progressBar.style.display = 'block';
                    const progress = data.progress_ms || 0;
                    const duration = data.item.duration_ms || 1;
                    progressFill.style.width = `${(progress / duration) * 100}%`;
                } else {
                    progressBar.style.display = 'none';
                }

                const albumImages = data.item.album.images;
                const newSrc = albumImages?.length ? albumImages[0].url : '';

                if (newSrc && artwork.src !== newSrc) {
                    artwork.classList.add('fade-out');
                    setTimeout(() => {
                        artwork.crossOrigin = "anonymous";
                        artwork.onload = () => {
                            this.dominantColor = this.getAverageColor(artwork);
                            artwork.classList.remove('fade-out');
                        };
                        artwork.src = newSrc;
                    }, 500);
                }
            }
        } catch (err) {
            console.error('Error updating track info:', err);
        }
    }

    setupAndResizeSpectralizer(canvas, ctx2d) {
        const dpr = window.devicePixelRatio || 1;
        const rect = canvas.getBoundingClientRect();

        if (rect.width === this.lastCanvasWidth) return;
        this.lastCanvasWidth = rect.width;

        canvas.width = rect.width * dpr;
        canvas.height = rect.height * dpr;
        ctx2d.scale(dpr, dpr);
        ctx2d.imageSmoothingEnabled = false;

        if (rect.width > 0 && this.analyser) {
            const maxBars = Math.floor(rect.width / (this.MIN_BAR_WIDTH + this.BAR_SPACING));

            const optimalBinCount = Math.pow(2, Math.floor(Math.log2(maxBars)));
            const finalBinCount = Math.max(32, optimalBinCount);

            this.analyser.fftSize = finalBinCount * 2;
            this.dataArray = new Uint8Array(this.analyser.frequencyBinCount);
        }
    }

    async startSpectralizer() {
        const canvas = this.shadowRoot.querySelector('#spectrum-canvas');
        const ctx2d = canvas.getContext('2d');

        try {
            const devices = await navigator.mediaDevices.enumerateDevices();
            const desiredDeviceName = CONFIG?.spectralizer?.audioDeviceName || '';
            const audioDevice = desiredDeviceName ? devices.find(d => d.kind === 'audioinput' && d.label.toLowerCase().includes(desiredDeviceName.toLowerCase())) : null;

            if (desiredDeviceName && !audioDevice) console.warn(`Audio device "${desiredDeviceName}" not found. Using default.`);

            const constraints = audioDevice
                ? { audio: { deviceId: { exact: audioDevice.deviceId }, channelCount: 2, echoCancellation: false, noiseSuppression: false, autoGainControl: false } }
                : { audio: { channelCount: 2, echoCancellation: false, noiseSuppression: false, autoGainControl: false } };

            this.mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
            this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            this.analyser = this.audioCtx.createAnalyser();
            this.analyser.smoothingTimeConstant = 0.85;

            this.source = this.audioCtx.createMediaStreamSource(this.mediaStream);
            this.source.connect(this.analyser);

            this.resizeObserver = new ResizeObserver(() => {
                this.setupAndResizeSpectralizer(canvas, ctx2d);
            });
            this.resizeObserver.observe(canvas);

            const draw = () => {
                if (!this.analyser || !this.dataArray) {
                    requestAnimationFrame(draw);
                    return;
                }

                this.analyser.getByteFrequencyData(this.dataArray);
                const rect = canvas.getBoundingClientRect();
                ctx2d.clearRect(0, 0, rect.width, rect.height);

                const bins = this.analyser.frequencyBinCount;
                const barWidth = rect.width / bins;

                for (let i = 0; i < bins; i++) {
                    const magnitude = (this.dataArray[i] / 255) * rect.height;

                    ctx2d.fillStyle = this.dominantColor;
                    const x = i * barWidth;

                    ctx2d.fillRect(x, rect.height - magnitude, barWidth - this.BAR_SPACING, magnitude);
                }
                requestAnimationFrame(draw);
            };
            draw();

        } catch (error) {
            console.error('Error setting up audio analysis:', error);
        }
    }

    async init() {
        if (!CONFIG?.spotify?.refresh_token) {
            this.shadowRoot.innerHTML = `
                <div class="auth-message">
                    <p>Spotify authentication required. Please <a href="get_spotify_token.html" target="_blank">click here</a> to connect your account.</p>
                </div>
            `;
            return;
        }

        try {
            const expiresIn = await this.refreshAccessToken();
            setInterval(() => this.refreshAccessToken(), (expiresIn - 60) * 1000);
            setInterval(() => this.updateNowPlaying(), 1000);
            await this.updateNowPlaying();
            await this.startSpectralizer();
        } catch (err) {
            console.error('Error initializing:', err);
            const content = this.shadowRoot.querySelector('.currently-playing-content');
            if (content) {
                content.innerHTML = `<p style="color: red; padding: 10px;">Error initializing component. See console for details.</p>`;
            }
        }
    }
}

customElements.define('currently-playing', CurrentlyPlaying);