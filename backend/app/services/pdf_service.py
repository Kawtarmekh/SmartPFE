"""
Service de génération de documents officiels PDF avec ReportLab.
Produit les convocations officielles de soutenance et les Procès-Verbaux (PV) avec notes et mention.
"""
import os
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import cm
from app.config import settings

def generate_convocation_pdf(defense_session, output_filename: str) -> str:
    """Generates official convocation PDF for a student/jury."""
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    pdf_path = os.path.join(settings.UPLOAD_DIR, output_filename)
    doc = SimpleDocTemplate(pdf_path, pagesize=A4, rightMargin=2*cm, leftMargin=2*cm, topMargin=2*cm, bottomMargin=2*cm)

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=18,
        leading=22,
        alignment=1,
        textColor=colors.HexColor('#0c4a6e')
    )
    subtitle_style = ParagraphStyle(
        'DocSubtitle',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=11,
        leading=14,
        alignment=1,
        textColor=colors.HexColor('#475569')
    )
    section_title = ParagraphStyle(
        'SectionTitle',
        parent=styles['Heading2'],
        fontName='Helvetica-Bold',
        fontSize=13,
        leading=16,
        textColor=colors.HexColor('#0369a1'),
        spaceBefore=12,
        spaceAfter=6
    )
    body_style = ParagraphStyle(
        'BodyDark',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=10,
        leading=14,
        textColor=colors.HexColor('#1e293b')
    )

    elements = []
    elements.append(Paragraph("ROYAUME DU MAROC<br/>UNIVERSITÉ SMARTPFE — ÉCOLE NATIONALE", subtitle_style))
    elements.append(Spacer(1, 0.5*cm))
    elements.append(Paragraph("CONVOCATION OFFICIELLE À LA SOUTENANCE DE PFE", title_style))
    elements.append(Spacer(1, 0.2*cm))
    elements.append(HRFlowable(width="100%", thickness=1.5, color=colors.HexColor('#0284c7'), spaceAfter=15))

    project = defense_session.project
    group = project.group if project else None
    members_str = ", ".join([m.student.full_name for m in group.members]) if group else "N/A"

    info_data = [
        [Paragraph("<b>Projet :</b>", body_style), Paragraph(project.title if project else "N/A", body_style)],
        [Paragraph("<b>Filière :</b>", body_style), Paragraph(group.filiere if group else "N/A", body_style)],
        [Paragraph("<b>Candidat(s) :</b>", body_style), Paragraph(members_str, body_style)],
        [Paragraph("<b>Date de soutenance :</b>", body_style), Paragraph(f"<b>{defense_session.date}</b>", body_style)],
        [Paragraph("<b>Horaire :</b>", body_style), Paragraph(f"{defense_session.start_time} - {defense_session.end_time}", body_style)],
        [Paragraph("<b>Salle :</b>", body_style), Paragraph(defense_session.room.name if defense_session.room else "N/A", body_style)],
    ]

    t_info = Table(info_data, colWidths=[4*cm, 12*cm])
    t_info.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#f8fafc')),
        ('BOX', (0,0), (-1,-1), 0.5, colors.HexColor('#cbd5e1')),
        ('INNERGRID', (0,0), (-1,-1), 0.5, colors.HexColor('#e2e8f0')),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('PADDING', (0,0), (-1,-1), 6),
    ]))
    elements.append(t_info)
    elements.append(Spacer(1, 0.5*cm))

    elements.append(Paragraph("Composition du Jury de Soutenance", section_title))
    jury_data = [["Rôle", "Nom & Prénom", "Département / Établissement"]]
    for jm in defense_session.jury_members:
        role_label = {
            "president": "Président du Jury",
            "rapporteur": "Rapporteur",
            "supervisor": "Encadrant / Tuteur"
        }.get(jm.role.value, jm.role.value)
        prof_name = f"Pr. {jm.professor.full_name}" if jm.professor else "N/A"
        prof_dept = jm.professor.department or "Enseignement Supérieur"
        jury_data.append([role_label, prof_name, prof_dept])

    t_jury = Table(jury_data, colWidths=[5*cm, 6*cm, 5*cm])
    t_jury.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#0284c7')),
        ('TEXTCOLOR', (0,0), (-1,0), colors.white),
        ('FONTNAME', (0,0), (-1,0), 'Helvetica-Bold'),
        ('BOTTOMPADDING', (0,0), (-1,0), 6),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#cbd5e1')),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor('#f1f5f9')]),
        ('PADDING', (0,0), (-1,-1), 6),
    ]))
    elements.append(t_jury)
    elements.append(Spacer(1, 1*cm))

    elements.append(Paragraph("<b>Instructions importantes :</b><br/>"
                              "1. Les candidats doivent se présenter 15 minutes avant le début de la séance munis de leur carte d'étudiant.<br/>"
                              "2. La durée totale de la séance est de 60 minutes (20 min exposé, 25 min débat, 15 min délibération).<br/>"
                              "3. La salle dispose d'équipements de projection et visioconférence configurés.", body_style))
    elements.append(Spacer(1, 1*cm))

    # Signature box
    sig_data = [
        ["Le Responsable de la Filière", "Le Président du Jury"],
        ["\n\n\n(Signature et Cachet)", "\n\n\n(Signature)"]
    ]
    t_sig = Table(sig_data, colWidths=[8*cm, 8*cm])
    t_sig.setStyle(TableStyle([
        ('ALIGN', (0,0), (-1,-1), 'CENTER'),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('FONTNAME', (0,0), (-1,0), 'Helvetica-Bold'),
    ]))
    elements.append(t_sig)

    doc.build(elements)
    return pdf_path


