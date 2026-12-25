import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding YCP EduVision database...');

  const passwordHash = await bcrypt.hash('Password@123', 12);

  // 1. Departments
  const cse = await prisma.department.upsert({
    where: { code: 'CSE' },
    update: {},
    create: {
      code: 'CSE',
      name: 'Computer Science & Engineering',
      description: 'Algorithms, systems, AI, and software engineering.',
      headName: 'Dr. Meera Deshmukh',
    },
  });

  const ece = await prisma.department.upsert({
    where: { code: 'ECE' },
    update: {},
    create: {
      code: 'ECE',
      name: 'Electronics & Communication',
      description: 'Embedded systems, VLSI, and signal processing.',
      headName: 'Prof. Arvind Kulkarni',
    },
  });

  // 2. Users (Admin, Teacher, Students)
  const admin = await prisma.user.upsert({
    where: { email: 'admin@ycpeduvision.edu' },
    update: {},
    create: {
      email: 'admin@ycpeduvision.edu',
      passwordHash,
      fullName: 'Vikramaditya Joshi',
      role: 'ADMIN',
      avatarUrl: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=200&q=80',
    },
  });

  const teacherUser = await prisma.user.upsert({
    where: { email: 'teacher@ycpeduvision.edu' },
    update: {},
    create: {
      email: 'teacher@ycpeduvision.edu',
      passwordHash,
      fullName: 'Dr. Ananya Sharma',
      role: 'TEACHER',
      avatarUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=200&q=80',
      teacherProfile: {
        create: {
          employeeId: 'FAC-2024-014',
          departmentId: cse.id,
          designation: 'Associate Professor',
          specialization: 'Algorithms & Machine Learning',
          officeRoom: 'Block B - 304',
        },
      },
    },
    include: { teacherProfile: true },
  });

  const studentUser = await prisma.user.upsert({
    where: { email: 'student@ycpeduvision.edu' },
    update: {},
    create: {
      email: 'student@ycpeduvision.edu',
      passwordHash,
      fullName: 'Aarav Patel',
      role: 'STUDENT',
      avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&q=80',
      studentProfile: {
        create: {
          rollNumber: 'YCP-CSE-2401',
          departmentId: cse.id,
          semester: 5,
          batchYear: 2024,
          cgpa: 8.92,
          points: 240,
          badgesCount: 14,
          certificatesCount: 6,
          attendancePct: 94.5,
        },
      },
    },
    include: { studentProfile: true },
  });

  const student2 = await prisma.user.upsert({
    where: { email: 'diya.verma@ycpeduvision.edu' },
    update: {},
    create: {
      email: 'diya.verma@ycpeduvision.edu',
      passwordHash,
      fullName: 'Diya Verma',
      role: 'STUDENT',
      avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&q=80',
      studentProfile: {
        create: {
          rollNumber: 'YCP-CSE-2402',
          departmentId: cse.id,
          semester: 5,
          batchYear: 2024,
          cgpa: 9.15,
          points: 310,
          badgesCount: 18,
          certificatesCount: 9,
          attendancePct: 97.0,
        },
      },
    },
    include: { studentProfile: true },
  });

  // 3. Courses & Subjects
  const btechCse = await prisma.course.upsert({
    where: { code: 'BTECH-CSE-S5' },
    update: {},
    create: {
      code: 'BTECH-CSE-S5',
      title: 'B.Tech Computer Science — Semester 5',
      description: 'Core computer science curriculum covering algorithms, databases, and AI.',
      credits: 22,
      departmentId: cse.id,
      semester: 5,
    },
  });

  const dsaSubject = await prisma.subject.upsert({
    where: { code: 'CS301' },
    update: {},
    create: {
      code: 'CS301',
      name: 'Design & Analysis of Algorithms',
      description: 'Divide and conquer, dynamic programming, greedy algorithms, and graph theory.',
      category: 'Algorithms',
      colorTag: 'mint',
      courseId: btechCse.id,
      teacherProfileId: teacherUser.teacherProfile.id,
      totalModules: 6,
    },
  });

  const dbmsSubject = await prisma.subject.upsert({
    where: { code: 'CS302' },
    update: {},
    create: {
      code: 'CS302',
      name: 'Database Management Systems',
      description: 'Relational algebra, normalization, indexing, and transaction concurrency.',
      category: 'Systems',
      colorTag: 'lavender',
      courseId: btechCse.id,
      teacherProfileId: teacherUser.teacherProfile.id,
      totalModules: 5,
    },
  });

  const aiSubject = await prisma.subject.upsert({
    where: { code: 'CS303' },
    update: {},
    create: {
      code: 'CS303',
      name: 'Foundations of Artificial Intelligence',
      description: 'Search heuristics, knowledge representation, and machine learning.',
      category: 'AI & ML',
      colorTag: 'peach',
      courseId: btechCse.id,
      teacherProfileId: teacherUser.teacherProfile.id,
      totalModules: 5,
    },
  });

  // 4. Enrollments
  for (const [subj, pct, mods, grade] of [
    [dsaSubject, 68, 4, 'A+'],
    [dbmsSubject, 52, 3, 'A'],
    [aiSubject, 40, 2, 'A'],
  ]) {
    await prisma.enrollment.upsert({
      where: {
        studentProfileId_subjectId: {
          studentProfileId: studentUser.studentProfile.id,
          subjectId: subj.id,
        },
      },
      update: {},
      create: {
        studentProfileId: studentUser.studentProfile.id,
        subjectId: subj.id,
        progressPct: pct,
        completedModules: mods,
        attendancePct: 94.0,
        grade,
      },
    });
  }

  // 5. Classes
  const existingClasses = await prisma.class.count();
  if (existingClasses === 0) {
    const now = new Date();
    await prisma.class.createMany({
      data: [
        {
          title: 'Dynamic Programming & Memoization',
          room: 'LH-201',
          scheduleText: 'Mon, Wed • 10:30 AM',
          startsAt: new Date(now.getTime() + 2 * 60 * 60 * 1000),
          endsAt: new Date(now.getTime() + 3 * 60 * 60 * 1000),
          topic: 'Optimal substructure and overlapping subproblems',
          departmentId: cse.id,
          subjectId: dsaSubject.id,
          teacherProfileId: teacherUser.teacherProfile.id,
        },
        {
          title: 'B+ Trees & Query Optimization',
          room: 'LH-104',
          scheduleText: 'Tue, Thu • 11:30 AM',
          startsAt: new Date(now.getTime() + 24 * 60 * 60 * 1000),
          endsAt: new Date(now.getTime() + 25 * 60 * 60 * 1000),
          topic: 'Disk-based indexing and cost estimation',
          departmentId: cse.id,
          subjectId: dbmsSubject.id,
          teacherProfileId: teacherUser.teacherProfile.id,
        },
        {
          title: 'A* Search & Admissible Heuristics',
          room: 'AI Lab 2',
          scheduleText: 'Fri • 02:00 PM',
          startsAt: new Date(now.getTime() + 48 * 60 * 60 * 1000),
          endsAt: new Date(now.getTime() + 49 * 60 * 60 * 1000),
          topic: 'Informed search guarantees',
          departmentId: cse.id,
          subjectId: aiSubject.id,
          teacherProfileId: teacherUser.teacherProfile.id,
        },
      ],
    });
  }

  // 6. Announcements
  const existingAnnouncements = await prisma.announcement.count();
  if (existingAnnouncements === 0) {
    await prisma.announcement.createMany({
      data: [
        {
          title: 'Mid-Semester Coding Examination Schedule',
          content: 'The online coding assessment for CS301 is open this week. Review sample test cases before starting the 60-minute timer.',
          category: 'Examinations',
          pinned: true,
          authorId: admin.id,
        },
        {
          title: 'Handwritten Answer Sheet Upload Guidelines',
          content: 'Ensure scanned JPG/PNG/PDF sheets are well-lit and legible before submitting for AI-assisted pre-evaluation.',
          category: 'Academics',
          targetRole: 'STUDENT',
          pinned: false,
          authorId: teacherUser.id,
        },
      ],
    });
  }

  // 7. Assessments for Module 2 (AI Handwritten Evaluation)
  const existingAssessments = await prisma.assessment.count();
  if (existingAssessments === 0) {
    await prisma.assessment.create({
      data: {
        title: 'CS301 Mid-Term Descriptive Assessment',
        description: 'Handwritten theory evaluation on asymptotic complexity and divide-and-conquer.',
        subjectId: dsaSubject.id,
        teacherProfileId: teacherUser.teacherProfile.id,
        totalMarks: 10,
        resultsPublished: false,
        questions: {
          create: [
            {
              questionNumber: 1,
              prompt: 'Explain Binary Search and derive its worst-case time complexity using a recurrence relation.',
              maxMarks: 10,
              importantConcepts: [
                'Sorted array prerequisite',
                'Divide search space in half',
                'Recurrence T(n) = T(n/2) + O(1)',
                'O(log n) worst-case complexity',
              ],
              referenceAnswer: {
                create: {
                  answerText:
                    'Binary search operates on a sorted array by comparing the target with the middle element. If not equal, it discards half of the array, giving recurrence T(n) = T(n/2) + c, which solves to O(log n) worst-case time complexity.',
                  keyPoints: [
                    'Requires sorted array',
                    'Halves search interval per comparison',
                    'T(n) = T(n/2) + O(1)',
                    'Worst case O(log n)',
                  ],
                },
              },
              rubrics: {
                create: [
                  { criterion: 'Algorithm explanation & sorted prerequisite', maxPoints: 4, description: 'Clear step-by-step logic' },
                  { criterion: 'Recurrence relation formulation', maxPoints: 3, description: 'T(n) = T(n/2) + O(1)' },
                  { criterion: 'Asymptotic solution O(log n)', maxPoints: 3, description: 'Master theorem or expansion' },
                ],
              },
            },
          ],
        },
      },
    });
  }

  // 8. Coding Exam for Module 3
  const existingExams = await prisma.codingExam.count();
  if (existingExams === 0) {
    await prisma.codingExam.create({
      data: {
        title: 'CS301 Lab Exam — Arrays & Complexity',
        description: 'Timed programming assessment with automated test case evaluation.',
        instructions: 'Read input from standard input (stdin) and print exact output to stdout. Hidden test cases are evaluated on final submission.',
        subjectId: dsaSubject.id,
        teacherProfileId: teacherUser.teacherProfile.id,
        durationMinutes: 60,
        allowedLanguages: ['PYTHON', 'CPP', 'JAVA', 'C'],
        isPublished: true,
        questions: {
          create: [
            {
              title: 'Two Sum Indices',
              description: 'Given N integers and a target integer K, find two distinct 0-based indices i < j such that arr[i] + arr[j] == K. Print i and j separated by a space.',
              inputFormat: 'First line: N and K. Second line: N space-separated integers.',
              outputFormat: 'Two space-separated integers i and j.',
              constraints: '2 <= N <= 10^5, -10^9 <= arr[i] <= 10^9',
              sampleInput: '4 9\n2 7 11 15',
              sampleOutput: '0 1',
              marks: 25,
              timeLimitSec: 2.0,
              memoryLimitKb: 262144,
              testCases: {
                create: [
                  { input: '4 9\n2 7 11 15', expectedOutput: '0 1', isHidden: false, weight: 1 },
                  { input: '3 6\n3 2 4', expectedOutput: '1 2', isHidden: true, weight: 2 },
                  { input: '2 10\n5 5', expectedOutput: '0 1', isHidden: true, weight: 2 },
                ],
              },
            },
          ],
        },
      },
    });
  }

  // 9. Marketplace Categories & Listings
  const catBooks = await prisma.marketplaceCategory.upsert({
    where: { slug: 'books' },
    update: {},
    create: { slug: 'books', name: 'Textbooks & Guides', description: 'Course textbooks and reference books', icon: 'BookOpen' },
  });
  const catCalc = await prisma.marketplaceCategory.upsert({
    where: { slug: 'calculators' },
    update: {},
    create: { slug: 'calculators', name: 'Calculators & Lab Gear', description: 'Scientific calculators, breadboards, lab coats', icon: 'Calculator' },
  });
  const catNotes = await prisma.marketplaceCategory.upsert({
    where: { slug: 'notes' },
    update: {},
    create: { slug: 'notes', name: 'Handwritten Notes', description: 'Printed & bound semester study notes', icon: 'FileText' },
  });

  const existingListings = await prisma.marketplaceListing.count();
  if (existingListings === 0) {
    await prisma.marketplaceListing.createMany({
      data: [
        {
          title: 'Introduction to Algorithms (CLRS 4th Ed)',
          description: 'Clean hardcover copy with minimal pencil annotations. Ideal for CS301 and GATE preparation.',
          price: 850,
          condition: 'LIKE_NEW',
          categoryId: catBooks.id,
          sellerId: student2.id,
          campusLocation: 'Central Library Porch',
          contactNote: 'Available weekdays 1:00 PM – 4:00 PM near Library.',
          imageUrls: ['https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=600&q=80'],
        },
        {
          title: 'Casio fx-991EX ClassWiz Scientific Calculator',
          description: 'Working in mint condition with protective slide cover. Permitted in university exams.',
          price: 650,
          condition: 'GOOD',
          categoryId: catCalc.id,
          sellerId: studentUser.id,
          campusLocation: 'Block A Canteen',
          contactNote: 'Message via student directory or meet after 3 PM.',
          imageUrls: ['https://images.unsplash.com/photo-1587145820266-a5951ee6f620?w=600&q=80'],
        },
        {
          title: 'DBMS & Operating Systems Spiral-Bound Notes',
          description: 'Complete semester 5 lecture notes with ER diagrams and SQL cheat sheets.',
          price: 180,
          condition: 'NEW',
          categoryId: catNotes.id,
          sellerId: student2.id,
          campusLocation: 'CSE Department Lobby',
          contactNote: 'Meet between lectures.',
          imageUrls: ['https://images.unsplash.com/photo-1456735190827-d1262f71b8a3?w=600&q=80'],
        },
      ],
    });
  }

  // 10. Sample Assignment (Module 2B)
  const existingAssignments = await prisma.assignment.count();
  if (existingAssignments === 0) {
    await prisma.assignment.create({
      data: {
        title: 'CS301 Assignment 1 — Asymptotic Analysis & Divide-and-Conquer',
        description: 'Solve recurrence relations by hand and derive worst-case complexities for binary search and merge sort.',
        instructions:
          'Write neat step-by-step derivations on ruled paper. Include: (1) Master Theorem / recursion tree for T(n) = 2T(n/2) + n, (2) Binary Search recurrence derivation, and (3) Space vs. time trade-off comparison. Scan or photograph all pages clearly as PDF, JPG, or PNG.',
        subjectId: dsaSubject.id,
        teacherProfileId: teacherUser.teacherProfile.id,
        maxMarks: 20,
        dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
        allowLateSubmission: true,
        submissionFormat: 'Handwritten scan (PDF, JPG, PNG)',
        expectedOutcomes: [
          'Recurrence relation formulation',
          'Master theorem or recursion tree proof',
          'O(log n) vs O(n log n) justification',
        ],
        status: 'PUBLISHED',
        rubricCriteria: {
          create: [
            { criterion: 'Recurrence formulation & base cases', maxPoints: 6, description: 'Correct mathematical setup' },
            { criterion: 'Step-by-step complexity derivation', maxPoints: 8, description: 'Clear proof and tight bounds' },
            { criterion: 'Trade-off analysis & clarity', maxPoints: 6, description: 'Comparison and examples' },
          ],
        },
      },
    });
  }

  // 11. Notification
  const existingNotifs = await prisma.notification.count();
  if (existingNotifs === 0) {
    await prisma.notification.create({
      data: {
        userId: studentUser.id,
        title: 'Welcome to YCP EduVision',
        message: 'Your semester 5 courses, coding lab exams, and student marketplace are ready.',
        type: 'INFO',
        link: '/student/dashboard',
      },
    });
  }

  console.log('Database seeded successfully.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
