import { SpotifyWebApi } from 'https://cdn.jsdelivr.net/npm/spotify-web-api-js';

const spotifyApi = new SpotifyWebApi();

    const clientId = CONFIG.spotify.client_id;
    const clientSecret = CONFIG.spotify.client_secret;
    let refreshToken = CONFIG.spotify.refresh_token;

    async function refreshAccessToken() {
        console.log('Refreshing access token...');
        try {
            const response = await fetch('https://accounts.spotify.com/api/token', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                    'Authorization': 'Basic ' + btoa(clientId + ':' + clientSecret)
                },
                body: new URLSearchParams({
                    grant_type: 'refresh_token',
                    refresh_token: refreshToken
                })
            });

            const data = await response.json();
            console.log('Token response:', data);
            
            if (data.error) {
                console.error('Token error:', data.error);
                throw new Error(data.error);
            }

            console.log('Setting access token...');
            spotifyApi.setAccessToken(data.access_token);
            return data.expires_in;
        } catch (error) {
            console.error('Error in refreshAccessToken:', error);
            throw error;
        }
    }

    async function updateNowPlaying() {
        try {
            const data = await spotifyApi.getMyCurrentPlaybackState();

            if (data && data.item) {
                const artwork = document.getElementById('track-artwork');
                const trackTitle = document.getElementById('track-title');
                const trackArtist = document.getElementById('track-artist');
                const progressBar = document.getElementById('progress-bar');
                const progressFill = document.getElementById('progress-fill');
                const progress = data.progress_ms || 0;
                const duration = data.item.duration_ms || 1;

                progressFill.style.width = `${(progress / duration) * 100}%`;
                trackTitle.textContent = data.item.name;
                trackArtist.textContent = data.item.artists.map(artist => artist.name).join(',) ');
                
                const albumImages = data.item.album.images;
                if (albumImages && albumImages.length > 0) {
                    artwork.src = albumImages[0].url;
                } else {
                    artwork.style.display = 'none';
                }
            }
        } catch (error) {
        
        }
    }

    async function init() {
        try {
            const expiresIn = await refreshAccessToken();
            setInterval(refreshAccessToken, (expiresIn - 60) * 1000);
            setInterval(updateNowPlaying, 1000);
            await updateNowPlaying();
        } catch (error) {
            console.error('Error initializing Spotify API:', error);
        }
    }

    document.addEventListener('DOMContentLoaded', () => {
        init();
    });