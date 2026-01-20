# 📊 Capacity Planner - PMO Resource Planning Tool

Outil de planification de capacité pour la gestion de portefeuille de projets. Permet d'analyser l'écart entre la capacité des ressources et la demande des projets.

![Capacity Planner](https://img.shields.io/badge/Next.js-14-black?style=flat-square&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue?style=flat-square&logo=typescript)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-38B2AC?style=flat-square&logo=tailwind-css)

## 🚀 Fonctionnalités

### Gestion des ressources
- Définir les équipes par fonction et département
- Configurer le % de temps disponible pour les projets (vs opérations)
- Calcul automatique des heures/semaine et heures/mois
- Coûts par ressource et totaux

### Portefeuille de projets
- Liste priorisée des projets stratégiques
- Allocation des ressources par fonction
- Statuts: Actif, Planifié, Proposé
- Timeline avec dates de début et durée

### Analyse de capacité
- **Dashboard**: Vue d'ensemble capacité vs demande sur 12 mois
- **Graphiques**: Barres et lignes de tendance d'utilisation
- **Écart par fonction**: Identifier les goulots d'étranglement
- **Faisabilité**: Projets réalisables vs à risque

### Recommandations exécutives
- **Option A**: Projets réalisables sans embauche
- **Option B**: Embauches requises pour tout le portefeuille
- Coûts additionnels estimés
- Déficits de ressources par mois

### Import/Export
- Sauvegarder les scénarios en JSON
- Charger des configurations existantes
- Comparer différents what-if scenarios

## 📦 Installation

```bash
# Cloner le repo
git clone https://github.com/YOUR_USERNAME/capacity-planner.git
cd capacity-planner

# Installer les dépendances
npm install

# Lancer en développement
npm run dev
```

Ouvrir [http://localhost:3000](http://localhost:3000)

## 🚀 Déploiement sur Vercel

### Option 1: Via GitHub (Recommandé)

1. **Push sur GitHub**
```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/capacity-planner.git
git push -u origin main
```

2. **Connecter à Vercel**
   - Aller sur [vercel.com](https://vercel.com)
   - Cliquer "New Project"
   - Importer le repo GitHub
   - Cliquer "Deploy"

### Option 2: Via CLI

```bash
# Installer Vercel CLI
npm i -g vercel

# Déployer
vercel
```

## 📁 Structure du projet

```
capacity-planner/
├── app/
│   ├── globals.css      # Styles globaux
│   ├── layout.tsx       # Layout principal
│   └── page.tsx         # Page d'accueil
├── components/
│   └── CapacityPlanner.tsx  # Composant principal
├── lib/
│   ├── types.ts         # Types TypeScript
│   └── data.ts          # Données par défaut (Camions BL)
├── public/
├── package.json
├── tailwind.config.js
└── tsconfig.json
```

## 🎯 Cas d'utilisation: Camions BL

L'application est pré-configurée pour un concessionnaire de camions avec:

### Départements
- **Direction**: Direction générale, Gestionnaires
- **Ventes**: Camions neufs, Camions usagés, Service client
- **Service**: Mécaniciens, Conseillers techniques
- **Pièces**: Inventaire et pièces
- **Admin**: Finance, TI, RH, Marketing

### Projets stratégiques (Scaling Up / Metronomics)
1. Implantation CRM
2. Programme Excellence Service
3. Optimisation processus Lean
4. Portail client en ligne
5. Gestion inventaire pièces
6. Expansion service (+2 baies)
7. Programme fidélité flottes
8. Préparation véhicules électriques
9. App mobile techniciens
10. Tableau de bord KPI

## 🔧 Personnalisation

### Modifier les données par défaut

Éditer `/lib/data.ts` pour changer:
- Les ressources et départements
- Les projets et leurs allocations
- Les catégories de projets

### Ajouter un nouveau client

1. Charger l'application
2. Modifier le nom du client dans le header
3. Ajuster les ressources dans l'onglet "Ressources"
4. Ajouter les projets dans l'onglet "Projets"
5. Sauvegarder en JSON

## 📊 Méthodologie

L'outil s'aligne avec les méthodologies:
- **Scaling Up** (Verne Harnish): Rocks trimestriels
- **Metronomics** (Shannon Susko): Planification stratégique
- **PMI/PMBOK**: Gestion de portefeuille

### Calcul de capacité

```
Capacité mensuelle = Effectif × 40h/sem × 4 sem × % Disponibilité
```

### Analyse de faisabilité

Un projet est "à risque" si pour un mois donné:
```
Demande totale > Capacité disponible
```

## 📝 License

MIT License - Utilisation libre pour projets personnels et commerciaux.

## 🤝 Contribution

Les contributions sont bienvenues! Ouvrir une issue ou PR.

---

Développé avec ❤️ pour la gestion de projets stratégiques.
