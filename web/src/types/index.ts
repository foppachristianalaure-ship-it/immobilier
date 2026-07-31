export interface User {
    id: number;
    nom: string;
    prenom: string;
    email: string;
    role: 'LOCATAIRE' | 'PROPRIETAIRE' | 'ADMIN';
    statutkyc: string;
    adresse?: string;
}

export interface AuthResponse {
    message: string;
    token: string;
    user: User;
}