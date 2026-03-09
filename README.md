# Phipseyy Twitch Overlay Web

This repository contains the stream overlay files for my Twitch overlay. 
I was bored and wanted to learn how to make a web-based overlay, so I built this project.
It includes a Spotify currently playing widget, a spectralizer that reacts to audio, and a Twitch chat widget. The overlay is customizable via a JavaScript config file.

## Quick setup

1. Clone the repo:
    - git clone <repo-url>
2. Place the repository folder somewhere accessible on your machine or on a web server.

3. Open OBS:
    - Add a new Browser Source.
    - Point the URL to the `.html` file you want to use (files are in `src/`).
    - Set width/height to match your canvas (e.g., 1920x1080 (Full HD) or 2560x1440 (2K)) and enable "Refresh browser when scene becomes active" if desired.

## Configuration

This overlay reads a JavaScript config file. The repository includes a template at `src/js/config_example.js` — copy or rename that file to `src/js/config.js` and then edit the values.

- Path to create/edit: `src/js/config.js`
- Template (already provided): `src/js/config_example.js`

Example config:

```javascript
const CONFIG = {
    spotify: {
        client_id: "",
        client_secret: "",
        refresh_token: "",
        redirect_uri: "http://127.0.0.1:3000/src/get-spotify-token.html",
    },
    spectralizer: {
        audioDeviceName: "Voicemeeter Out B2",
        barWidth: 6,
        barGap: 2
    },
    chat: {
        url: ""
    },
    videoBackground: {
        src: ""
    },
    theme: {
        file: "default-theme.css"
    }
};
```

- Do NOT share any secrets (client_secret, access_token, refresh_token) with ANYONE.

## Adding a Spotify token

The overlay contains a Currently Playing Widget. For that you need the `client_id`, `client_secret`, and `refresh_token` for your Spotify application. The overlay includes an in-app guide, but here are the manual steps:

1. Create a Spotify Developer App:
    - Go to https://developer.spotify.com/dashboard and log in.
    - Create a new app and copy the Client ID and Client Secret.
2. Configure Redirect URI:
    - In the app settings add a Redirect URI that matches the `redirect_uri` value in your `src/js/config.js`, for example:
      `http://127.0.0.1:3000/src/get_spotify_token.html`
3. Authorize your account:
    - Construct the authorization URL using your Client ID, the scopes the overlay requires (e.g., `user-read-currently-playing`), and the redirect URI.
    - Visit the URL, allow access, and you will be redirected to the callback with a code.
4. Exchange code for tokens:
    - Use the code to request an access token and refresh token from Spotify's Accounts service.
    - Store `refresh_token` in `src/js/config.js` under the `spotify` section.
5. Tokens and refresh:
    - Access tokens expire; the overlay includes a refresh flow. Ensure your config has the refresh token and client secret so it can request new access tokens when needed.

If you prefer, run the overlay locally and follow the overlay’s built-in Spotify setup prompts — it will walk through authorizing and populating tokens.

## Usage notes

- Test the overlay in a browser first to confirm visuals and behavior.
- Adjust OBS Browser Source settings (width, height, frame rate) to match your stream.
- If the Spotify widget doesn't load, check `src/js/config.js` values and the browser console for CORS or token errors.
- Do not expose API secrets publicly.
