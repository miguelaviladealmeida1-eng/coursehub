import { jsPDF } from 'jspdf';
import type { Course, DashboardMetrics, WorkspaceData } from '../types';
import { computeTrackProgress } from './learningLogic';

export function exportProfessionalSummaryPdf(
  workspace: WorkspaceData,
  metrics: DashboardMetrics,
  allCourses: Course[]
): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 48;
  const maxWidth = pageWidth - margin * 2;
  let y = 52;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 48) {
      doc.addPage();
      y = 48;
    }
  };

  const writeSectionTitle = (title: string) => {
    ensureSpace(36);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(37, 99, 235);
    doc.text(title, margin, y);
    y += 6;
    doc.setDrawColor(203, 213, 225);
    doc.line(margin, y, pageWidth - margin, y);
    y += 16;
  };

  // Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(15, 23, 42);
  doc.text(workspace.profile.name || 'Profissional SkillPath', margin, y);
  y += 20;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(71, 85, 105);
  doc.text(workspace.profile.roleTitle || 'Resumo Profissional', margin, y);
  y += 16;

  const contactLine = [
    workspace.profile.email,
    workspace.profile.githubUrl,
    workspace.profile.linkedinUrl,
  ]
    .filter(Boolean)
    .join('  |  ');
  if (contactLine) {
    doc.setFontSize(9);
    const contactLines = doc.splitTextToSize(contactLine, maxWidth);
    doc.text(contactLines, margin, y);
    y += contactLines.length * 12 + 8;
  }

  // Bio & Objective
  if (workspace.profile.bio || workspace.profile.objective) {
    writeSectionTitle('Resumo e Objetivo Profissional');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(30, 41, 59);
    if (workspace.profile.bio) {
      const bioLines = doc.splitTextToSize(workspace.profile.bio, maxWidth);
      ensureSpace(bioLines.length * 14);
      doc.text(bioLines, margin, y);
      y += bioLines.length * 14 + 6;
    }
    if (workspace.profile.objective) {
      const objLines = doc.splitTextToSize(`Objetivo: ${workspace.profile.objective}`, maxWidth);
      ensureSpace(objLines.length * 14);
      doc.text(objLines, margin, y);
      y += objLines.length * 14 + 10;
    }
  }

  // Metrics Overview
  writeSectionTitle('Indicadores de Evolução Contínua');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(30, 41, 59);
  doc.text(
    `Cursos concluídos: ${metrics.completedCount}   |   Em andamento: ${metrics.inProgressCount}   |   Horas estudadas: ${metrics.totalHoursStudied}h   |   Credenciais registradas: ${metrics.earnedCertsCount}`,
    margin,
    y
  );
  y += 16;
  doc.text(
    `Nível SkillPath: ${metrics.level} (${metrics.levelTitle})   |   XP acumulado: ${metrics.xp}   |   Sequência atual: ${metrics.streakDays} dias`,
    margin,
    y
  );
  y += 20;

  // Skills & Technologies
  if (workspace.profile.skills.length > 0 || workspace.profile.technologies.length > 0) {
    writeSectionTitle('Habilidades e Tecnologias');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(30, 41, 59);
    if (workspace.profile.skills.length > 0) {
      const lines = doc.splitTextToSize(
        `Competências: ${workspace.profile.skills.join(', ')}`,
        maxWidth
      );
      doc.text(lines, margin, y);
      y += lines.length * 14 + 4;
    }
    if (workspace.profile.technologies.length > 0) {
      const lines = doc.splitTextToSize(
        `Tecnologias: ${workspace.profile.technologies.join(', ')}`,
        maxWidth
      );
      doc.text(lines, margin, y);
      y += lines.length * 14 + 10;
    }
  }

  // Earned Certifications
  writeSectionTitle('Certificações e Credenciais Registradas');
  if (workspace.earnedCertifications.length === 0) {
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text('Nenhuma credencial registrada até o momento.', margin, y);
    y += 18;
  } else {
    for (const cert of workspace.earnedCertifications) {
      ensureSpace(34);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      doc.text(`• ${cert.name} — ${cert.issuerName}`, margin, y);
      y += 13;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(71, 85, 105);
      const meta = [
        `Emissão: ${cert.issueDate}`,
        cert.expiryDate ? `Validade: ${cert.expiryDate}` : null,
        cert.credentialCode ? `Código: ${cert.credentialCode}` : null,
      ]
        .filter(Boolean)
        .join('  ·  ');
      doc.text(meta, margin + 10, y);
      y += 16;
    }
  }

  // Completed & Active Courses
  const trackedCourses = allCourses.filter((c) => {
    const st = workspace.courseProgress[c.id]?.status;
    return st === 'concluido' || st === 'em_andamento';
  });
  writeSectionTitle('Formação e Cursos');
  if (trackedCourses.length === 0) {
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text('Nenhum curso concluído ou em andamento registrado.', margin, y);
    y += 18;
  } else {
    for (const course of trackedCourses) {
      ensureSpace(26);
      const prog = workspace.courseProgress[course.id];
      const statusLabel = prog?.status === 'concluido' ? 'Concluído' : `Em andamento (${prog?.progressPercent ?? 0}%)`;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(30, 41, 59);
      const line = doc.splitTextToSize(
        `• ${course.name} (${course.institutionName}) — ${statusLabel}`,
        maxWidth
      );
      doc.text(line, margin, y);
      y += line.length * 14 + 2;
    }
  }

  // Tracks with progress
  const activeTracks = workspace.tracks.filter((t) => computeTrackProgress(t).percent > 0);
  if (activeTracks.length > 0) {
    writeSectionTitle('Trilhas de Aprendizagem');
    for (const track of activeTracks) {
      ensureSpace(22);
      const tp = computeTrackProgress(track);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(30, 41, 59);
      doc.text(
        `• ${track.title}: ${tp.completedSteps}/${tp.totalSteps} etapas (${tp.percent}%)`,
        margin,
        y
      );
      y += 16;
    }
  }

  // Projects
  const activeProjects = workspace.projects.filter((p) => p.status !== 'nao_iniciado');
  if (activeProjects.length > 0) {
    writeSectionTitle('Projetos e Portfólio');
    for (const proj of activeProjects) {
      ensureSpace(28);
      const statusText = proj.status === 'concluido' ? 'Concluído' : 'Em desenvolvimento';
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      doc.text(`• ${proj.title} (${statusText})`, margin, y);
      y += 13;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(71, 85, 105);
      doc.text(`Tecnologias: ${proj.technologies.join(', ')}`, margin + 10, y);
      y += 16;
    }
  }

  // Footer note
  ensureSpace(30);
  y += 10;
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'Documento gerado pelo SkillPath. Credenciais listadas refletem registros informados pelo usuário e não substituem validação oficial das instituições emissoras.',
    margin,
    y,
    { maxWidth }
  );

  const safeName = (workspace.profile.name || 'SkillPath')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');
  doc.save(`resumo-profissional-${safeName}.pdf`);
}
