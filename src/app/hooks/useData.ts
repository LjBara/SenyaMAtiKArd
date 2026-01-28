import { useState, useMemo } from 'react';
import {
  mockLessons,
  mockStudents,
  mockProgress,
  mockAssessments,
  mockAssessmentScores,
  mockEngagementLogs,
  mockTeachers,
  mockAIInsights,
  mockSchools,
  mockClasses,
} from './mockData';
import { Student, Lesson, StudentProgress, AssessmentScore, EngagementLog, ReportData, School, Class } from './types';

export function useStudents(teacherId?: string) {
  const [students] = useState<Student[]>(mockStudents);

  const filteredStudents = useMemo(() => {
    if (teacherId) {
      return students.filter((s) => s.teacherId === teacherId);
    }
    return students;
  }, [students, teacherId]);

  return { students: filteredStudents };
}

export function useLessons() {
  const [lessons] = useState<Lesson[]>(mockLessons);
  return { lessons };
}

export function useProgress() {
  const [progress] = useState<StudentProgress[]>(mockProgress);
  return { progress };
}

export function useAssessmentScores() {
  const [scores] = useState<AssessmentScore[]>(mockAssessmentScores);
  return { scores };
}

export function useEngagementLogs() {
  const [logs] = useState<EngagementLog[]>(mockEngagementLogs);
  return { logs };
}

export function useTeachers() {
  const [teachers, setTeachers] = useState(mockTeachers);
  
  const addTeacher = (teacher: typeof mockTeachers[0]) => {
    setTeachers(prev => [...prev, teacher]);
  };
  
  const updateTeacher = (id: string, updates: Partial<typeof mockTeachers[0]>) => {
    setTeachers(prev => prev.map(t => t.id === id ? { ...t, ...updates } : t));
  };
  
  const deleteTeacher = (id: string) => {
    setTeachers(prev => prev.filter(t => t.id !== id));
  };
  
  return { teachers, addTeacher, updateTeacher, deleteTeacher };
}

export function useSchools() {
  const [schools, setSchools] = useState(mockSchools);
  
  const addSchool = (school: typeof mockSchools[0]) => {
    setSchools(prev => [...prev, school]);
  };
  
  const updateSchool = (id: string, updates: Partial<typeof mockSchools[0]>) => {
    setSchools(prev => prev.map(s => s.id === id ? { ...s, ...updates } : s));
  };
  
  const deleteSchool = (id: string) => {
    setSchools(prev => prev.filter(s => s.id !== id));
  };
  
  return { schools, addSchool, updateSchool, deleteSchool };
}

export function useClasses() {
  const [classes] = useState(mockClasses);
  return { classes };
}

export function useAIInsights() {
  const [insights] = useState(mockAIInsights);
  return { insights };
}

// Calculate completion rate for a student and lesson
export function useStudentLessonCompletion(studentId: string, lessonId: string) {
  const { progress } = useProgress();
  const { lessons } = useLessons();

  const completion = useMemo(() => {
    const lesson = lessons.find((l) => l.id === lessonId);
    if (!lesson) return 0;

    const totalSubtopics = lesson.subtopics.length;
    const completedSubtopics = progress.filter(
      (p) => p.studentId === studentId && p.lessonId === lessonId && p.completed
    ).length;

    return totalSubtopics > 0 ? (completedSubtopics / totalSubtopics) * 100 : 0;
  }, [studentId, lessonId, progress, lessons]);

  return completion;
}

// Get report data for all students
export function useReportData(): ReportData[] {
  const { students } = useStudents();
  const { lessons } = useLessons();
  const { progress } = useProgress();
  const { scores } = useAssessmentScores();
  const { logs } = useEngagementLogs();

  const reportData = useMemo(() => {
    const data: ReportData[] = [];

    students.forEach((student) => {
      lessons.forEach((lesson) => {
        const totalSubtopics = lesson.subtopics.length;
        const completedSubtopics = progress.filter(
          (p) => p.studentId === student.id && p.lessonId === lesson.id && p.completed
        ).length;
        const completionRate = totalSubtopics > 0 ? (completedSubtopics / totalSubtopics) * 100 : 0;

        // Get assessment score if available
        const assessment = mockAssessments.find((a) => a.lessonId === lesson.id);
        const assessmentScore = assessment
          ? scores.find((s) => s.studentId === student.id && s.assessmentId === assessment.id)
          : null;

        // Calculate last accessed date
        const studentProgress = progress.filter(
          (p) => p.studentId === student.id && p.lessonId === lesson.id && p.completed
        );
        const lastAccessed =
          studentProgress.length > 0
            ? studentProgress.sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime())[0]
                .completedAt
            : 'Never';

        // Calculate engagement score (based on session duration and frequency)
        const studentLogs = logs.filter((log) => log.studentId === student.id);
        const avgSessionDuration = studentLogs.length > 0
          ? studentLogs.reduce((sum, log) => sum + log.sessionDuration, 0) / studentLogs.length
          : 0;
        const engagementScore = Math.min(100, Math.round((avgSessionDuration / 45) * 100));

        data.push({
          studentName: student.name,
          lessonTitle: lesson.title,
          completionRate,
          assessmentScore: assessmentScore
            ? Math.round((assessmentScore.score / assessmentScore.maxScore) * 100)
            : null,
          lastAccessed,
          engagementScore,
        });
      });
    });

    return data;
  }, [students, lessons, progress, scores, logs]);

  return reportData;
}

// Get dashboard statistics
export function useDashboardStats() {
  const { students } = useStudents();
  const { lessons } = useLessons();
  const { progress } = useProgress();
  const { scores } = useAssessmentScores();
  const { logs } = useEngagementLogs();

  const stats = useMemo(() => {
    // Overall completion rate
    const totalSubtopics = lessons.reduce((sum, lesson) => sum + lesson.subtopics.length, 0);
    const totalPossibleProgress = students.length * totalSubtopics;
    const totalCompletedProgress = progress.filter((p) => p.completed).length;
    const overallCompletionRate = totalPossibleProgress > 0
      ? (totalCompletedProgress / totalPossibleProgress) * 100
      : 0;

    // Average assessment score
    const avgAssessmentScore = scores.length > 0
      ? (scores.reduce((sum, s) => sum + (s.score / s.maxScore) * 100, 0) / scores.length)
      : 0;

    // Active students (students with activity in last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const activeStudentIds = new Set(
      logs.filter((log) => new Date(log.date) >= sevenDaysAgo).map((log) => log.studentId)
    );
    const activeStudents = activeStudentIds.size;

    // Total sessions in last 7 days
    const recentSessions = logs.filter((log) => new Date(log.date) >= sevenDaysAgo).length;

    // Average engagement time
    const avgEngagementTime = logs.length > 0
      ? logs.reduce((sum, log) => sum + log.sessionDuration, 0) / logs.length
      : 0;

    return {
      totalStudents: students.length,
      totalLessons: lessons.length,
      overallCompletionRate: Math.round(overallCompletionRate),
      avgAssessmentScore: Math.round(avgAssessmentScore),
      activeStudents,
      recentSessions,
      avgEngagementTime: Math.round(avgEngagementTime),
    };
  }, [students, lessons, progress, scores, logs]);

  return stats;
}