# AI Resume Shortlisting System 🚀

An AI-powered recruitment tool designed to automate the initial screening of resumes. It leverages Semantic Analysis and Machine Learning to rank candidates based on their relevance to a specific job description.

## 🌟 Key Features

- **Multi-Format Support**: Seamlessly extracts text from **PDF** and **DOCX** files.
- **AI Ranking Engine**: Uses **BERT (Sentence-Transformers)** for semantic similarity and **TF-IDF** for keyword matching.
- **Skill Extraction**: Automatically identifies and matches technical skills from resumes against the job description.
- **Premium UI**: Modern, glassmorphic dashboard for recruiters to upload resumes and view ranked results.
- **Report Generation**: Automatically generates detailed PDF reports summarizing the analysis of all candidates.
- **Firestore Integration**: Persistently stores analysis history and candidate scores for future reference.

## 🛠️ Tech Stack

### Backend
- **Framework**: Flask (Python)
- **Natural Language Processing**: 
  - `sentence-transformers` (BERT) for semantic analysis.
  - `scikit-learn` for TF-IDF vectorization.
  - `nltk` for text preprocessing.
- **File Processing**: `pdfplumber`, `docx2txt`.
- **Reporting**: `reportlab`.

### Frontend
- **Structure/Logic**: Vanilla HTML5, CSS3, and JavaScript.
- **Styling**: Modern, responsive design with glassmorphism and smooth animations.

### Database
- **Provider**: Firebase Firestore (NoSQL).

## 🚀 Getting Started

### Prerequisites
- Python 3.8+
- [Firebase account](https://firebase.google.com/) and a `serviceAccountKey.json` file.

### Installation

1. **Clone the repository**:
   ```bash
   git clone <repository-url>
   cd AI-Resume-Shortlisting-System
   ```

2. **Setup Backend**:
   - Create a virtual environment:
     ```bash
     python -m venv venv
     source venv/bin/activate  # On Windows: venv\Scripts\activate
     ```
   - Install dependencies:
     ```bash
     pip install -r requirements.txt
     ```
   - Place your `serviceAccountKey.json` in the `backend/` directory.

3. **Run the Application**:
   ```bash
   python backend/app.py
   ```
   The application will be available at `http://localhost:3000`.

## 📁 Project Structure

```text
AI-Resume-Shortlisting-System/
├── backend/
│   ├── app.py           # Main Flask server
│   ├── nlp_engine.py    # Logic for BERT and TF-IDF analysis
│   ├── report_gen.py    # PDF report generation logic
│   └── uploads/         # Temporary storage for uploaded resumes
├── frontend/
│   ├── index.html       # Single-page interface
│   ├── style.css        # Premium UI styling
│   └── script.js        # Frontend logic and API integration
├── reports/             # Generated PDF reports
└── requirements.txt     # Backend dependencies
```

## 📊 How it Works

1. **Upload**: Recruiter paste the Job Description (JD) and uploads multiple resumes.
2. **Analysis**:
   - **Semantic Score**: Uses a BERT model to understand the context of the resume and JD.
   - **Keyword Match**: Uses TF-IDF to find specific keyword overlaps.
3. **Shortlisting**: Candidates are ranked by a combined score.
4. **Export**: A comprehensive report is generated for the HR team.

## 📄 License

Distributed under the MIT License. See `LICENSE` for more information.
