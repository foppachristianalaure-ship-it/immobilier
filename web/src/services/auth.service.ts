import axios from 'axios';
import { AuthResponse } from '../types';

const API_URL = "http://localhost:3000/api/users";

export const login = async (email: string, mot_de_passe: string): Promise<AuthResponse> => {
    const response = await axios.post<AuthResponse>(`${API_URL}/login`, {
        email,
        mot_de_passe
    });
    return response.data;
};  