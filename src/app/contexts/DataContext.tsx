import React, { createContext, useContext, useState, ReactNode } from 'react';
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
} from '@/app/hooks/mockData';
import { Teacher, Class, Student, School } from '@/app/hooks/types';

interface DataContextType {
  teachers: typeof mockTeachers;
  classes: typeof mockClasses;
  students: typeof mockStudents;
  schools: typeof mockSchools;
  addTeacher: (teacher: typeof mockTeachers[0]) => void;
  updateTeacher: (id: string, updates: Partial<typeof mockTeachers[0]>) => void;
  deleteTeacher: (id: string) => void;
  addClass: (classData: typeof mockClasses[0]) => void;
  updateClass: (id: string, updates: Partial<typeof mockClasses[0]>) => void;
  deleteClass: (id: string) => void;
  addSchool: (school: typeof mockSchools[0]) => void;
  updateSchool: (id: string, updates: Partial<typeof mockSchools[0]>) => void;
  deleteSchool: (id: string) => void;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export function DataProvider({ children }: { children: ReactNode }) {
  const [teachers, setTeachers] = useState(mockTeachers);
  const [classes, setClasses] = useState(mockClasses);
  const [students] = useState(mockStudents);
  const [schools, setSchools] = useState(mockSchools);

  const addTeacher = (teacher: typeof mockTeachers[0]) => {
    setTeachers(prev => [...prev, teacher]);
    
    // Update classes to assign the new teacher
    if (teacher.classesHandled && teacher.classesHandled.length > 0) {
      setClasses(prev => prev.map(c => {
        if (teacher.classesHandled.includes(c.id)) {
          return { ...c, teacherId: teacher.id };
        }
        return c;
      }));
    }
  };

  const updateTeacher = (id: string, updates: Partial<typeof mockTeachers[0]>) => {
    setTeachers(prev => prev.map(t => t.id === id ? { ...t, ...updates } : t));
    
    // If classesHandled is being updated, also update the classes
    if (updates.classesHandled) {
      setClasses(prev => prev.map(c => {
        if (updates.classesHandled?.includes(c.id)) {
          return { ...c, teacherId: id };
        } else if (c.teacherId === id && !updates.classesHandled?.includes(c.id)) {
          return { ...c, teacherId: null };
        }
        return c;
      }));
    }
  };

  const deleteTeacher = (id: string) => {
    setTeachers(prev => prev.filter(t => t.id !== id));
    // Unassign classes from deleted teacher
    setClasses(prev => prev.map(c => c.teacherId === id ? { ...c, teacherId: null } : c));
  };

  const addClass = (classData: typeof mockClasses[0]) => {
    setClasses(prev => [...prev, classData]);
    
    // If a teacher is assigned, update their classesHandled
    if (classData.teacherId) {
      setTeachers(prev => prev.map(t => {
        if (t.id === classData.teacherId) {
          return { ...t, classesHandled: [...t.classesHandled, classData.id] };
        }
        return t;
      }));
    }
  };

  const updateClass = (id: string, updates: Partial<typeof mockClasses[0]>) => {
    const oldClass = classes.find(c => c.id === id);
    setClasses(prev => prev.map(c => c.id === id ? { ...c, ...updates } : c));
    
    // Handle teacher assignment changes
    if (updates.teacherId !== undefined && oldClass) {
      // Remove from old teacher
      if (oldClass.teacherId && oldClass.teacherId !== updates.teacherId) {
        setTeachers(prev => prev.map(t => {
          if (t.id === oldClass.teacherId) {
            return { ...t, classesHandled: t.classesHandled.filter(cId => cId !== id) };
          }
          return t;
        }));
      }
      
      // Add to new teacher
      if (updates.teacherId) {
        setTeachers(prev => prev.map(t => {
          if (t.id === updates.teacherId && !t.classesHandled.includes(id)) {
            return { ...t, classesHandled: [...t.classesHandled, id] };
          }
          return t;
        }));
      }
    }
  };

  const deleteClass = (id: string) => {
    const classToDelete = classes.find(c => c.id === id);
    setClasses(prev => prev.filter(c => c.id !== id));
    
    // Remove from teacher's classesHandled
    if (classToDelete?.teacherId) {
      setTeachers(prev => prev.map(t => {
        if (t.id === classToDelete.teacherId) {
          return { ...t, classesHandled: t.classesHandled.filter(cId => cId !== id) };
        }
        return t;
      }));
    }
  };

  const addSchool = (school: typeof mockSchools[0]) => {
    setSchools(prev => [...prev, school]);
  };

  const updateSchool = (id: string, updates: Partial<typeof mockSchools[0]>) => {
    setSchools(prev => prev.map(s => s.id === id ? { ...s, ...updates } : s));
    
    // Update schoolName in all classes from this school
    if (updates.name) {
      setClasses(prev => prev.map(c => 
        c.schoolId === id ? { ...c, schoolName: updates.name! } : c
      ));
    }
  };

  const deleteSchool = (id: string) => {
    // Check if school has classes
    const schoolClasses = classes.filter(c => c.schoolId === id);
    if (schoolClasses.length > 0) {
      throw new Error('Cannot delete school with existing classes. Please delete all classes first.');
    }
    setSchools(prev => prev.filter(s => s.id !== id));
  };

  return (
    <DataContext.Provider
      value={{
        teachers,
        classes,
        students,
        schools,
        addTeacher,
        updateTeacher,
        deleteTeacher,
        addClass,
        updateClass,
        deleteClass,
        addSchool,
        updateSchool,
        deleteSchool,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export function useDataContext() {
  const context = useContext(DataContext);
  if (context === undefined) {
    throw new Error('useDataContext must be used within a DataProvider');
  }
  return context;
}