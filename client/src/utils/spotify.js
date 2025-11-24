import axios from 'axios';

const AUTH_ENDPOINT = "https://accounts.spotify.com/authorize";
const REDIRECT_URI = "http://127.0.0.1:8888";
const CLIENT_ID = "9ae9e75e056e4908968494b689fdc744";
const SCOPES = [
    "streaming",
    "user-read-email",
    "user-read-private",
    "user-read-playback-state",
    "user-modify-playback-state",
];

export const loginUrl = `${AUTH_ENDPOINT}?client_id=${CLIENT_ID}&redirect_uri=${REDIRECT_URI}&scope=${SCOPES.join(
    "%20"
)}&response_type=code&show_dialog=true`;

export const getTokenFromUrl = (code) => {
    return axios.post('http://localhost:3002/login', { code })
        .then(res => res.data)
        .catch(err => {
            console.error(err);
            throw err;
        });
};
