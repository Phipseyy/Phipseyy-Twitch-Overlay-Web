class ChatBox extends HTMLElement {
    constructor() {
        super();
        this.attachShadow({ mode: 'open' });
    }

    connectedCallback() {
        this.shadowRoot.innerHTML = `
            <link rel="stylesheet" href="components/chat-box.css">
            <iframe src="${CONFIG.chat.url}"></iframe>
        `;
    }
}
customElements.define('chat-box', ChatBox);