def generate_pv_pdf(defense_session, output_filename: str) -> str:
    """Generates official Procès-Verbal (PV) of Defense session."""
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    pdf_path = os.path.join(settings.UPLOAD_DIR, output_filename)
    doc = SimpleDocTemplate(pdf_path, pagesize=A4, rightMargin=2*cm, leftMargin=2*cm, topMargin=2*cm, bottomMargin=2*cm)

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=18,
        leading=22,
        alignment=1,
        textColor=colors.HexColor('#0c4a6e')
    )
    subtitle_style = ParagraphStyle(
        'DocSubtitle',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=11,
        leading=14,
        alignment=1,
        textColor=colors.HexColor('#475569')
    )
    section_title = ParagraphStyle(
        'SectionTitle',
        parent=styles['Heading2'],
        fontName='Helvetica-Bold',
        fontSize=12,
        leading=16,
        textColor=colors.HexColor('#0369a1'),
        spaceBefore=10,
        spaceAfter=5
    )
    body_style = ParagraphStyle(
        'BodyDark',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=10,
        leading=14,
        textColor=colors.HexColor('#1e293b')
    )

    elements = []
    elements.append(Paragraph("ROYAUME DU MAROC<br/>UNIVERSITÉ SMARTPFE — COMMISSION DES SOUTENANCES", subtitle_style))
    elements.append(Spacer(1, 0.4*cm))
    elements.append(Paragraph("PROCÈS-VERBAL OFFICIEL DE SOUTENANCE DE PFE", title_style))
    elements.append(Spacer(1, 0.2*cm))
    elements.append(HRFlowable(width="100%", thickness=1.5, color=colors.HexColor('#0284c7'), spaceAfter=12))

    project = defense_session.project
    group = project.group if project else None
    members_str = ", ".join([f"{m.student.full_name} ({m.student.cne or 'CNE N/A'})" for m in group.members]) if group else "N/A"

    info_data = [
        [Paragraph("<b>Intitulé du Sujet :</b>", body_style), Paragraph(project.title if project else "N/A", body_style)],
        [Paragraph("<b>Filière & Promotion :</b>", body_style), Paragraph(f"{group.filiere if group else 'N/A'} — {group.academic_year if group else ''}", body_style)],
        [Paragraph("<b>Candidat(s) :</b>", body_style), Paragraph(members_str, body_style)],
        [Paragraph("<b>Date & Heure :</b>", body_style), Paragraph(f"{defense_session.date} de {defense_session.start_time} à {defense_session.end_time}", body_style)],
        [Paragraph("<b>Lieu de soutenance :</b>", body_style), Paragraph(defense_session.room.name if defense_session.room else "N/A", body_style)],
    ]
    t_info = Table(info_data, colWidths=[4.5*cm, 11.5*cm])
    t_info.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#f8fafc')),
        ('BOX', (0,0), (-1,-1), 0.5, colors.HexColor('#cbd5e1')),
        ('INNERGRID', (0,0), (-1,-1), 0.5, colors.HexColor('#e2e8f0')),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('PADDING', (0,0), (-1,-1), 5),
    ]))
    elements.append(t_info)
    elements.append(Spacer(1, 0.4*cm))

    elements.append(Paragraph("Évaluation & Grille de Notation", section_title))
    pres = defense_session.notes_presentation if defense_session.notes_presentation is not None else "—"
    work = defense_session.notes_work if defense_session.notes_work is not None else "—"
    rep = defense_session.notes_report if defense_session.notes_report is not None else "—"
    final = f"{defense_session.final_grade:.2f} / 20" if defense_session.final_grade is not None else "—"
    mention = defense_session.mention or "En attente de délibération"

    grades_data = [
        ["Critère d'Évaluation", "Coefficient / Barème", "Note Attribuée"],
        ["Présentation Orale & Clarté", "25 % (sur 20)", f"{pres} / 20" if pres != "—" else "—"],
        ["Qualité du Travail & Réalisation Technique", "45 % (sur 20)", f"{work} / 20" if work != "—" else "—"],
        ["Rapport Écrit & Mémoire", "30 % (sur 20)", f"{rep} / 20" if rep != "—" else "—"],
        ["NOTE FINALE GLOBALE", "100 %", final],
        ["MENTION DU JURY", "Décision", mention]
    ]
    t_grades = Table(grades_data, colWidths=[7*cm, 4.5*cm, 4.5*cm])
    t_grades.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#0c4a6e')),
        ('TEXTCOLOR', (0,0), (-1,0), colors.white),
        ('FONTNAME', (0,0), (-1,0), 'Helvetica-Bold'),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#94a3b8')),
        ('ROWBACKGROUNDS', (0,1), (-1,-3), [colors.white, colors.HexColor('#f8fafc')]),
        ('BACKGROUND', (0,-2), (-1,-1), colors.HexColor('#e0f2fe')),
        ('FONTNAME', (0,-2), (-1,-1), 'Helvetica-Bold'),
        ('PADDING', (0,0), (-1,-1), 5),
    ]))
    elements.append(t_grades)
    elements.append(Spacer(1, 0.4*cm))

    elements.append(Paragraph("Signatures des Membres du Jury", section_title))
    sig_header = ["Rôle", "Nom du Membre", "Signature"]
    sig_rows = [sig_header]
    for jm in defense_session.jury_members:
        role_label = {
            "president": "Président",
            "rapporteur": "Rapporteur",
            "supervisor": "Encadrant"
        }.get(jm.role.value, jm.role.value)
        name = f"Pr. {jm.professor.full_name}" if jm.professor else "Professeur"
        sig_rows.append([role_label, name, "\n\n"])

    t_jury_sig = Table(sig_rows, colWidths=[4*cm, 6*cm, 6*cm])
    t_jury_sig.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#f1f5f9')),
        ('FONTNAME', (0,0), (-1,0), 'Helvetica-Bold'),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#cbd5e1')),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('PADDING', (0,0), (-1,-1), 6),
    ]))
    elements.append(t_jury_sig)

    doc.build(elements)
    return pdf_path
