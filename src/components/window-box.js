class WindowBox extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
    }

    connectedCallback() {
        const title = this.getAttribute('title') || 'Window';

        this.shadowRoot.innerHTML = `
            <link rel="stylesheet" href="components/window-box.css">

            <div class="window-header">
                <span class="title">${title}</span>
                <div class="window-controls">
                    <div class="control"></div>
                    <div class="control"></div>
                    <div class="control"></div>
                </div>
            </div>
            <div class="window-content">
                <slot></slot>
            </div>
        `;
    }
}

customElements.define('window-box', WindowBox);