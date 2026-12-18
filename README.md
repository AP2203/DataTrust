 <div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:00C9A7,100:0077B6&height=220&section=header&text=DataTrust&fontSize=75&fontColor=ffffff&animation=fadeIn&fontAlignY=35&desc=Intelligent%20Data%20Quality%20Platform&descAlignY=55&descSize=20" width="100%" />

<img src="https://readme-typing-svg.demolab.com?font=Fira+Code&weight=700&size=24&duration=2500&pause=900&color=00C9A7&center=true&vCenter=true&width=750&lines=Welcome+to+DataTrust+%F0%9F%9A%80;Trust+Your+Data.;Analyze+Your+Data.;Clean+Your+Data.;Make+Your+Data+Reliable." alt="DataTrust typing animation" />

### 🚀 Intelligent Data Quality & Management Platform

<p>
<a href="https://datatrust-frontend-j1xj.onrender.com/">
<img src="https://img.shields.io/badge/🌐_LIVE_DEMO-Visit_DataTrust-00C9A7?style=for-the-badge" alt="Live Demo"/>
</a>
<a href="https://github.com/AP2203/DataTrust">
<img src="https://img.shields.io/badge/GITHUB-Repository-181717?style=for-the-badge&logo=github&logoColor=white" alt="GitHub Repository"/>
</a>
</p>

<img src="https://img.shields.io/badge/Frontend-Next.js-black?style=flat-square&logo=next.js" alt="Next.js"/>
<img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react" alt="React"/>
<img src="https://img.shields.io/badge/Backend-FastAPI-009688?style=flat-square&logo=fastapi" alt="FastAPI"/>
<img src="https://img.shields.io/badge/Database-Supabase-3ECF8E?style=flat-square&logo=supabase" alt="Supabase"/>
<img src="https://img.shields.io/badge/Storage-Cloudinary-3448C5?style=flat-square&logo=cloudinary" alt="Cloudinary"/>
<img src="https://img.shields.io/badge/Hosting-Render-46E3B7?style=flat-square&logo=render" alt="Render"/>

</div>

---

## 🌟 About DataTrust

**DataTrust** is an intelligent web-based platform designed to simplify dataset management and improve data quality.

It helps users upload, analyze, clean, and monitor datasets through an easy-to-use interface.

Our mission:

> 💡 Transform raw data into clean, reliable, and meaningful data.

---

## ✨ Key Features

<table>
<tr>
<td width="50%">

### 🔐 Authentication
- User registration
- User login
- JWT-based authentication
- Protected user resources

</td>
<td width="50%">

### 📂 Dataset Management
- CSV file upload
- JSON file upload
- Excel file upload
- Dataset management

</td>
</tr>
<tr>
<td width="50%">

### 🧹 Data Cleaning
- Identify data quality issues
- Preview cleaning operations
- Approve cleaning previews
- Manage cleaning results

</td>
<td width="50%">

### 📊 Data Monitoring
- Dataset analysis
- Data drift monitoring
- Data quality insights
- Dataset management

</td>
</tr>
<tr>
<td width="50%">

### ☁️ Cloud Infrastructure
- Supabase PostgreSQL
- Cloudinary file storage
- Render deployment

</td>
<td width="50%">

### 🛠️ Data Processing
- Dataset validation
- File processing
- Data operations
- Download processed files

</td>
</tr>
</table>

---

## 🛠️ Technology Stack

<div align="center">

### 🎨 Frontend

<img src="https://skillicons.dev/icons?i=nextjs,react,ts,tailwind" alt="Frontend technologies"/>

### ⚙️ Backend

<img src="https://skillicons.dev/icons?i=python,fastapi" alt="Backend technologies"/>

### 🗄️ Database & Storage

<img src="https://skillicons.dev/icons?i=postgres,supabase" alt="Database technologies"/>

<img src="https://img.shields.io/badge/Cloudinary-Cloud_File_Storage-3448C5?style=for-the-badge&logo=cloudinary&logoColor=white" alt="Cloudinary"/>

### 🚀 Deployment & Development

<img src="https://skillicons.dev/icons?i=git,github,linux,vscode" alt="Development tools"/>

<img src="https://img.shields.io/badge/Render-Cloud_Deployment-46E3B7?style=for-the-badge&logo=render&logoColor=black" alt="Render"/>

</div>

---

## 🗄️ Database & Cloud Infrastructure

### 1. Supabase – PostgreSQL Database

<div align="center">

<a href="https://supabase.com/">
<img src="https://img.shields.io/badge/Powered%20by-Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white" alt="Supabase"/>
</a>

</div>

DataTrust uses **Supabase PostgreSQL** as its relational database.

| Component | Technology | Purpose |
|---|---|---|
| Database | Supabase PostgreSQL | Application data storage |
| ORM | SQLAlchemy | Database operations |
| Database Driver | Psycopg2 | PostgreSQL connectivity |
| Authentication | FastAPI + JWT | User authentication |
| File Storage | Cloudinary | Dataset file storage |

### 2. Cloudinary – Cloud File Storage

<div align="center">
<img src="https://img.shields.io/badge/Cloudinary-Cloud%20Storage-3448C5?style=for-the-badge&logo=cloudinary&logoColor=white" alt="Cloudinary"/>
</div>

Cloudinary is used for cloud-based dataset file storage.

- Upload dataset files.
- Store file references.
- Retrieve stored files.
- Delete stored files when required.

