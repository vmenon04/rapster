# Backend

This is the backend service for a music-sharing application. It enables users to upload audio files, extract musical features (like key, scale, BPM) using [Essentia](https://essentia.upf.edu/), and store both the files and metadata securely using **Cloudflare R2** and **Supabase**.

---

## Design Overview

### Features
- **Audio Analysis:** Uses Essentia to extract BPM, key, and scale.
- **Cloud Storage:** Files (audio/images) stored on Cloudflare R2 with signed URL access.
- **Metadata Database:** Supabase stores audio metadata.
- **Signed URLs:** Time-limited access to files via AWS S3-compatible URLs.
- **Dockerized:** Reproducible and portable environment with Docker.
- **FastAPI:** High-performance backend with async I/O.

### Folder Structure

```
backend/
├── app/
│   ├── main.py               # Entry point for FastAPI app
│   ├── crud.py               # Handles DB interactions (Supabase)
│   ├── schemas.py            # Pydantic models for validation
│   ├── routes/               # All API endpoints
│   └── services/             # External integrations (R2, ML)
├── .env                      # Environment variables (not committed)
├── Dockerfile                # Builds the backend image
├── docker-compose.yml        # Orchestrates backend service
├── requirements.txt          # Python dependencies
└── .dockerignore             # Files to exclude from Docker image
```

---

## How to Run Locally

### Prerequisites

- [Docker](https://docs.docker.com/get-docker/)
- [Docker Compose](https://docs.docker.com/compose/)
- (Optional) Python 3.9+ if running outside Docker

---

### 1. Clone the Repository

```bash
git clone https://github.com/vmenon04/music_app.git
cd music_app/backend
```

---

### 2. Set Up Environment Variables

Create a `.env` file in the `backend/` directory:

```bash
cp .env.example .env
```

Fill in with:
- Supabase credentials (URL + anon/public key)
- Cloudflare R2 credentials
- Bucket names and R2 endpoint

**Do not commit this file**

---

### 3. Build & Run with Docker

```bash
docker-compose up --build
```

This will:
- Build the FastAPI backend
- Compile Essentia from source
- Mount your code into the container
- Start the server on `http://localhost:8000`

---

### 4. Test It Out

- API Root: [http://localhost:8000](http://localhost:8000)
- Interactive Docs: [http://localhost:8000/docs](http://localhost:8000/docs)
- Upload Audio: `POST /audio/upload/`
- Analyze Only: `POST /audio/analyze/`
- List Audio: `GET /audio/list-audio/`

---

## Testing

### Setup Test Environment

1. **Install dependencies:**
   ```bash
   pip install -r requirements-test.txt
   ```

2. **Setup test databases:**
   ```bash
   ./setup_test_env.sh
   ```
   This script will:
   - Copy test environment variables to `.env`
   - Create PostgreSQL test database (`test_db`)
   - Create test user with proper permissions
   - Verify Redis is running

3. **Manual setup (if script fails):**
   ```bash
   # Copy test environment
   cp .env.test .env
   
   # Create test database
   createdb test_db
   createuser test_user --pwprompt  # password: test_pass
   psql -d postgres -c "GRANT ALL PRIVILEGES ON DATABASE test_db TO test_user;"
   
   # Start Redis (if not running)
   brew services start redis  # macOS
   ```

### Running Tests

```bash
# Run all tests
pytest

# Run by category
pytest -m unit          # Fast, isolated tests
pytest -m integration   # Component interaction tests  
pytest -m e2e           # End-to-end tests
pytest -m slow          # Tests that take >1s

# Run specific test files
pytest tests/test_auth.py
pytest tests/test_routes.py

# Run with coverage report
pytest --cov=app --cov-report=html
```

### Test Configuration

- **pytest.ini**: Test runner configuration and markers
- **.env.test**: Template environment variables for testing
- **conftest.py**: Shared test fixtures and setup
- Tests require PostgreSQL and Redis running locally

---

## Example `.env`

```env
DATABASE_URL=postgresql://...
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-supabase-key

R2_ACCESS_KEY=your-r2-access-key
R2_SECRET_KEY=your-r2-secret-key
R2_AUDIO_BUCKET=your-audio-bucket-name
R2_IMAGE_BUCKET=your-image-bucket-name
R2_ENDPOINT=https://your-account.r2.cloudflarestorage.com
```

---

## Developer Notes

- File uploads are temporarily saved locally during analysis.
- Audio metadata includes BPM, key, scale, title, artist, and file/image URLs.
- Uses Python’s `uuid` to avoid filename collisions in R2.
- Can be extended with Redis/RQ for background task processing (already in `requirements.txt`).

---

## 📬 Contact

For questions or contributions, reach out to [@vmenon04](https://github.com/vmenon04) or open an issue!

---
