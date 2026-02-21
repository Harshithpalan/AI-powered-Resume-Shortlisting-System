import os
import re
import pdfplumber
import docx2txt
import nltk
from nltk.corpus import stopwords
from nltk.stem import WordNetLemmatizer
from sklearn.feature_extraction.text import TfidfVectorizer
from sentence_transformers import SentenceTransformer, util
import torch

# Initialize NLTK components
try:
    nltk.data.find('corpora/stopwords')
    nltk.data.find('corpora/wordnet')
except LookupError:
    nltk.download('stopwords')
    nltk.download('wordnet')
    nltk.download('omw-1.4')

stop_words = set(stopwords.words('english'))
lemmatizer = WordNetLemmatizer()

# Load Sentence Transformer model
# Note: sentence-transformers might have its own pydantic dependencies, 
# but spacy was the one specifically crashing in the traceback.
model = SentenceTransformer('all-MiniLM-L6-v2')

# Predefined skills list
TECHNICAL_SKILLS = [
    "Python", "Machine Learning", "ML", "Deep Learning", "SQL", "MySQL", "PostgreSQL",
    "React", "Angular", "Vue", "JavaScript", "JS", "TypeScript", "TS", "HTML", "CSS",
    "Docker", "Kubernetes", "AWS", "Azure", "GCP", "Flask", "Django", "FastAPI",
    "Node.js", "Express", "Java", "Spring Boot", "C++", "C#", "PHP", "Go", "Rust",
    "TensorFlow", "PyTorch", "Scikit-Learn", "Keras", "Pandas", "NumPy", "Matplotlib"
]

def extract_text(file_path):
    """Extract text from PDF or DOCX file."""
    text = ""
    extension = os.path.splitext(file_path)[1].lower()
    
    if extension == '.pdf':
        try:
            with pdfplumber.open(file_path) as pdf:
                for page in pdf.pages:
                    content = page.extract_text()
                    if content:
                        text += content + "\n"
        except Exception as e:
            print(f"Error extracting PDF: {e}")
            
    elif extension == '.docx':
        try:
            text = docx2txt.process(file_path)
        except Exception as e:
            print(f"Error extracting DOCX: {e}")
            
    return text

def preprocess_text(text):
    """Clean and lemmatize text using NLTK."""
    # Lowercase and remove punctuation/digits
    text = text.lower()
    text = re.sub(r'[^a-zA-Z\s]', '', text)
    
    # Tokenize and process
    tokens = text.split()
    
    # Lemmatization and stopword removal
    clean_tokens = [
        lemmatizer.lemmatize(token) 
        for token in tokens 
        if token not in stop_words
    ]
    
    return " ".join(clean_tokens)

def extract_skills(text):
    """Identify skills from text based on a predefined list."""
    found_skills = set()
    text_lower = text.lower()
    for skill in TECHNICAL_SKILLS:
        # Simple word match (case insensitive)
        pattern = r'\b' + re.escape(skill.lower()) + r'\b'
        if re.search(pattern, text_lower):
            found_skills.add(skill)
    return list(found_skills)

def analyze_similarity(job_desc, resumes):
    """
    Compare resumes against job description using TF-IDF and S-BERT.
    'resumes' is a list of dictionaries with 'name' and 'text'.
    """
    results = []
    
    # Preprocess JD
    cleaned_jd = preprocess_text(job_desc)
    jd_skills = extract_skills(job_desc)
    
    # Prepare texts for TF-IDF
    all_texts = [cleaned_jd] + [preprocess_text(r['text']) for r in resumes]
    
    # TF-IDF Calculation
    vectorizer = TfidfVectorizer()
    tfidf_matrix = vectorizer.fit_transform(all_texts)
    tfidf_similarities = (tfidf_matrix[0:1] * tfidf_matrix[1:].T).toarray()[0]
    
    # BERT Calculation
    jd_embedding = model.encode(job_desc, convert_to_tensor=True)
    resume_texts = [r['text'] for r in resumes]
    resume_embeddings = model.encode(resume_texts, convert_to_tensor=True)
    bert_similarities = util.cos_sim(jd_embedding, resume_embeddings)[0]
    
    for i, resume in enumerate(resumes):
        resume_text = resume['text']
        resume_skills = extract_skills(resume_text)
        
        # Calculate skill matches
        matched_skills = [s for s in jd_skills if s in resume_skills]
        missing_skills = [s for s in jd_skills if s not in resume_skills]
        
        results.append({
            "name": resume['name'],
            "tfidf_score": round(float(tfidf_similarities[i]) * 100, 2),
            "bert_score": round(float(bert_similarities[i]) * 100, 2),
            "matched_skills": matched_skills,
            "missing_skills": missing_skills,
            "all_skills": resume_skills
        })
    
    # Sort by BERT score by default
    results.sort(key=lambda x: x['bert_score'], reverse=True)
    return results
