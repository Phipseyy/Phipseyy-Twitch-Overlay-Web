class TabBar extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
    }

    connectedCallback() {
        this.shadowRoot.innerHTML = `
            <link rel="stylesheet" href="components/tab-bar.css">

            <div class="tab-bar-content">
                <div class="social-links">
                    <div class="social-link twitch">
                        <span class="social-icon"></span> 
                        <span>/Phipseyy</span>
                    </div>
                    <div class="social-link twitter">
                        <span class="social-icon"></span> 
                        <span>@Phipseyy</span>
                    </div>
                    <div class="social-link discord">
                        <span class="social-icon"></span> 
                        <span>/WMsrREb</span>
                    </div>
                </div>
                <div class="datetime-info">
                    <span id="current-time">00:00:00</span>
                    <span id="current-date">01.01.2000</span>
                </div>
            </div>
        `;
        this.init();
    }

    init() {
        this.updateDateTime();
        setInterval(() => this.updateDateTime(), 1000);
    }

    updateDateTime() {
        const now = new Date();
        const timeElement = this.shadowRoot.querySelector('#current-time');
        const dateElement = this.shadowRoot.querySelector('#current-date');

        const timeString = now.toLocaleTimeString('de-DE', { 
            hour: '2-digit', 
            minute: '2-digit', 
            second: '2-digit' 
        });

        const dateString = now.toLocaleDateString('de-DE', { 
            day: '2-digit', 
            month: '2-digit', 
            year: 'numeric' 
        });

        if (timeElement) timeElement.textContent = timeString;
        if (dateElement) dateElement.textContent = dateString;
    }
}

customElements.define('tab-bar', TabBar);