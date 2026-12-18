
<div align="center">

<img src="https://readme-typing-svg.demolab.com?font=Fira+Code&weight=700&size=35&duration=3000&pause=1000&color=00C9A7&center=true&vCenter=true&width=800&lines=Welcome+to+DataTrust+%F0%9F%9A%80;Trust+Your+Data.;Clean+Your+Data.;Understand+Your+Data." alt="DataTrust Typing Animation" />

<h3>🚀 Intelligent Data Quality & Management Platform</h3>

<p>
  <a href="https://datatrust-frontend-j1xj.onrender.com/">
    <img src="https://img.shields.io/badge/Live%20Demo-Visit%20DataTrust-00C9A7?style=for-the-badge&logo=render&logoColor=white" />
  </a>
  <a href="https://github.com/AP2203/DataTrust">
    <img src="https://img.shields.io/badge/GitHub-Repository-181717?style=for-the-badge&logo=github" />
  </a>
</p>

<img src="https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=next.js" />
<img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react" />
<img src="https://img.shields.io/badge/Python-FastAPI-009688?style=flat-square&logo=fastapi" />
<img src="https://img.shields.io/badge/PostgreSQL-Database-4169E1?style=flat-square&logo=postgresql" />

</div>

---

## 🌟 About DataTrust

**DataTrust** is a web-based data management platform designed to help users upload, analyze, clean, and monitor datasets.

It provides a simple interface for working with datasets while helping users identify data quality issues and manage data more efficiently.

### ✨ Key Features

| Feature | Description |
|---|---|
| 🔐 Authentication | Secure user registration and login |
| 📂 Dataset Upload | Upload supported CSV, JSON and Excel datasets |
| 🔍 Data Analysis | Inspect datasets and identify data issues |
| 🧹 Data Cleaning | Preview and approve data-cleaning operations |
| 📊 Data Drift | Monitor changes in dataset distributions |
| ☁️ Cloud Storage | Store uploaded files using Cloudinary |
| 🔒 User Security | Protect user-specific datasets and operations |

---

## 🛠️ Tech Stack

<div align="center">

| Frontend | Backend | Database & Storage |
|---|---|---|
| Next.js | Python | PostgreSQL |
| React | FastAPI | Supabase |
| TypeScript | SQLAlchemy | Cloudinary |
| Tailwind CSS | Pydantic | |

</div>

---

## 🏗️ Project Architecture

```text
                 ┌─────────────────────┐
                 │       USER          │
                 └──────────┬──────────┘
                            │
                            ▼
                 ┌─────────────────────┐
                 │   Next.js Frontend  │
                 │   React + TypeScript│
                 └──────────┬──────────┘
                            │ REST API
                            ▼
                 ┌─────────────────────┐
                 │    FastAPI Backend  │
                 │                     │
                 │ Authentication      │
                 │ Dataset Processing │
                 │ Data Cleaning       │
                 │ Data Drift          │
                 └──────┬────────┬─────┘
                        │        │
               ┌────────▼───┐ ┌──▼──────────┐
               │ Supabase   │ │ Cloudinary  │
               │ PostgreSQL│ │ File Storage│
               └────────────┘ └─────────────┘
```

---

## ⚙️ Getting Started

### 1. Clone Repository

```bash
git clone https://github.com/AP2203/DataTrust.git
cd DataTrust
```

### 2. Frontend Setup

```bash
cd frontend
npm install
```

Create a `.env.local` file:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

Run frontend:

```bash
npm run dev
```

### 3. Backend Setup

Open another terminal:

```bash
cd backend

python -m venv venv
source venv/bin/activate

pip install -r requirements.txt
```

Configure your backend `.env` file with the required database, authentication, and storage settings.

Run backend:

```bash
uvicorn app.main:app --reload
```

---

## 🌐 Live Application

<div align="center">

### 🚀 Experience DataTrust

[![Open DataTrust](https://img.shields.io/badge/OPEN%20LIVE%20APPLICATION-00C9A7?style=for-the-badge&logo=render&logoColor=white)](https://datatrust-frontend-j1xj.onrender.com/)

</div>

---

## 🧪 Testing

Backend automated tests:

```bash
cd backend
python -m pytest -v
```

---

## 👨‍💻 Developer

<div align="center">

### Ansh Patel

**Building technology to make data more trustworthy.**

[![GitHub](https://img.shields.io/badge/GitHub-AP2203-181717?style=for-the-badge&logo=github)](https://github.com/AP2203)

</div>

---

<div align="center">

### ⭐ If you like DataTrust, give this repository a star!

<img src="https://capsule-render.vercel.app/api?type=waving&color=00C9A7&height=100&section=footer" width="100%" />

</div>
