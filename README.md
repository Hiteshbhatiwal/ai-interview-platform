# GUIDE.AI 

An AI-powered mock interview platform built as a first-year B.Tech student project to practice full-stack development, 
AI integration, backend systems, and real-world software engineering concepts.

# Project Overview

This project simulates technical interviews using AI-generated questions, speech analysis, gesture analysis, and evaluation systems.

The goal of this project was not just to build a chatbot, but to explore:

* AI-powered interview systems
* Full-stack development
* Backend architecture
* Async processing
* Speech and body analysis
* Distributed systems concepts
* Real-world engineering workflows

This project is still under active development.

---

# Features

## Current Features

* AI-generated interview questions
* Technical interview simulation
* Speech/audio processing
* Gesture analysis support
* AI evaluation pipeline
* Backend APIs using FastAPI
* Frontend interface using Vite
* Database integration
* Async task processing concepts
* Docker-based setup

---

# Tech Stack

## Frontend

* Vite
* JavaScript
* HTML/CSS

## Backend

* FastAPI
* Python
* REST APIs

## AI / ML

* DeepSeek API integration
* TensorFlow Lite
* Speech processing
* Gesture classification

## Database & Infrastructure

* PostgreSQL
* Redis
* Docker
* Celery concepts

---

# Architecture Goals

This project was also created to learn production engineering concepts such as:

* Idempotency
* Retry mechanisms
* Dead Letter Queues (DLQ)
* Backpressure handling
* Circuit breakers
* Async workers
* Observability
* Fault tolerance

As a first-year student, this project helped me explore how real scalable systems are designed.

---

# Folder Structure

```bash
ai-interview-platform/
│
├── backend/          # FastAPI backend services
├── frontend/         # Vite frontend
├── ml/               # Gesture and ML models
├── scripts/          # Utility/training scripts
├── docker/           # Docker setup
├── database/         # Database-related configs
└── .antigravity/     # Engineering notes and architecture ideas
```

---

# Installation

## Clone Repository

```bash
git clone https://github.com/Hiteshbhatiwal/ai-interview-platform.git
cd ai-interview-platform
```

---

# Backend Setup

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload
```

---

# Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

---

# Docker Setup

```bash
docker compose up --build
```

---

# Learning Objectives

This project helped me learn:

* Full-stack development
* API development
* AI integration
* Async processing
* Software architecture basics
* Docker and containers
* Backend scalability concepts
* Real-world engineering workflows

---

# Challenges Faced

Some challenges while building this project:

* Understanding async systems
* Managing AI response pipelines
* Speech processing integration
* Handling backend architecture
* Connecting frontend with backend
* Learning distributed systems concepts
* Debugging Docker environments

---

# Future Improvements

Planned features:

* Real-time voice interviews
* Better evaluation scoring
* Resume-based interview generation
* Analytics dashboard
* User authentication
* Deployment to cloud
* Improved UI/UX
* Real interview feedback system
* Performance monitoring dashboards

---

# Why I Built This

As a first-year B.Tech student, I wanted to build something beyond beginner CRUD projects and explore how modern AI systems 
and scalable backend architectures work.

This project is part of my learning journey in:

* AI Engineering
* Backend Development
* Distributed Systems
* Full-Stack Development
* Production Engineering

# Author

Hitesh Bhatiwal

* GitHub: [https://github.com/Hiteshbhatiwal](https://github.com/Hiteshbhatiwal)
* LinkedIn:www.linkedin.com/in/hiteshbhatiwalcs



# Disclaimer

This is a student learning project built for educational and experimentation purposes.

# Star the Repository

If you found this project interesting, consider giving it a star.
