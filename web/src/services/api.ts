import axios from 'axios';

// On crée une instance pour centraliser la configuration
const api = axios.create({
    baseURL: 'http://localhost:3000/api', // L'URL de ton backend Node.js
    headers: {
        'Content-Type': 'application/json'
    }
});

// Intercepteur pour ajouter automatiquement le JWT s'il existe
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

export default api;