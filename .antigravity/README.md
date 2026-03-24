# 🚀 Tier-0 Async Processing System

A production-grade distributed backend system designed for **exactly-once processing**, **failure resilience**, and **graceful degradation under load**.

Built with:

* FastAPI
* Celery
* Redis
* PostgreSQL

---

## 🧠 Problem

Most async systems:

* duplicate work under retries
* collapse under load
* lose tasks during failures

This system is designed to:

> **never lose tasks, never double-process, and never collapse**

---

## 🏗️ Architecture

```
Client
   │
   ▼
FastAPI (Ingress)
   │
   ├── Idempotency (SHA-256 + DB UNIQUE)
   ├── Backpressure (Redis queue depth)
   │
   ▼
PostgreSQL (Source of Truth)
   │
   ▼
Redis (Queue)
   │
   ▼
Celery Workers
   │
   ├── Row Locking (FOR UPDATE SKIP LOCKED)
   ├── Circuit Breaker (LLM protection)
   ├── Retry + Backoff + Jitter
   │
   ▼
PostgreSQL (Final State)
```

---

## ⚙️ Key Features

### ✅ Exactly-Once Processing

* PostgreSQL `UNIQUE` constraint prevents duplicate ingestion
* `FOR UPDATE SKIP LOCKED` prevents duplicate execution

---

### ⚡ Backpressure Protection

* Redis queue depth monitoring
* Rejects traffic before DB overload

---

### 🧠 Circuit Breaker

* Stops external API calls during outages
* Prevents worker starvation

---

### 🔁 Dead Letter Queue (DLQ)

* Failed tasks stored in DB
* Replay endpoint for recovery

---

### 📊 Observability (Prometheus)

* P95 / P99 latency tracking
* Queue depth monitoring
* Failure rate metrics

---

### 🛡️ Failure Handling

| Failure         | Behavior                   |
| --------------- | -------------------------- |
| Worker crash    | Task retried (acks_late)   |
| Redis restart   | DB acts as source of truth |
| DB outage       | Safe rollback              |
| Duplicate tasks | Ignored via locks          |
| API outage      | Circuit breaker            |

---

## 🚀 How to Run

### 1. Clone repo

```bash
git clone https://github.com/yourname/tier0-async-system.git
cd tier0-async-system
```

### 2. Setup environment

```bash
cp .env.example .env
```

### 3. Start services

```bash
docker-compose up --build
```

### 4. Test API

```bash
curl -X POST http://localhost:8000/submit \
-H "Content-Type: application/json" \
-d '{"data": {"value": 10}}'
```

---

## 🧪 Load Testing

```bash
python scripts/load_test.py
```

Simulates:

* burst traffic
* duplicate requests
* failure retries

---

## 🛠️ DLQ Replay

```bash
POST /ops/dlq/replay
```

Reprocess failed jobs safely without duplication.

---

## 🧠 Design Philosophy

> PostgreSQL = Source of Truth
> Redis = Best-effort transport

All inconsistencies are reconciled from the database.

---

## 🏆 Why This Is Different

This is not a tutorial project.

It demonstrates:

* real-world failure handling
* distributed system correctness
* production-grade thinking

---

## 📌 Author

Built as a portfolio-grade system to demonstrate **Staff-level backend engineering capability**.
