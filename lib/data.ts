import { Resource, Project } from './types';

export const defaultResources: Resource[] = [
  // Direction
  { id: 1, name: 'Direction générale', function: 'DIR', headcount: 2, percentAvailable: 20, hourlyRate: 125, department: 'Direction' },
  { id: 2, name: 'Gestionnaires', function: 'MGT', headcount: 5, percentAvailable: 25, hourlyRate: 85, department: 'Direction' },
  // Ventes
  { id: 3, name: 'Ventes - Camions neufs', function: 'VN', headcount: 6, percentAvailable: 15, hourlyRate: 65, department: 'Ventes' },
  { id: 4, name: 'Ventes - Camions usagés', function: 'VU', headcount: 4, percentAvailable: 15, hourlyRate: 60, department: 'Ventes' },
  { id: 5, name: 'Service à la clientèle', function: 'SAC', headcount: 3, percentAvailable: 20, hourlyRate: 45, department: 'Ventes' },
  // Service
  { id: 6, name: 'Mécaniciens', function: 'MEC', headcount: 12, percentAvailable: 10, hourlyRate: 55, department: 'Service' },
  { id: 7, name: 'Conseillers techniques', function: 'CT', headcount: 4, percentAvailable: 20, hourlyRate: 50, department: 'Service' },
  // Pièces
  { id: 8, name: 'Pièces & Inventaire', function: 'PIE', headcount: 5, percentAvailable: 15, hourlyRate: 45, department: 'Pièces' },
  // Admin
  { id: 9, name: 'Finance & Comptabilité', function: 'FIN', headcount: 3, percentAvailable: 30, hourlyRate: 65, department: 'Admin' },
  { id: 10, name: 'TI / Informatique', function: 'TI', headcount: 2, percentAvailable: 40, hourlyRate: 75, department: 'Admin' },
  { id: 11, name: 'RH & Administration', function: 'RH', headcount: 2, percentAvailable: 25, hourlyRate: 55, department: 'Admin' },
  { id: 12, name: 'Marketing', function: 'MKT', headcount: 1, percentAvailable: 50, hourlyRate: 60, department: 'Admin' },
];

