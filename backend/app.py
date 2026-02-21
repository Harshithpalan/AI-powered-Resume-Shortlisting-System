import firebase_admin
from firebase_admin import credentials, firestore
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import os
import uuid
import datetime
from werkzeug.utils import secure_filename
from nlp_engine import extract_text, analyze_similarity
from report_gen import generate_resume_report

app = Flask(__name__, static_folder='../frontend', static_url_path='')
CORS(app)

# Initialize Firebase Admin
try:
    cred = credentials.Certificate("backend/serviceAccountKey.json")
    firebase_admin.initialize_app(cred)
    db = firestore.client()
except Exception as e:
    print(f"Firebase Admin initialization failed: {e}")
    db = None

@app.route('/')
def serve_index():
    return send_from_directory(app.static_folder, 'index.html')

UPLOAD_FOLDER = os.path.join(os.getcwd(), 'uploads')
REPORTS_FOLDER = os.path.join(os.getcwd(), 'reports')
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
os.makedirs(REPORTS_FOLDER, exist_ok=True)

app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
app.config['REPORTS_FOLDER'] = REPORTS_FOLDER

@app.route('/api/process-resumes', methods=['POST'])
def process_resumes():
    if 'resumes' not in request.files:
        return jsonify({"error": "No resumes uploaded"}), 400
    
    job_description = request.form.get('job_description', '')
    user_email = request.form.get('user_email', 'unknown') # Optional: capture user who did the analysis
    
    if not job_description:
        return jsonify({"error": "Job description is empty"}), 400
        
    files = request.files.getlist('resumes')
    resumes_data = []
    
    for file in files:
        if file.filename:
            filename = secure_filename(file.filename)
            unique_id = str(uuid.uuid4())[:8]
            save_path = os.path.join(app.config['UPLOAD_FOLDER'], f"{unique_id}_{filename}")
            file.save(save_path)
            
            # Extract text
            text = extract_text(save_path)
            if text.strip():
                resumes_data.append({
                    "name": filename,
                    "text": text,
                    "path": save_path
                })

    if not resumes_data:
        return jsonify({"error": "Could not extract text from any resumes"}), 400

    # Analyze similarity
    results = analyze_similarity(job_description, resumes_data)
    
    # Save to Firestore
    if db:
        try:
            analysis_ref = db.collection("analyses").document()
            analysis_ref.set({
                "timestamp": datetime.datetime.now(),
                "user_email": user_email,
                "job_description_snippet": job_description[:100] + "...",
                "candidate_count": len(results)
            })
            
            for res in results:
                db.collection("candidates").add({
                    "analysis_id": analysis_ref.id,
                    "name": res['name'],
                    "bert_score": res['bert_score'],
                    "tfidf_score": res['tfidf_score'],
                    "matched_skills": res['matched_skills'],
                    "timestamp": datetime.datetime.now()
                })
        except Exception as e:
            print(f"Error saving to Firestore: {e}")

    # Generate report
    report_filename = f"report_{uuid.uuid4().hex[:8]}.pdf"
    report_path = os.path.join(app.config['REPORTS_FOLDER'], report_filename)
    generate_resume_report(results, report_path)
    
    return jsonify({
        "results": results,
        "report_url": f"/api/download-report/{report_filename}"
    })
@app.route('/api/download-report/<filename>')
def download_report(filename):
    return send_from_directory(app.config['REPORTS_FOLDER'], filename)

if __name__ == '__main__':
    app.run(debug=True, port=3000)
