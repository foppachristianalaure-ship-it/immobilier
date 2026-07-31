export interface Bien {
  id: string;
  nom: string;
  adresse: string;
  loyer: string;
  type: string;
  description: string;
  url_image: string;
  statut: 'Disponible' | 'Loué';
  dateCreation?: string;
  nomProprietaire?: string;
  prenomProprietaire?: string;
  emailProprietaire?: string;
}