export const defaultProjects: Project[] = [
  { 
    id: 1, 
    name: 'Implantation CRM (Salesforce/HubSpot)', 
    priority: 1, 
    status: 'Active', 
    startMonth: 0, 
    duration: 6,
    category: 'Transformation digitale',
    rockType: 'Company',
    description: 'Centraliser la gestion des clients et opportunités de vente',
    resources: { DIR: 20, MGT: 60, VN: 80, VU: 60, SAC: 100, MEC: 0, CT: 20, PIE: 20, FIN: 40, TI: 200, RH: 20, MKT: 40 }
  },
  { 
    id: 2, 
    name: 'Programme de formation - Excellence Service', 
    priority: 2, 
    status: 'Active', 
    startMonth: 1, 
    duration: 4,
    category: 'Ressources humaines',
    rockType: 'Company',
    description: 'Former les équipes aux meilleures pratiques',
    resources: { DIR: 10, MGT: 80, VN: 40, VU: 30, SAC: 60, MEC: 120, CT: 80, PIE: 40, FIN: 10, TI: 20, RH: 160, MKT: 0 }
  },
  { 
    id: 3, 
    name: 'Optimisation processus Service (Lean)', 
    priority: 3, 
    status: 'Active', 
    startMonth: 0, 
    duration: 5,
    category: 'Excellence opérationnelle',
    rockType: 'Dept',
    description: 'Réduire les temps d\'attente et améliorer la productivité',
    resources: { DIR: 10, MGT: 100, VN: 0, VU: 0, SAC: 20, MEC: 200, CT: 120, PIE: 80, FIN: 20, TI: 40, RH: 20, MKT: 0 }
  },
  { 
    id: 4, 
    name: 'Portail client en ligne', 
    priority: 4, 
    status: 'Planned', 
    startMonth: 3, 
    duration: 5,
    category: 'Transformation digitale',
    rockType: 'Company',
    description: 'Permettre aux clients de voir historique, prendre RDV',
    resources: { DIR: 10, MGT: 40, VN: 20, VU: 10, SAC: 80, MEC: 0, CT: 40, PIE: 60, FIN: 20, TI: 240, RH: 0, MKT: 60 }
  },
  { 
    id: 5, 
    name: 'Système de gestion d\'inventaire pièces', 
    priority: 5, 
    status: 'Planned', 
    startMonth: 4, 
    duration: 4,
    category: 'Excellence opérationnelle',
    rockType: 'Dept',
    description: 'Optimiser les stocks, réduire les ruptures',
    resources: { DIR: 5, MGT: 30, VN: 0, VU: 0, SAC: 10, MEC: 20, CT: 20, PIE: 200, FIN: 60, TI: 120, RH: 0, MKT: 0 }
  },
  { 
    id: 6, 
    name: 'Expansion capacité service (+2 baies)', 
    priority: 6, 
    status: 'Planned', 
    startMonth: 6, 
    duration: 6,
    category: 'Croissance',
    rockType: 'Company',
    description: 'Augmenter la capacité pour répondre à la demande',
    resources: { DIR: 30, MGT: 80, VN: 0, VU: 0, SAC: 10, MEC: 60, CT: 40, PIE: 30, FIN: 80, TI: 20, RH: 40, MKT: 20 }
  },
  { 
    id: 7, 
    name: 'Programme fidélité clients flottes', 
    priority: 7, 
    status: 'Proposed', 
    startMonth: 5, 
    duration: 3,
    category: 'Ventes & Marketing',
    rockType: 'Dept',
    description: 'Retenir et développer les comptes flottes',
    resources: { DIR: 5, MGT: 20, VN: 60, VU: 20, SAC: 40, MEC: 0, CT: 10, PIE: 10, FIN: 30, TI: 20, RH: 0, MKT: 80 }
  },
  { 
    id: 8, 
    name: 'Préparation véhicules électriques', 
    priority: 8, 
    status: 'Proposed', 
    startMonth: 7, 
    duration: 5,
    category: 'Innovation',
    rockType: 'Company',
    description: 'Former et équiper pour les camions électriques',
    resources: { DIR: 20, MGT: 40, VN: 30, VU: 20, SAC: 20, MEC: 160, CT: 80, PIE: 60, FIN: 40, TI: 40, RH: 60, MKT: 30 }
  },
  { 
    id: 9, 
    name: 'Application mobile techniciens', 
    priority: 9, 
    status: 'Proposed', 
    startMonth: 8, 
    duration: 4,
    category: 'Transformation digitale',
    rockType: 'Dept',
    description: 'Bons de travail digitaux, historique temps réel',
    resources: { DIR: 5, MGT: 20, VN: 0, VU: 0, SAC: 10, MEC: 40, CT: 60, PIE: 20, FIN: 10, TI: 200, RH: 10, MKT: 0 }
  },
  { 
    id: 10, 
    name: 'Tableau de bord KPI Direction', 
    priority: 10, 
    status: 'Proposed', 
    startMonth: 6, 
    duration: 3,
    category: 'Excellence opérationnelle',
    rockType: 'Company',
    description: 'Dashboards temps réel (Metronomics)',
    resources: { DIR: 30, MGT: 60, VN: 10, VU: 10, SAC: 10, MEC: 0, CT: 10, PIE: 10, FIN: 60, TI: 120, RH: 10, MKT: 10 }
  },
];

export const months = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'];

export const categories = [
  'Transformation digitale',
  'Excellence opérationnelle', 
  'Croissance',
  'Ressources humaines',
  'Ventes & Marketing',
  'Innovation'
];

export const createEmptyScenario = (clientName: string = 'Nouveau client'): { resources: Resource[], projects: Project[] } => ({
  resources: [
    { id: 1, name: 'Direction', function: 'DIR', headcount: 1, percentAvailable: 20, hourlyRate: 100, department: 'Direction' },
    { id: 2, name: 'Opérations', function: 'OPS', headcount: 5, percentAvailable: 15, hourlyRate: 50, department: 'Opérations' },
    { id: 3, name: 'Administration', function: 'ADM', headcount: 2, percentAvailable: 30, hourlyRate: 45, department: 'Admin' },
  ],
  projects: []
});