### 3. Render – Application Hosting

<div align="center">
<img src="https://img.shields.io/badge/Deployed%20on-Render-46E3B7?style=for-the-badge&logo=render&logoColor=black" alt="Render"/>
</div>

Render hosts the DataTrust frontend and backend applications.

---

## 🏗️ System Architecture

```mermaid
flowchart TD
    A["👤 User"] --> B["Next.js Frontend"]
    B -->|"REST API"| C["FastAPI Backend"]

    C --> D["JWT Authentication"]
    C --> E["Dataset Processing"]
    C --> F["Data Cleaning"]
    C --> G["Data Drift"]

    D --> H[("Supabase PostgreSQL")]
    E --> H
    F --> H
    G --> H

    E --> I["Cloudinary Storage"]
    F --> I

    C -->|"API Response"| B
    B --> A
```

### 🔄 How DataTrust Works

1. User opens the DataTrust application.
2. User registers or logs in.
3. Frontend communicates with the FastAPI backend.
4. Backend validates the authentication token.
5. Dataset files are uploaded and processed.
6. Application data is stored in Supabase PostgreSQL.
7. Uploaded dataset files are stored using Cloudinary.
8. User accesses dataset management and analysis features.

---

## 📁 Project Structure

```text
DataTrust/
│
├── backend/
│   ├── app/
│   │   ├── api/
│   │   ├── core/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── services/
│   │   └── main.py
│   │
│   ├── tests/
│   ├── requirements.txt
│   └── .env
│
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   ├── components/
│   │   └── ...
│   │
│   ├── public/
│   ├── package.json
│   └── .env.local
│
├── .gitignore
└── README.md
```

---

## ⚙️ Installation & Setup

### 1️⃣ Clone Repository

```bash
git clone https://github.com/AP2203/DataTrust.git

cd DataTrust
```

### 2️⃣ Frontend Setup

```bash
cd frontend

npm install
```

Create a `.env.local` file:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

Start the frontend:

```bash
npm run dev
```

Frontend URL:

`http://localhost:3000`

### 3️⃣ Backend Setup

Open another terminal:

```bash
cd backend

python -m venv venv

source venv/bin/activate

pip install -r requirements.txt
```

Configure the required backend environment variables:

- `DATABASE_URL`
- `SECRET_KEY`
- `ALGORITHM`
- `ACCESS_TOKEN_EXPIRE_MINUTES`
- `STORAGE_PROVIDER`
- Cloudinary configuration
- `CORS_ORIGINS`

Use your own Supabase PostgreSQL connection details and Cloudinary credentials. Never commit secrets to GitHub.

Start the backend:

```bash
uvicorn app.main:app --reload
```

Backend URL:

`http://localhost:8000`

API documentation:

`http://localhost:8000/docs`

---

## 🌐 Live Application

<div align="center">

### 🚀 Experience DataTrust

<a href="https://datatrust-frontend-j1xj.onrender.com/">
<img src="https://img.shields.io/badge/OPEN_DATATRUST-Visit_Live_Application-00C9A7?style=for-the-badge&logo=render&logoColor=white" alt="Open DataTrust"/>
</a>

</div>

### Deployment Overview

| Service | Platform |
|---|---|
| Frontend | Render |
| Backend | Render |
| Database | Supabase PostgreSQL |
| File Storage | Cloudinary |

---

## 🧪 Testing

DataTrust includes backend automated tests for authentication, storage, upload validation and other application functionality.

Run the backend tests:

```bash
cd backend

python -m pytest -v
```

---

## 🎯 Project Goals

- Simplify dataset management.
- Improve data quality.
- Make data cleaning easier.
- Help identify dataset changes.
- Provide reliable data processing.
- Make data operations accessible through a web platform.

---

## 👨‍💻 Developer

<div align="center">

<img src="https://readme-typing-svg.demolab.com?font=Fira+Code&weight=600&size=25&pause=1000&color=00C9A7&center=true&vCenter=true&width=550&lines=Developed+by+Ansh+Patel;Building+with+Passion+%F0%9F%9A%80" alt="Developer animation"/>

### Ansh Patel

**B.Tech Student | Developer | Tech Enthusiast**

<a href="https://github.com/AP2203">
<img src="https://img.shields.io/badge/GitHub-AP2203-181717?style=for-the-badge&logo=github&logoColor=white" alt="GitHub profile"/>
</a>

<a href="https://github.com/AP2203/DataTrust">
<img src="https://img.shields.io/badge/Project-DataTrust-00C9A7?style=for-the-badge&logo=github&logoColor=white" alt="DataTrust repository"/>
</a>

</div>

---

## ⭐ Support DataTrust

<div align="center">

If you like this project, please consider giving the repository a ⭐ on GitHub!

<img src="https://readme-typing-svg.demolab.com?font=Fira+Code&weight=600&size=18&pause=1000&color=00C9A7&center=true&vCenter=true&width=550&lines=Thank+you+for+visiting+DataTrust!;Trust+Your+Data.;Build+with+Confidence." alt="Thank you animation"/>

<a href="https://github.com/AP2203/DataTrust">
<img src="https://img.shields.io/badge/⭐_STAR_THIS_REPOSITORY-181717?style=for-the-badge&logo=github" alt="Star repository"/>
</a>

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:0077B6,100:00C9A7&height=120&section=footer" width="100%" />

</div>
