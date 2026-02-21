from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
import os

def generate_resume_report(results, output_path):
    """Generate a PDF report of the candidate rankings."""
    doc = SimpleDocTemplate(output_path, pagesize=letter)
    styles = getSampleStyleSheet()
    story = []

    # Title
    title_style = ParagraphStyle(
        'TitleStyle',
        parent=styles['Title'],
        fontSize=24,
        spaceAfter=20
    )
    story.append(Paragraph("Resume Shortlisting Report", title_style))
    story.append(Spacer(1, 12))

    # Table Header
    data = [['Candidate Name', 'BERT Score (%)', 'TF-IDF Score (%)', 'Matched Skills']]
    
    for res in results:
        # Format skills for display
        skills_str = ", ".join(res['matched_skills'][:5])
        if len(res['matched_skills']) > 5:
            skills_str += "..."
            
        data.append([
            res['name'],
            f"{res['bert_score']}%",
            f"{res['tfidf_score']}%",
            skills_str
        ])

    # Create Table
    table = Table(data, colWidths=[150, 80, 80, 180])
    
    # Add Style
    style = TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.cadetblue),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 12),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
        ('BACKGROUND', (0, 1), (-1, -1), colors.beige),
        ('GRID', (0, 0), (-1, -1), 1, colors.black)
    ])
    table.setStyle(style)
    
    story.append(table)
    doc.build(story)
    return output_path
